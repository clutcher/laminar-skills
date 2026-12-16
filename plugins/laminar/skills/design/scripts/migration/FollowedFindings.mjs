import { KINDS, isATestFileOfTheModel, isAText, isAnInterface, readList } from "../model/DesignModel.mjs";

const METHOD_MARK = "#";

const isOfARemovedClass = (model, classOfTheName, file, className) => {
  const child = model.findChildOfTheFile(classOfTheName ? classOfTheName.file : file);
  if (child && child.kind === KINDS.REMOVED) return true;
  return !classOfTheName && Boolean(child) && readList(child.removedClasses).includes(className);
};

const listMethodsTheModelNamesAsReplacement = (model, createdClasses, removedMethodName) => createdClasses
  .flatMap(theClass => readList(theClass.replacedBy))
  .filter(replacement => replacement.removed === removedMethodName)
  .map(replacement => ({ theClass: model.findClass(replacement.by), method: model.findMethod(replacement.by) }))
  .filter(({ theClass, method }) => method !== null && createdClasses.includes(theClass));

const listMethodsOfTheName = (createdClasses, methodName) => createdClasses.flatMap(theClass => {
  const method = readList(theClass.methods).find(other => other.name === methodName);
  return method ? [{ theClass, method }] : [];
});

export const listMethodsThatTakeTheFinding = (model, classOfTheName, { className, methodName }, { file, testCode }) => {
  if (!methodName || !isOfARemovedClass(model, classOfTheName, file, className)) return [];

  const createdClasses = model.classes.filter(theClass => isAText(theClass.file)
    && model.getKindOfClass(theClass) === KINDS.CREATED
    && !isAnInterface(theClass)
    && isATestFileOfTheModel(model, theClass.file) === Boolean(testCode));
  const replacements = listMethodsTheModelNamesAsReplacement(model, createdClasses, `${className}${METHOD_MARK}${methodName}`);
  return replacements.length ? replacements : listMethodsOfTheName(createdClasses, methodName);
};
