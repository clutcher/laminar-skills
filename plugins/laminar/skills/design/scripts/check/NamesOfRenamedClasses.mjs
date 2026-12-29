import path from "node:path";
import { KINDS, getFileOfTheInnerAbstraction, isAText, isATestFileOfTheModel, readList } from "../model/DesignModel.mjs";
import { isATestFile } from "../model/SourceLanguages.mjs";
import { listDeclaredMethods } from "./DeclaredMethods.mjs";
import { DEFECT_CODES, createDefect } from "./DesignDefect.mjs";
import { readTreeFileOfTheClass } from "./LiteralTables.mjs";

const NESTED_TYPE_MARK = ".";

const METHOD_MARK = "#";

const KINDS_OF_A_CHANGED_FILE = new Set([KINDS.MODIFIED, KINDS.MOVED]);

const readNameOfTheFile = file => path.posix.basename(file).replace(/\.[^.]*$/, "");

const isATopLevelClassOfProduction = (model, theClass) => isAText(theClass.name) && !theClass.name.includes(NESTED_TYPE_MARK) && isAText(theClass.oldName) && !theClass.oldName.includes(NESTED_TYPE_MARK) && theClass.oldName !== theClass.name && !isATestFileOfTheModel(model, theClass.file || "");

const listProductionFileNames = currentTree => (currentTree ? readList(currentTree.files).filter(file => !isATestFile(file)).map(readNameOfTheFile) : []);

// A rename of an earlier plan counts only while this plan keeps it: the new name stands in this model or the tree, and no class of this model takes the old name back.
const listRenames = (model, planModels, currentTree) => {
  const ownRenames = model.classes.filter(theClass => isATopLevelClassOfProduction(model, theClass));
  const knownNames = new Set([...model.classes.map(theClass => theClass.name), ...listProductionFileNames(currentTree)]);
  const earlierRenames = planModels
    .flatMap(planModel => planModel.classes.filter(theClass => isATopLevelClassOfProduction(planModel, theClass)))
    .filter(theClass => knownNames.has(theClass.name) && !model.findClass(theClass.oldName));
  const renameOfOldNameMap = new Map();
  for (const theClass of [...ownRenames, ...earlierRenames]) {
    if (!renameOfOldNameMap.has(theClass.oldName)) renameOfOldNameMap.set(theClass.oldName, { oldName: theClass.oldName, newName: theClass.name });
  }
  return [...renameOfOldNameMap.values()];
};

// The class names a test file name can start with: the classes and old names of this model and of the earlier plans, and the files of the tree, each outside the tests.
const listClassNames = (model, planModels, currentTree) => new Set([model, ...planModels]
  .flatMap(oneModel => oneModel.classes.filter(theClass => !isATestFileOfTheModel(oneModel, theClass.file || "")).flatMap(theClass => [theClass.name, theClass.oldName]))
  .filter(name => isAText(name) && !name.includes(NESTED_TYPE_MARK))
  .concat(listProductionFileNames(currentTree)));

const STARTS_A_NEW_WORD = /^[A-Z]/;

// The tested class of a test is the longest class name that starts its name and ends where a new word starts, so the test of a longer class of the same first words never reads as a test of the shorter one.
const findTestedClassName = (testName, classNames) => {
  let testedName = "";
  for (const className of classNames) {
    if (className.length <= testedName.length || className.length >= testName.length || !testName.startsWith(className)) continue;
    if (STARTS_A_NEW_WORD.test(testName.slice(className.length))) testedName = className;
  }
  return testedName;
};

const writeWithLowerFirst = name => `${name[0].toLowerCase()}${name.slice(1)}`;

const holdsTheName = (memberName, className) => memberName.includes(className) || memberName.includes(writeWithLowerFirst(className));

// A constructor takes the name of its class, so it changes with the rename and is no name the designer writes.
const keepsTheOldName = (memberName, rename) => memberName !== rename.oldName && holdsTheName(memberName, rename.oldName) && !holdsTheName(memberName, rename.newName);

const describeTheTest = (testName, rename) => `the test ${testName} is named after ${rename.oldName}, which the design renames to ${rename.newName}; rename the test after ${rename.newName} by oldName, because a test name starts with its class and keeps its tests together`;

const describeTheMethod = (displayName, rename) => `the method ${displayName} holds the name ${rename.oldName}, which the design renames to ${rename.newName}; rename it by oldName, so it names the class it works with`;

const listOldPaths = model => new Set(model.folders.flatMap(folder => readList(folder.innerAbstractions)).map(innerAbstraction => innerAbstraction.oldPath).filter(isAText));

