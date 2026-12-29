import path from "node:path";
import { KINDS, getFileOfTheInnerAbstraction, getFolderPath, isAText, readList } from "../model/DesignModel.mjs";

// The line of a shape run that judges the whole change, and the line of a round that changed no file and left no item open.
export const WHOLE_CHANGE = "whole";

export const NO_PATHS = "none";

const PATHS_SEPARATOR = ",";

// A created or moved file or folder adds a path that no shape run judged, and the folder that is its enclosing abstraction gains an inner abstraction.
const KINDS_THAT_ADD_A_PATH = new Set([KINDS.CREATED, KINDS.MOVED]);

// The migration group of a class or an inner abstraction is written in pass 2 and changes no shape, so it never makes a file changed.
const KEYS_OF_NO_SHAPE = new Set(["group"]);

const MEMBER_MARK = "#";

const omitTheKeysOfNoShape = given => Object.fromEntries(Object.entries(given).filter(([key]) => !KEYS_OF_NO_SHAPE.has(key)));

const readFolderOfTheFile = file => path.posix.dirname(file);

const formatClassesOfTheFile = classes => JSON.stringify([...classes].map(omitTheKeysOfNoShape).sort((first, second) => String(first.name).localeCompare(String(second.name))));

// Each file the model names, by the inner abstraction of its folder and by its classes: its kind, its old path, the classes its inner abstraction removes and the text of its classes.
const readFileStatesOfTheModel = model => {
  const stateOfFileMap = new Map();
  for (const folder of readList(model.folders)) {
    for (const innerAbstraction of readList(folder.innerAbstractions)) {
      stateOfFileMap.set(getFileOfTheInnerAbstraction(folder, innerAbstraction), { kind: innerAbstraction.kind || KINDS.MODIFIED, oldPath: innerAbstraction.oldPath || "", removedClasses: JSON.stringify(readList(innerAbstraction.removedClasses)), classes: [] });
    }
  }
  for (const theClass of readList(model.classes).filter(theClass => isAText(theClass.file))) {
    if (!stateOfFileMap.has(theClass.file)) stateOfFileMap.set(theClass.file, { kind: KINDS.MODIFIED, oldPath: "", removedClasses: "[]", classes: [] });
    stateOfFileMap.get(theClass.file).classes.push(theClass);
  }
  return new Map([...stateOfFileMap].map(([file, state]) => [file, { ...state, classList: state.classes, classes: formatClassesOfTheFile(state.classes) }]));
};

const readFolderKindsOfTheModel = model => new Map(readList(model.folders).map(folder => [getFolderPath(folder), folder.kind || KINDS.MODIFIED]));

// The old path of a moved file or folder, whose folder loses an inner abstraction; a created file with an old path was split from that file, which stays.
const readOldPathOfAMove = state => (state.kind === KINDS.MOVED ? state.oldPath : "");

class ChangedPaths {
  constructor() {
    this.paths = new Set();
    this.methodsByFileMap = new Map();
  }

  addFile(file) {
    this.paths.add(file);
  }

  // The methods that the round changed in a file whose classes otherwise stayed; a file that is also added whole stays whole.
  addMethodsOfTheFile(file, methodNames) {
    this.methodsByFileMap.set(file, [...new Set([...(this.methodsByFileMap.get(file) || []), ...methodNames])]);
  }

  listFiles() {
    return [...new Set([...this.paths, ...this.methodsByFileMap.keys()])];
  }

  listFilesOfTheMethodsOnly() {
    return [...this.methodsByFileMap.keys()].filter(file => !this.paths.has(file));
  }

  listMethodsOfTheFile(file) {
    return [...(this.methodsByFileMap.get(file) || [])].sort();
  }

  addFolderThatGainedOrLostAnInnerAbstraction(innerAbstractionPath) {
    this.paths.add(readFolderOfTheFile(innerAbstractionPath));
  }

  addFolderOfTheOldPath(oldPath) {
    if (isAText(oldPath)) this.addFolderThatGainedOrLostAnInnerAbstraction(oldPath);
  }

