import path from "node:path";
import { KINDS, getFileOfTheInnerAbstraction, isAText, isMarkedUnchanged, readList, readOldTypeName, readTypeNames } from "../model/DesignModel.mjs";
import { isAReadExtension, isATestFile } from "../model/SourceLanguages.mjs";
import { listDeclaredMethods } from "./DeclaredMethods.mjs";
import { DEFECT_CODES, createRecheckDefect } from "./DesignDefect.mjs";

const CLASS_WORD = /[A-Z][\w$]*/g;

const CONSTRUCTOR = "constructor";

// The kinds of an inner abstraction whose file in the tree still stands after the change, with the text the model writes for it.
const KINDS_THAT_KEEP_THE_FILE = new Set([KINDS.MODIFIED, KINDS.MOVED]);

const isAWordIn = (text, word) => isAText(text) && new RegExp(`(^|[^\\w$])${word.replace(/[$]/g, "\\$")}([^\\w$]|$)`).test(text);

const readNameOfTheFile = file => path.posix.basename(file).replace(/\.[^.]*$/, "");

const readCurrentTypeName = theClass => (isAText(theClass.oldName) ? readOldTypeName(theClass) : theClass.name);

const isAProductionClassFile = file => isAReadExtension(file) && !isATestFile(file);

const listInnerAbstractionsWithFile = model => model.folders.flatMap((folder, folderAt) => readList(folder.innerAbstractions).map((innerAbstraction, innerAbstractionAt) => ({ innerAbstraction, file: getFileOfTheInnerAbstraction(folder, innerAbstraction), innerAbstractionPath: `folders[${folderAt}].innerAbstractions[${innerAbstractionAt}]` })));

// Each file of the tree that the change writes or removes, with the kind of that change: a modified, moved or removed inner abstraction, the old path of an inner abstraction, a file under a removed folder, and the file of a class that no inner abstraction lists, which the scripts read as modified.
const readKindOfChangedTreeFileMap = (model, currentTree) => {
  const kindOfTreeFileMap = new Map();
  for (const { innerAbstraction, file } of listInnerAbstractionsWithFile(model)) {
    if (isAText(innerAbstraction.oldPath)) kindOfTreeFileMap.set(innerAbstraction.oldPath, KINDS.MOVED);
    if (KINDS_THAT_KEEP_THE_FILE.has(innerAbstraction.kind) || innerAbstraction.kind === KINDS.REMOVED) kindOfTreeFileMap.set(file, innerAbstraction.kind);
  }
  for (const removedFolderPath of model.listRemovedFolderPaths()) {
    for (const file of currentTree.listFilesUnder(removedFolderPath)) kindOfTreeFileMap.set(file, KINDS.REMOVED);
  }
  for (const theClass of model.classes) {
    if (isAText(theClass.file) && !model.findInnerAbstractionOfTheFile(theClass.file) && currentTree.holdsTheFile(theClass.file)) kindOfTreeFileMap.set(theClass.file, KINDS.MODIFIED);
  }
  return kindOfTreeFileMap;
};

const buildFilesOfClassNameMap = currentTree => {
  const filesOfClassNameMap = new Map();
  for (const file of currentTree.listSourceFiles().filter(isAProductionClassFile)) {
    const className = readNameOfTheFile(file);
    filesOfClassNameMap.set(className, [...(filesOfClassNameMap.get(className) || []), file]);
  }
  return filesOfClassNameMap;
};

// The production classes of the tree, 1 per file named for its class, that a production file the change writes or removes names by their word, and that the change neither writes nor removes.
const listClassesNamedByChangedFiles = (kindOfTreeFileMap, currentTree) => {
  const filesOfClassNameMap = buildFilesOfClassNameMap(currentTree);
  const namedClasses = new Map();
  for (const changedFile of [...kindOfTreeFileMap.keys()].filter(isAProductionClassFile)) {
    const words = new Set(currentTree.readFileText(changedFile)?.match(CLASS_WORD) || []);
    for (const word of words) {
      for (const file of filesOfClassNameMap.get(word) || []) {
        if (!kindOfTreeFileMap.has(file)) namedClasses.set(file, { name: word, file });
      }
    }
  }
  return [...namedClasses.values()];
};

// The class of each entry of decisions.entries, the start paths the framework runs among them, which the framework calls with no caller in the code.
const listEntryClassNames = model => readList(model.decisions.entries)
  .map(entry => entry.entry)
  .filter(isAText)
  .map(entryName => model.findClass(entryName)?.name || entryName.split("#").slice(-2, -1)[0] || entryName);

const namesTheTypeIn = (typeText, className) => readTypeNames(typeText).some(typeName => typeName === className || typeName.split(".").pop() === className);

