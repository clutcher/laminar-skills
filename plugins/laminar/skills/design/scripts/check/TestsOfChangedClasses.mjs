import path from "node:path";
import { KINDS, getFileOfTheChild, isAText, isMarkedUnchanged, readList } from "../model/DesignModel.mjs";
import { isAReadExtension, isATestFile } from "../model/SourceLanguages.mjs";
import { readPackageFolder } from "../migration/CurrentTree.mjs";
import { DEFECT_CODES, createRecheckDefect } from "./DesignDefect.mjs";

const NESTED_TYPE_MARK = ".";

// The name a file declares by convention: its base name up to the first dot, so OrderService.test.ts gives OrderService.
const readStemOfTheFile = file => path.posix.basename(file).split(".")[0];

// A test file names the class it tests first, then a capital word such as Test, Tests or IT; a file named like that class tests it only where a word such as test or spec follows a dot.
const isAStemOfTheTestedClass = (stem, file, testedName) => {
  if (!stem.startsWith(testedName)) return false;

  const rest = stem.slice(testedName.length);
  if (rest === "") return path.posix.basename(file).split(".").length > 2;
  return /^[A-Z]/.test(rest);
};

// The folders 2 files share from the root, read by their package folders, so src/main/java and src/test/java count as 1 folder.
const countSharedFolders = (firstFile, secondFile) => {
  const firstFolders = readPackageFolder(firstFile).split("/");
  const secondFolders = readPackageFolder(secondFile).split("/");
  let shared = 0;
  while (shared < firstFolders.length && firstFolders[shared] === secondFolders[shared]) shared += 1;
  return shared;
};

// The production files of each class name, of the current tree and of the classes the model adds, outside every test file.
const buildFilesOfNameMap = (model, currentTree) => {
  const filesOfNameMap = new Map();
  const addTheFile = (name, file) => filesOfNameMap.set(name, [...new Set([...(filesOfNameMap.get(name) || []), file])]);
  for (const file of currentTree.listSourceFiles()) {
    if (isAReadExtension(file) && !isATestFile(file)) addTheFile(readStemOfTheFile(file), file);
  }
  for (const theClass of model.classes) {
    if (isAText(theClass.file) && !theClass.name.includes(NESTED_TYPE_MARK) && !isATestFile(theClass.file)) addTheFile(theClass.name, theClass.file);
  }
  return filesOfNameMap;
};

// The class a test file tests is the longest class name that starts its stem; of 2 files of that name, the one that shares the most folders with the test file.
const findTestedFileOfTheTest = (testFile, filesOfNameMap) => {
  const stem = readStemOfTheFile(testFile);
  const testedName = [...filesOfNameMap.keys()]
    .filter(name => isAStemOfTheTestedClass(stem, testFile, name))
    .sort((first, second) => second.length - first.length)[0];
  if (!testedName) return null;

  return [...filesOfNameMap.get(testedName)].sort((first, second) => countSharedFolders(second, testFile) - countSharedFolders(first, testFile))[0];
};

// A test file has a place in the model where a folder lists it as a child, a class of the model stands in it, an object of decisions.tests names it, or a removed folder holds it.
const listPlacedTestFiles = model => new Set([
  ...model.folders.flatMap(folder => readList(folder.children).map(child => getFileOfTheChild(folder, child))),
  ...model.classes.map(theClass => theClass.file),
  ...["integration", "unit", "removed"].flatMap(list => readList(model.decisions.tests?.[list]).map(testObject => testObject.file)),
].filter(isAText));

const isUnderARemovedFolder = (model, file) => model.listRemovedFolderPaths().some(folderPath => file.startsWith(folderPath));

const listChangedMemberNames = theClass => [
  ...readList(theClass.methods).filter(method => !isMarkedUnchanged(method)).map(method => method.name),
  ...readList(theClass.removed),
].filter(isAText);

// The classes of a modified file outside a test file whose methods change, each with the name the current tree gives it and the names of its changed members.
const listChangedClasses = model => model.classes.flatMap((theClass, at) => {
  if (!isAText(theClass.file) || theClass.name.includes(NESTED_TYPE_MARK) || isATestFile(theClass.file) || model.getKindOfClass(theClass) !== KINDS.MODIFIED) return [];

  const changedMemberNames = listChangedMemberNames(theClass);
  return changedMemberNames.length ? [{ theClass, at, changedMemberNames }] : [];
});

const describeTheTest = (testFile, typeName, changedMemberNames) => `${testFile} tests ${typeName}, whose ${changedMemberNames.join(", ")} change, and the model gives the file no place; list it as an \`unchanged\` child of its folder where every test in it still holds, or give it a class with its changed tests, or name its broken tests under \`tests.removed\``;

// Each test file of the current tree that tests a class of a modified file whose methods change, and that the model gives no place, is a recheck case: the designer reads it and lists it as unchanged, or gives its tests a place.
export const findTestOfChangedClassDefects = (model, currentTree) => {
  const changedClasses = listChangedClasses(model);
  if (!changedClasses.length) return [];

  const filesOfNameMap = buildFilesOfNameMap(model, currentTree);
  const placedTestFiles = listPlacedTestFiles(model);
  const unplacedTestFiles = currentTree.listSourceFiles().filter(file => isAReadExtension(file) && isATestFile(file) && !placedTestFiles.has(file) && !isUnderARemovedFolder(model, file));
  const testedFileOfTestMap = new Map(unplacedTestFiles.map(testFile => [testFile, findTestedFileOfTheTest(testFile, filesOfNameMap)]));
  const defects = [];
  for (const { theClass, at, changedMemberNames } of changedClasses) {
    for (const [testFile, testedFile] of testedFileOfTestMap) {
      if (testedFile === theClass.file) defects.push(createRecheckDefect(DEFECT_CODES.TEST_OF_CHANGED_CLASS_UNPLACED, `classes[${at}]`, describeTheTest(testFile, model.getClassDisplayName(theClass), changedMemberNames)));
    }
  }
  return defects;
};