  // A created or moved file or folder is judged whole with the folder that is its enclosing abstraction, which gains an inner abstraction, and a moved one with the folder of its old path, which loses one.
  addAddedPath(addedPath, oldPathOfAMove) {
    this.addFile(addedPath);
    this.addFolderThatGainedOrLostAnInnerAbstraction(addedPath);
    this.addFolderOfTheOldPath(oldPathOfAMove);
  }
}

const compareTheFolders = (folderKindsBefore, folderKindsNow, changedPaths) => {
  for (const [folder, kind] of folderKindsNow) {
    const kindBefore = folderKindsBefore.get(folder);
    if (kindBefore === kind) continue;

    if (KINDS_THAT_ADD_A_PATH.has(kind)) changedPaths.addAddedPath(folder, "");
    else if (kind === KINDS.REMOVED || kindBefore === KINDS.REMOVED) changedPaths.addFolderThatGainedOrLostAnInnerAbstraction(folder);
  }
  for (const [folder, kindBefore] of folderKindsBefore) {
    if (!folderKindsNow.has(folder) && KINDS_THAT_ADD_A_PATH.has(kindBefore)) changedPaths.addFolderThatGainedOrLostAnInnerAbstraction(folder);
  }
};

const formatMethod = method => JSON.stringify(omitTheKeysOfNoShape(method));

const formatTheClassWithoutItsMethods = theClass => JSON.stringify(omitTheKeysOfNoShape({ ...theClass, methods: undefined }));

// The names of the methods that the round added or changed in the classes of 1 file, or null where it changed more than methods: a class, a field or a head, or a method gone, which the judges of the class must read.
const listChangedMethodNames = (stateBefore, stateNow) => {
  if (stateBefore.removedClasses !== stateNow.removedClasses || stateBefore.classList.length !== stateNow.classList.length) return null;
  const changedNames = [];
  for (const classNow of stateNow.classList) {
    const classBefore = findTheSameClass(stateBefore.classList, classNow);
    if (!classBefore || formatTheClassWithoutItsMethods(classBefore) !== formatTheClassWithoutItsMethods(classNow)) return null;
    const methodsBefore = readList(classBefore.methods);
    if (methodsBefore.some(methodBefore => !readList(classNow.methods).some(methodNow => methodNow.name === methodBefore.name))) return null;
    for (const methodNow of readList(classNow.methods)) {
      const methodBefore = methodsBefore.find(given => given.name === methodNow.name);
      if (!methodBefore || formatMethod(methodBefore) !== formatMethod(methodNow)) changedNames.push(methodNow.name);
    }
  }
  return changedNames.length ? changedNames : null;
};

const compareTheFileOfBothModels = (file, stateBefore, stateNow, changedPaths, scopesToMembers) => {
  if (stateBefore.kind === stateNow.kind && stateBefore.oldPath === stateNow.oldPath) {
    if (stateBefore.removedClasses === stateNow.removedClasses && stateBefore.classes === stateNow.classes) return;

    const changedMethodNames = scopesToMembers ? listChangedMethodNames(stateBefore, stateNow) : null;
    if (changedMethodNames) changedPaths.addMethodsOfTheFile(file, changedMethodNames);
    else changedPaths.addFile(file);
    return;
  }
  changedPaths.addFolderOfTheOldPath(readOldPathOfAMove(stateBefore));
  if (KINDS_THAT_ADD_A_PATH.has(stateNow.kind)) {
    changedPaths.addAddedPath(file, readOldPathOfAMove(stateNow));
    return;
  }
  if (stateNow.kind === KINDS.REMOVED || stateBefore.kind === KINDS.REMOVED) changedPaths.addFolderThatGainedOrLostAnInnerAbstraction(file);
  if (stateNow.kind !== KINDS.REMOVED) changedPaths.addFile(file);
};