const namesTheClassInTheMethod = (method, className) => namesTheTypeIn(method.returns, className)
  || readList(method.parameters).some(parameter => namesTheTypeIn(parameter.type, className))
  || readList(method.calls).some(called => isAText(called) && called.split("#").includes(className))
  || readList(method.uses).some(used => isAText(used) && used.split("#").includes(className))
  || isAWordIn(method.body, className);

// A class of the model that the change keeps names the class in its supertypes, its field types, or a method signature, call, use or body.
const namesTheClassInTheModel = (theClass, className) => [...readList(theClass.extends), ...readList(theClass.implements)].some(supertypeName => namesTheTypeIn(supertypeName, className))
  || readList(theClass.fields).some(field => namesTheTypeIn(field.type, className))
  || readList(theClass.methods).some(method => namesTheClassInTheMethod(method, className));

const listKeptClassesOfTheModel = (model, namedClass) => model.classes.filter(theClass => !model.isRemovedClass(theClass) && theClass.file !== namedClass.file);

const findMethodOfTheModel = (theClass, methodName) => readList(theClass.methods).find(method => method.name === methodName || method.oldName === methodName) || null;

// A method of the tree file whose body names the class keeps that body where the model marks it unchanged or does not list it, unless the model removes it; a constructor goes with the fields the model gives.
const keepsABodyThatNamesTheClass = (theClass, declaredMethods, className) => declaredMethods.some(declared => {
  if (declared.name === CONSTRUCTOR || declared.name === readCurrentTypeName(theClass).split(".").pop()) return false;
  if (!isAWordIn(declared.bodyText, className) || readList(theClass.removed).includes(declared.name)) return false;

  const method = findMethodOfTheModel(theClass, declared.name);
  return method === null || isMarkedUnchanged(method);
});

// A caller file that the change keeps still names the class where a class of the model in it keeps a method body that names it, or where the model holds no class of the file, or the scripts cannot read its methods.
const stillNamesTheClassInTheTree = (model, callerFile, kindOfTreeFileMap, className, currentTree) => {
  if (kindOfTreeFileMap.get(callerFile) === KINDS.REMOVED) return false;

  const newFile = listInnerAbstractionsWithFile(model).find(({ innerAbstraction }) => innerAbstraction.oldPath === callerFile)?.file || callerFile;
  const classesOfTheFile = model.classes.filter(theClass => theClass.file === newFile && !model.isRemovedClass(theClass));
  if (!classesOfTheFile.length) return true;

  const text = currentTree.readFileText(callerFile) || "";
  return classesOfTheFile.some(theClass => {
    const declaredMethods = listDeclaredMethods(text, callerFile, readCurrentTypeName(theClass));
    return declaredMethods === null || keepsABodyThatNamesTheClass(theClass, declaredMethods, className);
  });
};

const findPathOfTheClass = (model, namedClass) => {
  const theClass = model.classes.find(other => other.file === namedClass.file);
  if (theClass) return model.getClassPath(theClass);
  return listInnerAbstractionsWithFile(model).find(({ file }) => file === namedClass.file)?.innerAbstractionPath || namedClass.file;
};

const describeTheClassLeft = (namedClass, callerFiles) => `${namedClass.name} in ${namedClass.file} is named only by ${callerFiles.join(", ")}, which the change writes or removes, and after the change no class of the model and no unchanged file names it; mark ${namedClass.file} removed, or answer the case under scriptCases with why the class stays, such as a public API of a library or an entry the framework calls`;

// A production class of the tree that the model neither writes nor removes, whose every caller in the tree is a file the change writes or removes, and that no class the change keeps names after the change, is left with no caller by the change, so the model marks it removed. It is a recheck case, because a public API of a library or an entry the framework calls stays with no caller in the code.
export const findClassLeftWithoutCallerDefects = (model, currentTree) => {
  const kindOfTreeFileMap = readKindOfChangedTreeFileMap(model, currentTree);
  const entryClassNames = new Set(listEntryClassNames(model));
  const defects = [];
  for (const namedClass of listClassesNamedByChangedFiles(kindOfTreeFileMap, currentTree)) {
    if (entryClassNames.has(namedClass.name)) continue;

    const callerFiles = currentTree.listFilesThatReferToTheClass([namedClass.name], namedClass.name, namedClass.file).filter(file => file !== namedClass.file);
    if (!callerFiles.length || !callerFiles.every(file => kindOfTreeFileMap.has(file))) continue;
    if (listKeptClassesOfTheModel(model, namedClass).some(theClass => namesTheClassInTheModel(theClass, namedClass.name))) continue;
    if (callerFiles.some(file => stillNamesTheClassInTheTree(model, file, kindOfTreeFileMap, namedClass.name, currentTree))) continue;
    defects.push(createRecheckDefect(DEFECT_CODES.CLASS_LEFT_WITHOUT_CALLER, findPathOfTheClass(model, namedClass), describeTheClassLeft(namedClass, callerFiles)));
  }
  return defects;
};
