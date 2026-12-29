import path from "node:path";
import { KINDS, getFileOfTheInnerAbstraction, isAMethodName, isAText, isATestFileOfTheModel, isAnInterface, isMarkedUnchanged, readList, readTypeNames } from "../model/DesignModel.mjs";
import { isAReadExtension, isATestFile } from "../model/SourceLanguages.mjs";
import { readPackageFolder } from "../migration/CurrentTree.mjs";
import { TOKEN_KINDS, isTheMark, readCodeTokens } from "./CodeText.mjs";
import { DEFECT_CODES, createRecheckDefect } from "./DesignDefect.mjs";
import { isAJoinedReturnAt } from "./RepeatedConditions.mjs";

const NESTED_TYPE_MARK = ".";

// The name a file declares by convention: its base name up to the first dot, so OrderService.test.ts gives OrderService.
export const readStemOfTheFile = file => path.posix.basename(file).split(".")[0];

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
export const buildFilesOfNameMap = (model, currentTree) => {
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
export const findTestedFileOfTheTest = (testFile, filesOfNameMap) => {
  const stem = readStemOfTheFile(testFile);
  const testedName = [...filesOfNameMap.keys()]
    .filter(name => isAStemOfTheTestedClass(stem, testFile, name))
    .sort((first, second) => second.length - first.length)[0];
  if (!testedName) return null;

  return [...filesOfNameMap.get(testedName)].sort((first, second) => countSharedFolders(second, testFile) - countSharedFolders(first, testFile))[0];
};

// A test file has a place in the model where a folder lists it as an inner abstraction, a class of the model stands in it, an object of decisions.tests names it, or a removed folder holds it.
const listPlacedTestFiles = model => new Set([
  ...model.folders.flatMap(folder => readList(folder.innerAbstractions).map(innerAbstraction => getFileOfTheInnerAbstraction(folder, innerAbstraction))),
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

const describeTheTest = (testFile, typeName, changedMemberNames) => `${testFile} tests ${typeName}, whose ${changedMemberNames.join(", ")} change, and the model gives the file no place; list it as an \`unchanged\` inner abstraction of its folder where every test in it still holds, or give it a class with its changed tests, or name its broken tests under \`tests.removed\``;

// The words that open a branch: if and elif of every read language, which hold else if and a guard that returns early, switch of the brace languages, when of Kotlin, match of Python, and catch and except, which pick the path of a failure.
const BRANCH_WORDS = new Set(["if", "elif", "switch", "when", "match", "catch", "except"]);

// The marks that pick 1 of 2 values: ?: of Kotlin and ?? of JavaScript and TypeScript.
const BRANCH_MARKS = new Set(["?:", "??"]);

const TERNARY_MARK = "?";

// The marks around a ? that is no ternary: a wildcard of a Java generic type, as in List<?> or Map<K, ? extends V>, and an optional parameter of TypeScript, as in (limit?: number).
const MARKS_BEFORE_A_WILDCARD = new Set(["<", ",", "("]);

const MARKS_AFTER_A_NON_TERNARY = new Set([":", ")", ",", "=", ">"]);

const MEMBER_MARK = ".";

// A branch word after a dot is the name of a method, as in when(...) of a test library or a builder.
const isABranchWordAt = (tokens, at) => tokens[at].kind === TOKEN_KINDS.NAME && BRANCH_WORDS.has(tokens[at].text) && !isTheMark(tokens[at - 1], MEMBER_MARK);

const isATernaryMarkAt = (tokens, at) => isTheMark(tokens[at], TERNARY_MARK)
  && !MARKS_BEFORE_A_WILDCARD.has(tokens[at - 1]?.text)
  && !MARKS_AFTER_A_NON_TERNARY.has(tokens[at + 1]?.text);

const isABranchAt = (tokens, at) => isABranchWordAt(tokens, at)
  || (tokens[at].kind === TOKEN_KINDS.MARK && BRANCH_MARKS.has(tokens[at].text))
  || isATernaryMarkAt(tokens, at)
  || isAJoinedReturnAt(tokens, at);

export const holdsABranch = (body, file) => {
  const tokens = readCodeTokens(body, file);
  return tokens.some((_token, at) => isABranchAt(tokens, at));
};

const listMethodNamesWithABranch = theClass => readList(theClass.methods)
  .filter(method => isAText(method.body) && !isMarkedUnchanged(method) && holdsABranch(method.body, theClass.file))
  .map(method => method.name);

// The names a class in a test file reads: its name, the types it extends and implements, the types of its fields and methods, and every name of its bodies.
const listNamesOfTheTestClass = testClass => new Set([
  testClass.name,
  ...readList(testClass.extends),
  ...readList(testClass.implements),
  ...readList(testClass.fields).map(field => field.type),
  ...readList(testClass.methods).flatMap(method => [method.returns, ...readList(method.parameters).map(parameter => parameter.type)]),
].flatMap(readTypeNames).flatMap(typeName => typeName.split(MEMBER_MARK)).concat(
  readList(testClass.methods).filter(method => isAText(method.body)).flatMap(method => readCodeTokens(method.body, testClass.file).filter(token => token.kind === TOKEN_KINDS.NAME).map(token => token.text)),
));

// The classes that the entry of an integration test reaches by the calls, the private parts and the implementations the model lists, the class of the entry included.
const listClassesReachedByIntegrationTests = model => {
  const namesToVisit = readList(model.decisions.tests?.integration).map(integrationTest => integrationTest.entry).filter(isAText).map(entry => model.normalizeName(entry));
  const seen = new Set(namesToVisit);
  const reachedClasses = new Set();
  while (namesToVisit.length) {
    const name = namesToVisit.shift();
    const theClass = model.findClass(name);
    if (theClass) reachedClasses.add(theClass);
    const method = isAMethodName(name) ? model.findMethod(name) : null;
    if (!method) continue;

    for (const reached of model.listNamesReachedFrom(theClass, method).filter(reachedName => !seen.has(reachedName))) {
      seen.add(reached);
      namesToVisit.push(reached);
    }
  }
  return reachedClasses;
};

// A test of the model names a class where a unit test object gives it as its class, the file of a test object or of a test class is named for it, or a test class reads its name.
const isNamedByATest = (model, theClass) => {
  const className = theClass.name;
  const displayName = model.getClassDisplayName(theClass);
  const isNamedByTheFile = file => isAText(file) && isAStemOfTheTestedClass(readStemOfTheFile(file), file, className);
  const tests = model.decisions.tests || {};
  return readList(tests.unit).some(unitTest => [className, displayName].includes(unitTest.class) || isNamedByTheFile(unitTest.file))
    || readList(tests.integration).some(integrationTest => isNamedByTheFile(integrationTest.file))
    || model.classes.filter(testClass => isAText(testClass.file) && isATestFileOfTheModel(model, testClass.file)).some(testClass => isNamedByTheFile(testClass.file) || listNamesOfTheTestClass(testClass).has(className));
};

const isACreatedClassOutsideTheTests = (model, theClass) => isAText(theClass.file)
  && isAText(theClass.name)
  && !theClass.name.includes(NESTED_TYPE_MARK)
  && !isAnInterface(theClass)
  && !isATestFileOfTheModel(model, theClass.file)
  && model.getKindOfClass(theClass) === KINDS.CREATED;

const describeTheBranches = (displayName, methodNames) => `${displayName} is created with a branch in ${methodNames.join(", ")}, and no test of the model names it; give each branch a test at the scale it needs, a unit test where the branch reads only its inputs and an integration test of its entry where it reads the database or the container, also where the framework runs it at start, or answer under scriptCases with the test that reaches each branch`;

// Each class of a created file outside a test file with a branch in a body the model writes, that no test object and no test class of the model names, and that no entry of an integration test reaches, is a recheck case: a writer writes no test the design does not list, so the branch would ship with no test.
export const findCreatedClassWithoutTestDefects = model => {
  const branchedClasses = model.classes
    .map((theClass, at) => ({ theClass, at }))
    .filter(({ theClass }) => isACreatedClassOutsideTheTests(model, theClass))
    .map(({ theClass, at }) => ({ theClass, at, methodNames: listMethodNamesWithABranch(theClass) }))
    .filter(({ methodNames }) => methodNames.length > 0);
  if (!branchedClasses.length) return [];

  const reachedClasses = listClassesReachedByIntegrationTests(model);
  return branchedClasses
    .filter(({ theClass }) => !reachedClasses.has(theClass) && !isNamedByATest(model, theClass))
    .map(({ theClass, at, methodNames }) => createRecheckDefect(DEFECT_CODES.CREATED_CLASS_BRANCH_UNTESTED, `classes[${at}]`, describeTheBranches(model.getClassDisplayName(theClass), methodNames)));
};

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
