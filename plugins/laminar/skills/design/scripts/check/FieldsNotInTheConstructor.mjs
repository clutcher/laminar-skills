import { KINDS, isATestFileOfTheModel, isAText, isAnInterface, isMarkedUnchanged, readHeadTypeName, readList } from "../model/DesignModel.mjs";
import { readDeclaredFieldNames } from "./DeclaredFields.mjs";
import { DEFECT_CODES, createRecheckDefect } from "./DesignDefect.mjs";
import { readTreeFileOfTheClass } from "./LiteralTables.mjs";
import { isAConstructor } from "./SimplestForm.mjs";

const KINDS_IN_THE_CURRENT_TREE = new Set([KINDS.MODIFIED, KINDS.MOVED]);

const DATA_KIND_WORD = /\b(?:enum|record)\b/;

const DATA_KINDS = new Set(["domain object", "carrier"]);

const CONSTANT_NAME = /^[A-Z][A-Z0-9_]*$/;

const isACollaborator = (model, owner, typeText) => {
  const fieldClass = model.findClassOfTheType(readHeadTypeName(typeText), owner);
  return fieldClass !== null && !DATA_KIND_WORD.test(String(fieldClass.kindWord)) && !DATA_KINDS.has(fieldClass.represents) && readList(fieldClass.methods).length > 0;
};

const listConstructors = theClass => readList(theClass.methods).filter(method => isAConstructor(theClass, method));

const listTakenFields = (theClass, constructors) => {
  const takenNames = new Set(constructors.flatMap(constructor => readList(constructor.parameters)).map(parameter => parameter.name));
  return readList(theClass.fields).filter(field => takenNames.has(field.name));
};

const isAddedWithoutAValue = (field, declaredNames) => isAText(field.name)
  && !declaredNames.has(field.name)
  && !CONSTANT_NAME.test(field.name)
  && !isAText(field.oldName)
  && !isAText(field.value);

const describeTheField = (model, theClass, field, takenFields) => `${model.getClassDisplayName(theClass)} gets the new field ${field.name} of the type ${field.type}, and its constructor is marked unchanged and does not take it, while it takes ${takenFields.map(taken => taken.name).join(", ")}, so the class must build ${field.type} itself or leave the field empty; add ${field.name} to the parameters of the constructor and take the mark unchanged away, or answer under scriptCases with why this class builds ${field.type} itself`;

const isReadForItsConstructor = (model, theClass) => isAText(theClass.file)
  && KINDS_IN_THE_CURRENT_TREE.has(model.getKindOfClass(theClass))
  && !isAnInterface(theClass)
  && !DATA_KIND_WORD.test(String(theClass.kindWord))
  && !isATestFileOfTheModel(model, theClass.file);

const readFieldNamesOfTheTree = (model, theClass, currentTree) => {
  const file = readTreeFileOfTheClass(model, theClass);
  const text = currentTree.readFileText(file);
  return isAText(text) ? readDeclaredFieldNames(text, file, theClass.name) : null;
};

export const findFieldNotInConstructorDefects = (model, currentTree) => {
  const defects = [];
  for (const theClass of model.classes.filter(other => isReadForItsConstructor(model, other))) {
    const constructors = listConstructors(theClass);
    const takenFields = listTakenFields(theClass, constructors);
    const declaredNames = constructors.length && constructors.every(isMarkedUnchanged) && takenFields.length ? readFieldNamesOfTheTree(model, theClass, currentTree) : null;
    if (declaredNames === null) continue;

    readList(theClass.fields).forEach((field, at) => {
      if (takenFields.includes(field) || !isAddedWithoutAValue(field, declaredNames) || !isACollaborator(model, theClass, field.type)) return;
      defects.push(createRecheckDefect(DEFECT_CODES.FIELD_NOT_IN_CONSTRUCTOR, `${model.getClassPath(theClass)}.fields[${at}]`, describeTheField(model, theClass, field, takenFields)));
    });
  }
  return defects;
};
