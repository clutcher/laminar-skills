import { isATestFileOfTheModel, isAText, isAnInterface, readHeadTypeName, readList } from "../model/DesignModel.mjs";
import { DEFECT_CODES, createRecheckDefect } from "./DesignDefect.mjs";
import { isAJvmFile, usesSpring } from "./RegistryNames.mjs";

const METHOD_MARK = "#";

const listInterfacesOfTheModel = (model, theClass) => readList(theClass.implements)
  .map(typeName => model.findClassOfTheType(readHeadTypeName(typeName), theClass))
  .filter(supertype => supertype !== null && isAnInterface(supertype));

const listUsedMethodNames = (model, owner, fieldClass) => {
  const classNames = new Set([fieldClass.name, model.getClassDisplayName(fieldClass)]);
  const usedNames = readList(owner.methods)
    .flatMap(method => readList(method.calls))
    .filter(isAText)
    .map(call => call.split(METHOD_MARK))
    .filter(([className, methodName]) => classNames.has(className) && isAText(methodName))
    .map(([, methodName]) => methodName);
  return [...new Set(usedNames)];
};

const declaresEveryMethod = (theInterface, methodNames) => {
  const declaredNames = new Set(readList(theInterface.methods).map(method => method.name));
  return methodNames.every(methodName => declaredNames.has(methodName));
};

const describeTheField = (model, owner, field, theInterface, methodNames) => `${model.getClassDisplayName(owner)} declares its field ${field.name} with the class ${field.type}, and ${model.getClassDisplayName(theInterface)}, which ${field.type} implements, declares each method that ${model.getClassDisplayName(owner)} calls on it, ${methodNames.join(", ")}; declare the field with ${model.getClassDisplayName(theInterface)}, because a Spring class injects by the interface where a dependency has one (code-style spring.md §2), or answer under scriptCases with why the field needs the class itself`;

const isReadForTheFieldTypes = (model, theClass) => model.isChangedClass(theClass)
  && isAText(theClass.file)
  && isAJvmFile(theClass.file)
  && !isAnInterface(theClass)
  && !isATestFileOfTheModel(model, theClass.file);

export const findFieldTypedByTheClassDefects = model => {
  if (!usesSpring(model)) return [];

  const defects = [];
  for (const owner of model.classes.filter(theClass => isReadForTheFieldTypes(model, theClass))) {
    readList(owner.fields).forEach((field, at) => {
      const fieldClass = model.findClassOfTheType(readHeadTypeName(field.type), owner);
      if (fieldClass === null || isAnInterface(fieldClass)) return;

      const methodNames = listUsedMethodNames(model, owner, fieldClass);
      const theInterface = methodNames.length ? listInterfacesOfTheModel(model, fieldClass).find(supertype => declaresEveryMethod(supertype, methodNames)) : undefined;
      if (theInterface) defects.push(createRecheckDefect(DEFECT_CODES.FIELD_TYPED_BY_THE_CLASS, `${model.getClassPath(owner)}.fields[${at}].type`, describeTheField(model, owner, field, theInterface, methodNames)));
    });
  }
  return defects;
};
