import { KINDS, isAText, isMarkedUnchanged, readList } from "../model/DesignModel.mjs";

export const MEMBER_WRITES = Object.freeze({ WRITTEN: "written", KEPT: "kept", UNKNOWN: "unknown" });

const readCurrentFile = (model, theClass) => {
  const innerAbstraction = model.findInnerAbstractionOfTheFile(theClass.file);
  return innerAbstraction && isAText(innerAbstraction.oldPath) ? innerAbstraction.oldPath : theClass.file;
};

// Whether the change writes the member in a form the tree does not hold: a renamed method, a member of a created class, a file the tree lacks, a signature or a word the tree lacks; unknown where no tree is given for a class the change does not create.
export const findTheMemberWrite = (model, currentTree, theClass, memberName) => {
  const method = readList(theClass.methods).find(listed => listed.name === memberName);
  const field = readList(theClass.fields).find(listed => listed.name === memberName);
  if (!method && !field) return MEMBER_WRITES.KEPT;
  if (method && isMarkedUnchanged(method)) return MEMBER_WRITES.KEPT;
  if (method && isAText(method.oldName)) return MEMBER_WRITES.WRITTEN;
  if (model.getKindOfClass(theClass) === KINDS.CREATED) return MEMBER_WRITES.WRITTEN;
  if (!currentTree) return MEMBER_WRITES.UNKNOWN;

  const currentFile = readCurrentFile(model, theClass);
  if (currentTree.readFileText(currentFile) === null) return MEMBER_WRITES.WRITTEN;
  const holdsTheMember = method ? currentTree.holdsTheSignature(currentFile, method) : currentTree.holdsTheWord(currentFile, field.name);
  return holdsTheMember ? MEMBER_WRITES.KEPT : MEMBER_WRITES.WRITTEN;
};