const compareTheFiles = (fileStatesBefore, fileStatesNow, changedPaths, scopesToMembers) => {
  for (const [file, stateNow] of fileStatesNow) {
    const stateBefore = fileStatesBefore.get(file);
    if (stateBefore) {
      compareTheFileOfBothModels(file, stateBefore, stateNow, changedPaths, scopesToMembers);
      continue;
    }
    if (KINDS_THAT_ADD_A_PATH.has(stateNow.kind)) changedPaths.addAddedPath(file, readOldPathOfAMove(stateNow));
    else if (stateNow.kind === KINDS.REMOVED) changedPaths.addFolderThatGainedOrLostAnInnerAbstraction(file);
    else changedPaths.addFile(file);
  }
  for (const [file, stateBefore] of fileStatesBefore) {
    if (fileStatesNow.has(file) || !KINDS_THAT_ADD_A_PATH.has(stateBefore.kind)) continue;

    changedPaths.addFolderThatGainedOrLostAnInnerAbstraction(file);
    changedPaths.addFolderOfTheOldPath(readOldPathOfAMove(stateBefore));
  }
};

const readSignature = method => JSON.stringify([readList(method.parameters).map(parameter => parameter.type || ""), method.returns || ""]);

const findTheSameClass = (classes, classBefore) => classes.find(theClass => theClass.file === classBefore.file && theClass.name === classBefore.name);

// The members of 1 class that the round renamed, split, removed or gave another signature: a method or a field gone by its name, and a method whose parameter types or return changed.
const listChangedMemberNames = (classBefore, classNow) => {
  const methodsNow = readList(classNow.methods);
  const fieldNamesNow = new Set(readList(classNow.fields).map(field => field.name));
  const goneMethods = readList(classBefore.methods).filter(methodBefore => !methodsNow.some(methodNow => methodNow.name === methodBefore.name));
  const methodsOfAnotherSignature = readList(classBefore.methods).filter(methodBefore => methodsNow.some(methodNow => methodNow.name === methodBefore.name)
    && !methodsNow.some(methodNow => methodNow.name === methodBefore.name && readSignature(methodNow) === readSignature(methodBefore)));
  const goneFields = readList(classBefore.fields).filter(field => !fieldNamesNow.has(field.name));
  return [...goneMethods, ...methodsOfAnotherSignature, ...goneFields].map(member => member.name).filter(isAText);
};

// Each name that a caller of the round before calls and that the round renamed, split, removed or gave another signature, with the file that declares it: a class gone from its file, and a changed member of a class that stays.
const listChangedNames = (modelBefore, modelNow) => {
  const changedNames = [];
  for (const classBefore of readList(modelBefore.classes).filter(theClass => isAText(theClass.file))) {
    const classNow = findTheSameClass(readList(modelNow.classes), classBefore);
    if (!classNow) {
      changedNames.push({ name: classBefore.name, file: classBefore.file });
      continue;
    }
    for (const memberName of listChangedMemberNames(classBefore, classNow)) changedNames.push({ name: memberName, file: classBefore.file });
  }
  return changedNames.filter(changedName => isAText(changedName.name));
};

const escapeForAPattern = text => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const createWordPattern = name => new RegExp(`(^|[^\\w$])${escapeForAPattern(name)}(?![\\w$])`);

// The model holds the calls of a class in the bodies, the uses and the calls of its methods, and the text of a class holds them all, so a word search of that text finds a caller the model shows.
const listCallerFilesOfTheModel = (model, changedName, namePattern) => readList(model.classes)
  .filter(theClass => isAText(theClass.file) && theClass.file !== changedName.file && namePattern.test(JSON.stringify(theClass)))
  .map(theClass => theClass.file);

// A method that the model marks unchanged carries no body, so the model does not show its calls; the text of each file of the change in the repository shows them, read by a plain word search of the name.
const listCallerFilesOfTheRepository = (filesOfTheChange, readRepositoryFile, changedName, namePattern) => filesOfTheChange
  .filter(file => file !== changedName.file)
  .filter(file => {
    const text = readRepositoryFile(file);
    return text !== null && namePattern.test(text);
  });

const addTheCallers = ({ modelBefore, modelNow, fileStatesNow, readRepositoryFile, changedPaths }) => {
  const filesOfTheChange = [...fileStatesNow].filter(([, state]) => state.kind !== KINDS.REMOVED).map(([file]) => file);
  for (const changedName of listChangedNames(modelBefore, modelNow)) {
    const namePattern = createWordPattern(changedName.name);
    const callerFiles = [
      ...listCallerFilesOfTheModel(modelBefore, changedName, namePattern),
      ...listCallerFilesOfTheModel(modelNow, changedName, namePattern),
      ...listCallerFilesOfTheRepository(filesOfTheChange, readRepositoryFile, changedName, namePattern),
    ];
    for (const callerFile of callerFiles) changedPaths.addFile(callerFile);
  }
};

