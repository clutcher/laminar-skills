import path from "node:path";
import { KINDS, getFileOfTheInnerAbstraction, isAText, readList } from "../model/DesignModel.mjs";
import { isAReadExtension, isATestFile } from "../model/SourceLanguages.mjs";
import { splitAtTopLevelCommas } from "../model/TypeArguments.mjs";
import { readClassDeclaration } from "../check/ClassDeclaration.mjs";
import { listDeclaredMethods } from "../check/DeclaredMethods.mjs";

const FIRST_GROUP = 1;

// The interfaces a class head names after implements, in Java and TypeScript.
const IMPLEMENTED_LIST = /\bimplements\s+([^{]+)$/;

const readSimpleTypeName = typeText => typeText.replace(/<[\s\S]*$/, "").trim().split(".").pop();

const readGroupOfTheClass = theClass => (Number.isFinite(theClass.group) ? theClass.group : FIRST_GROUP);

const readNameOfTheFile = file => path.posix.basename(file).replace(/\.[^.]*$/, "");

const listInnerAbstractionFiles = (model, kind) => model.folders.flatMap(folder => readList(folder.innerAbstractions)
  .filter(innerAbstraction => innerAbstraction.kind === kind)
  .map(innerAbstraction => ({ innerAbstraction, file: getFileOfTheInnerAbstraction(folder, innerAbstraction) })));

// The interfaces that the class of a file of the current tree implements, the class named as its file.
const listImplementedNames = (currentTree, file) => {
  const text = currentTree.readFileText(file);
  const declaration = text === null ? null : readClassDeclaration(text, readNameOfTheFile(file));
  const implemented = declaration ? IMPLEMENTED_LIST.exec(declaration.headText.trim()) : null;
  return implemented ? splitAtTopLevelCommas(implemented[1]).map(readSimpleTypeName).filter(Boolean) : [];
};

// A method that the model removes whose current body names the removed class builds it, such as the factory method of a wiring class.
const listFactoryRemovals = (model, currentTree, removedClassName) => model.classes.flatMap(theClass => {
  const removedNames = readList(theClass.removed);
  const text = removedNames.length && isAText(theClass.file) ? currentTree.readFileText(theClass.file) : null;
  const methods = text === null ? [] : listDeclaredMethods(text, theClass.file, theClass.name) || [];
  const namesTheClass = new RegExp(`(^|[^\\w$])${removedClassName.replace(/[$]/g, "\\$")}([^\\w$]|$)`);
  return methods
    .filter(method => removedNames.includes(method.name) && namesTheClass.test(method.bodyText))
    .map(method => ({ theClass, member: method.name }));
});

// Each production file that the model removes, whose code moved to no created file, and whose class implements an interface that a production class the change creates or moves also implements: that class replaces it, and the replacement stands in the group of that class, with each removal of a method that builds the removed class. A moved class counts, because an earlier plan may have created it and left the removal to a group that never ran.
export const listReplacements = (model, currentTree) => {
  if (!currentTree) return [];

  const placedFiles = new Set([...listInnerAbstractionFiles(model, KINDS.CREATED), ...listInnerAbstractionFiles(model, KINDS.MOVED)].map(({ file }) => file));
  const movedFromFiles = new Set(listInnerAbstractionFiles(model, KINDS.CREATED).map(({ innerAbstraction }) => innerAbstraction.oldPath).filter(isAText));
  const replacingClasses = model.classes.filter(theClass => placedFiles.has(theClass.file) && !isATestFile(theClass.file));
  return listInnerAbstractionFiles(model, KINDS.REMOVED)
    .map(({ file }) => file)
    .filter(file => !movedFromFiles.has(file) && isAReadExtension(file) && !isATestFile(file))
    .flatMap(removedFile => {
      const implementedNames = listImplementedNames(currentTree, removedFile);
      const replacement = replacingClasses.find(theClass => readList(theClass.implements).map(readSimpleTypeName).some(name => implementedNames.includes(name)));
      if (!replacement) return [];

      const removedClassName = readNameOfTheFile(removedFile);
      const sharedInterface = readList(replacement.implements).map(readSimpleTypeName).find(name => implementedNames.includes(name));
      return [{ removedFile, removedClassName, sharedInterface, replacement, group: readGroupOfTheClass(replacement), factoryRemovals: listFactoryRemovals(model, currentTree, removedClassName) }];
    });
};