const listFilesOfTheModel = model => new Set(model.folders.flatMap(folder => readList(folder.innerAbstractions).map(innerAbstraction => getFileOfTheInnerAbstraction(folder, innerAbstraction))));

// A nested class of a test is named after its part, not after the class under test, so only a top-level test class is read.
const findTestClassDefects = (model, renames, classNames) => {
  const defects = [];
  for (const theClass of model.classes) {
    if (!isAText(theClass.name) || theClass.name.includes(NESTED_TYPE_MARK) || model.isRemovedClass(theClass) || !isATestFileOfTheModel(model, theClass.file || "")) continue;

    const rename = renames.find(other => other.oldName === findTestedClassName(theClass.name, classNames));
    if (rename) defects.push(createDefect(DEFECT_CODES.NAME_KEEPS_RENAMED_CLASS, model.getClassPath(theClass), describeTheTest(theClass.name, rename)));
  }
  return defects;
};

// A test file of the tree that the model moves away, or lists as a file of its own, is judged by its inner abstraction or its class, so only a test file the model leaves out is read here.
const findTreeTestDefects = (model, renames, classNames, currentTree) => {
  const oldPaths = listOldPaths(model);
  const filesOfTheModel = listFilesOfTheModel(model);
  const defects = [];
  for (const file of readList(currentTree.files).filter(isATestFile)) {
    if (oldPaths.has(file) || filesOfTheModel.has(file)) continue;

    const testName = readNameOfTheFile(file);
    const rename = renames.find(other => other.oldName === findTestedClassName(testName, classNames));
    if (rename) defects.push(createDefect(DEFECT_CODES.NAME_KEEPS_RENAMED_CLASS, file, describeTheTest(testName, rename)));
  }
  return defects;
};

const isAClassOfProduction = (model, theClass) => isAText(theClass.name) && !model.isRemovedClass(theClass) && !isATestFileOfTheModel(model, theClass.file || "");

const findModelMethodDefects = (model, renames) => {
  const defects = [];
  for (const theClass of model.classes.filter(other => isAClassOfProduction(model, other))) {
    for (const method of readList(theClass.methods)) {
      const rename = isAText(method.name) ? renames.find(other => keepsTheOldName(method.name, other)) : undefined;
      if (rename) defects.push(createDefect(DEFECT_CODES.NAME_KEEPS_RENAMED_CLASS, model.getMethodPath(theClass, method), describeTheMethod(model.getMethodDisplayName(theClass, method), rename)));
    }
  }
  return defects;
};

// A method of the current file of a changed class that the model does not list stays as it is, so its name is read from the tree.
const findTreeMethodDefects = (model, renames, currentTree) => {
  const defects = [];
  for (const theClass of model.classes.filter(other => isAClassOfProduction(model, other) && KINDS_OF_A_CHANGED_FILE.has(model.getKindOfClass(other)))) {
    const file = readTreeFileOfTheClass(model, theClass);
    const text = currentTree.readFileText(file);
    const declaredMethods = isAText(text) ? listDeclaredMethods(text, file, isAText(theClass.oldName) ? theClass.oldName : theClass.name) : null;
    if (!declaredMethods) continue;

    const listedNames = new Set([...readList(theClass.methods).flatMap(method => [method.name, method.oldName]), ...readList(theClass.removed)]);
    for (const declaredName of new Set(declaredMethods.map(declared => declared.name))) {
      const rename = listedNames.has(declaredName) ? undefined : renames.find(other => keepsTheOldName(declaredName, other));
      const displayName = `${model.getClassDisplayName(theClass)}${METHOD_MARK}${declaredName}`;
      if (rename) defects.push(createDefect(DEFECT_CODES.NAME_KEEPS_RENAMED_CLASS, displayName, describeTheMethod(displayName, rename)));
    }
  }
  return defects;
};

// A name built on a class that this plan or an earlier plan of the same results folder renames, a test class or test file whose tested class has the old name or a method whose name holds it, keeps the old name, so a reader looks for a class that is gone. The plan models are the models of the earlier plans, which carry renames that a committed group already made.
export const findNameOfRenamedClassDefects = (model, planModels = [], currentTree = null) => {
  const renames = listRenames(model, planModels, currentTree);
  if (!renames.length) return [];

  const classNames = listClassNames(model, planModels, currentTree);
  return [
    ...findTestClassDefects(model, renames, classNames),
    ...(currentTree ? findTreeTestDefects(model, renames, classNames, currentTree) : []),
    ...findModelMethodDefects(model, renames),
    ...(currentTree ? findTreeMethodDefects(model, renames, currentTree) : []),
  ];
};
