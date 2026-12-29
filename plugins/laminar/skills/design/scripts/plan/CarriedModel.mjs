import { KINDS, getFileOfTheInnerAbstraction, getFolderPath, isAText, readList } from "../model/DesignModel.mjs";

// A kind that names a file the plan before brought into the tree; once the plan commit holds the file, the file stays and the later plan changes it.
const KINDS_THAT_BRING_A_FILE = new Set([KINDS.CREATED, KINDS.MOVED]);

const createCounts = () => ({ filesNowModified: 0, filesDropped: 0, methodsMarkedUnchanged: 0, renamesApplied: 0, removalsApplied: 0, findingsOfTheRunDropped: 0, groupsCleared: 0 });

const carryTheInnerAbstraction = (folder, innerAbstraction, currentTree, counts) => {
  const file = getFileOfTheInnerAbstraction(folder, innerAbstraction);
  const isInTheTree = currentTree.holdsThePath(file);
  if (innerAbstraction.kind === KINDS.REMOVED) {
    if (!isInTheTree) counts.filesDropped += 1;
    return isInTheTree ? innerAbstraction : null;
  }
  if (!isInTheTree) return innerAbstraction;

  const carried = { ...innerAbstraction };
  if (KINDS_THAT_BRING_A_FILE.has(innerAbstraction.kind)) {
    carried.kind = KINDS.MODIFIED;
    delete carried.oldPath;
    counts.filesNowModified += 1;
  }
  const removedClasses = readList(innerAbstraction.removedClasses).filter(className => currentTree.holdsTheWord(file, className));
  if (removedClasses.length) carried.removedClasses = removedClasses;
  else delete carried.removedClasses;
  return carried;
};

const carryTheFolder = (folder, currentTree, counts) => {
  const folderPath = getFolderPath(folder);
  if (folder.kind === KINDS.REMOVED && !currentTree.holdsThePath(folderPath)) return null;

  const kind = KINDS_THAT_BRING_A_FILE.has(folder.kind) && currentTree.holdsThePath(folderPath) ? KINDS.MODIFIED : folder.kind;
  const innerAbstractions = readList(folder.innerAbstractions).map(innerAbstraction => carryTheInnerAbstraction(folder, innerAbstraction, currentTree, counts)).filter(Boolean);
  return { ...folder, kind, innerAbstractions };
};

// A method that the plan commit holds with the signature of the model is written, so the later plan keeps it as it is until the designer changes it again.
const carryTheMethod = (method, file, currentTree, counts) => {
  if (method.unchanged === true || !currentTree.holdsTheSignature(file, method)) return method;

  const carried = { ...method, unchanged: true };
  delete carried.body;
  delete carried.oldName;
  counts.methodsMarkedUnchanged += 1;
  return carried;
};

const carryTheClass = (theClass, currentTree, counts, isANewChange) => {
  const carried = { ...theClass };
  // On a new change, the group of a written class names a commit of the change before, which the plan commit already holds, so the new change numbers its groups anew.
  if (isANewChange && Number.isFinite(theClass.group)) {
    delete carried.group;
    counts.groupsCleared += 1;
  }
  // A nested type never stands in its file by its dotted name, so the inner name decides whether the rename is written.
  if (isAText(theClass.oldName) && !currentTree.holdsTheWord(theClass.file, theClass.oldName.split(".").pop())) {
    delete carried.oldName;
    counts.renamesApplied += 1;
  }
  const removed = readList(theClass.removed).filter(name => currentTree.holdsTheWord(theClass.file, name));
  counts.removalsApplied += readList(theClass.removed).length - removed.length;
  if (removed.length) carried.removed = removed;
  else delete carried.removed;
  carried.fields = readList(theClass.fields).map(field => {
    if (!isAText(field.oldName) || currentTree.holdsTheWord(theClass.file, field.oldName)) return field;
    counts.renamesApplied += 1;
    const { oldName, ...written } = field;
    return written;
  });
  carried.methods = readList(theClass.methods).map(method => carryTheMethod(method, theClass.file, currentTree, counts));
  return carried;
};

// The model of the plan before, read against the plan commit: what that commit already holds stands as written, so a file it brought becomes modified, a rename or a removal it made leaves the model, and each method it wrote is marked unchanged; what it does not hold, such as the files of a stopped writer, keeps its change. On a new change, a written class also leaves its group. The objects of decisions.findings of the earlier run folder leave, because the run folder of this plan numbers its items anew.
export const carryTheModel = (given, currentTree, unfinishedGroups = new Set(), isANewChange = false) => {
  const counts = createCounts();
  const folders = readList(given.folders).map(folder => carryTheFolder(folder, currentTree, counts)).filter(Boolean);
  const droppedFiles = new Set(readList(given.folders).flatMap(folder => readList(folder.innerAbstractions)
    .filter(innerAbstraction => innerAbstraction.kind === KINDS.REMOVED && !currentTree.holdsThePath(getFileOfTheInnerAbstraction(folder, innerAbstraction)))
    .map(innerAbstraction => getFileOfTheInnerAbstraction(folder, innerAbstraction))));
  const keptInnerAbstractionOfFileMap = new Map(folders.flatMap(folder => folder.innerAbstractions.map(innerAbstraction => [getFileOfTheInnerAbstraction(folder, innerAbstraction), innerAbstraction])));
  const classes = readList(given.classes)
    .filter(theClass => !droppedFiles.has(theClass.file))
    .map(theClass => {
      const innerAbstraction = keptInnerAbstractionOfFileMap.get(theClass.file);
      // A class of a group no writer finished keeps its change, because the plan commit does not hold it, also where the class stood before the change.
      const isOfAnUnfinishedGroup = unfinishedGroups.has(Number.isFinite(theClass.group) ? theClass.group : 1);
      const isWritten = !isOfAnUnfinishedGroup && currentTree.holdsTheFile(theClass.file) && (!innerAbstraction || innerAbstraction.kind === KINDS.MODIFIED);
      return isWritten ? carryTheClass(theClass, currentTree, counts, isANewChange) : theClass;
    });
  const decisions = given.decisions || {};
  const findings = readList(decisions.findings).filter(finding => Number.isFinite(finding.run));
  counts.findingsOfTheRunDropped = readList(decisions.findings).length - findings.length;
  return { model: { ...given, folders, classes, decisions: { ...decisions, findings } }, counts };
};
