import { isAMethodName, isAText, isATestFileOfTheModel, readList } from "../model/DesignModel.mjs";
import { isAClassOfStaticFunctions } from "./CodeStyleNames.mjs";
import { DEFECT_CODES, createRecheckDefect } from "./DesignDefect.mjs";

const REFUSAL_STATEMENT = /\b(?:throw|raise)\b/;

const listMethodsOfTheOwner = (theClass, ownerMethod) => {
  if (!ownerMethod) return readList(theClass.methods);

  const usedNames = new Set(readList(ownerMethod.uses));
  return [ownerMethod, ...readList(theClass.methods).filter(method => method !== ownerMethod && usedNames.has(method.name))];
};

const refusesAValue = (theClass, ownerMethod) => listMethodsOfTheOwner(theClass, ownerMethod).some(method => isAText(method.body) && REFUSAL_STATEMENT.test(method.body));

const describeTheOwner = (ownerName, decision, className) => `${ownerName} owns "${decision}" and refuses a value, but ${className} holds only static functions; give the check to a class of work whose method takes the domain object, such as a validator, and list under callers every path that stores the object`;

export const findStaticFunctionOwnerDefects = model => {
  const defects = [];
  for (const owner of readList(model.decisions.owners)) {
    const theClass = model.findClass(owner.owner);
    if (!theClass || isATestFileOfTheModel(model, theClass.file) || !isAClassOfStaticFunctions(theClass)) continue;

    const ownerMethod = isAMethodName(owner.owner) ? model.findMethod(owner.owner) : null;
    if (!refusesAValue(theClass, ownerMethod)) continue;

    const path = ownerMethod ? model.getMethodPath(theClass, ownerMethod) : model.getClassPath(theClass);
    defects.push(createRecheckDefect(DEFECT_CODES.OWNER_IN_A_CLASS_OF_STATIC_FUNCTIONS, path, describeTheOwner(owner.owner, owner.decision, theClass.name)));
  }
  return defects;
};