const isUnderAnotherPath = (given, paths) => paths.some(other => other !== given && given.startsWith(`${other}/`));

// A path under a folder of the list adds nothing, because a prefix keeps every path under it.
const dropThePathsUnderAFolder = paths => paths.filter(given => !isUnderAnotherPath(given, paths)).sort();

const listPathsOf = (changedPaths, scopesToMembers) => {
  const kept = new Set(dropThePathsUnderAFolder(changedPaths.listFiles()));
  if (!scopesToMembers) return [...kept].sort();

  const entries = [...kept].map(file => (changedPaths.listFilesOfTheMethodsOnly().includes(file) ? [file, ...changedPaths.listMethodsOfTheFile(file)].join(MEMBER_MARK) : file));
  return entries.sort();
};

/**
 * The paths that a shape run after the first of its plan judges: the files that the round changed between the model of the last shape run and the model now, each created or moved file or folder with the folder that is its enclosing abstraction, the files that call a member the round renamed, split or removed, the folders that gained or lost an inner abstraction, and the files of the open items. With scopesToMembers, a file whose classes the round changed only by adding or changing methods comes as `file#method#method`, so the shape check after the ceiling reads those methods and not the whole file.
 * @param {{ modelBefore: object, modelNow: object, openItemFiles: string[], readRepositoryFile: (file: string) => string | null, scopesToMembers?: boolean }} given
 * @returns {string[]} the paths, sorted, with no path under a folder of the list
 */
export const listShapeRunPaths = ({ modelBefore, modelNow, openItemFiles, readRepositoryFile, scopesToMembers = false }) => {
  const changedPaths = new ChangedPaths();
  const fileStatesNow = readFileStatesOfTheModel(modelNow);
  compareTheFolders(readFolderKindsOfTheModel(modelBefore), readFolderKindsOfTheModel(modelNow), changedPaths);
  compareTheFiles(readFileStatesOfTheModel(modelBefore), fileStatesNow, changedPaths, scopesToMembers);
  addTheCallers({ modelBefore, modelNow, fileStatesNow, readRepositoryFile, changedPaths });
  for (const file of openItemFiles.filter(isAText)) changedPaths.addFile(file);
  return listPathsOf(changedPaths, scopesToMembers);
};

export const formatShapeRunPathsLine = paths => (paths.length ? paths.join(PATHS_SEPARATOR) : NO_PATHS);

// The mark of an object with a reason class that names no check, so it decides every check of its item.
const ALL_CHECKS = "*";

const isDecidedObjectOfTheItem = (finding, run, number) => finding.run === run && finding.number === number && isAText(finding.reason);

// The checks of 1 item that an object with a reason class decides.
const listDecidedChecksOfTheItem = (model, run, number) => new Set(readList(model.decisions?.findings)
  .filter(finding => isDecidedObjectOfTheItem(finding, run, number))
  .map(finding => (isAText(finding.check) ? finding.check : ALL_CHECKS)));

const isOpenItem = (item, model, run) => {
  const decidedChecks = listDecidedChecksOfTheItem(model, run, item.number);
  if (decidedChecks.has(ALL_CHECKS)) return false;
  return !item.findings.length || item.findings.some(finding => !decidedChecks.has(finding.check));
};

/**
 * The files of the open items of a shape run: each kept item that no object of the model with a reason class decides, also an item that a change of the round aims to close, because only a shape run shows that the change closed it.
 * @param {{ items: { number: number, findings: { check: string, places: { file: string }[] }[] }[] }} lastRun the run folder that readRunFolder reads
 */
export const listFilesOfTheOpenItems = (lastRun, model, run) => [...new Set(lastRun.items
  .filter(item => isOpenItem(item, model, run))
  .flatMap(item => item.findings.flatMap(finding => finding.places.map(place => place.file))))]
  .filter(isAText);
