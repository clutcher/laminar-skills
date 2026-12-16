import { DOES, isAText, isATestFileOfTheModel, readList, readTypeNames } from "../model/DesignModel.mjs";
import { DEFECT_CODES, createRecheckDefect } from "./DesignDefect.mjs";
import { isATypesOnlyFile } from "../../../review/scripts/code/index.mjs";

const DOMAIN_ZONE = "domain";

const INTERFACE_KIND_WORD = /\binterface\b/;

const ENUM_KIND_WORD = /\benum\b/;

// A failure type is named for its failure in every stack the skill reads, so its name or the name of the type it extends ends in Exception or Error.
const FAILURE_TYPE_NAME = /(?:Exception|Error)$/;

// A constant of a class is written in upper case in Java, Kotlin, TypeScript and Python, so its name marks it where the model has no mark of its own.
const CONSTANT_NAME = /^[A-Z][A-Z0-9_]*$/;

// The folders of the backend layout that hold an entry, an outside call or a setting, whose types translate to or from a domain object and so may repeat its fields.
const TRANSLATING_FOLDER_NAMES = new Set(["in", "out", "web", "config"]);

// The folders that wrap 1 module: app, in and out stand inside the module folder of the backend layout, and src inside the module folder of a build.
const MODULE_INNER_FOLDER_NAMES = new Set(["app", "in", "out", "src"]);

// The folder of the types that a module exposes to other modules, as the modular monolith of the book names it beside internal.
const EXPOSED_FOLDER_NAME = "exposed";

const MINIMUM_FIELD_COUNT = 3;

const REPEATED_SHARE = 0.8;

const readFolderNames = theClass => String(theClass.file || "").split("/").slice(0, -1);

// The module of a class is the folder above its first app, in, out or src folder, or its first folder where its path holds none.
export const readModuleOfTheClass = theClass => {
  const folderNames = readFolderNames(theClass);
  const innerAt = folderNames.findIndex(folderName => MODULE_INNER_FOLDER_NAMES.has(folderName));
  return innerAt >= 0 ? folderNames.slice(0, innerAt).join("/") : folderNames[0] || "";
};

const isAFailureType = theClass => FAILURE_TYPE_NAME.test(String(theClass.name || "")) || readList(theClass.extends).some(name => FAILURE_TYPE_NAME.test(String(name)));

// Where no zone order applies the model gives no zone, so a class without a zone stands in the domain unless a folder of its path is an in, out, web or config folder.
const standsInTheDomain = theClass => {
  if (theClass.zone !== undefined) return theClass.zone === DOMAIN_ZONE;
  return !readFolderNames(theClass).some(folderName => TRANSLATING_FOLDER_NAMES.has(folderName));
};

const listReferredTypeTexts = theClass => [
  ...readList(theClass.fields).map(field => field.type),
  ...readList(theClass.methods).flatMap(method => [method.returns, ...readList(method.parameters).map(parameter => parameter.type)]),
];

// The classes that a class names by a field type, a parameter or return type, or a call.
const listReferredClasses = (model, theClass) => [
  ...listReferredTypeTexts(theClass).flatMap(readTypeNames).map(typeName => model.findClassOfTheType(typeName, theClass)),
  ...readList(theClass.methods).flatMap(method => readList(method.calls)).map(called => model.findClass(called)),
].filter(Boolean);

// A type that a module boundary declares, in an exposed folder or read by a class of another module, stands for the hidden domain object at that boundary, so it is no copy.
export const listTypesOfAModuleBoundary = model => {
  const boundaryTypes = new Set(model.classes.filter(theClass => readFolderNames(theClass).includes(EXPOSED_FOLDER_NAME)));
  for (const user of model.classes) {
    if (isATestFileOfTheModel(model, user.file || "")) continue;
    const userModule = readModuleOfTheClass(user);
    for (const referredClass of listReferredClasses(model, user)) {
      if (readModuleOfTheClass(referredClass) !== userModule) boundaryTypes.add(referredClass);
    }
  }
  return boundaryTypes;
};

export const isADomainObject = (model, theClass) => standsInTheDomain(theClass)
  && !isATestFileOfTheModel(model, theClass.file || "")
  && !model.isRemovedClass(theClass)
  && !INTERFACE_KIND_WORD.test(String(theClass.kindWord || ""))
  && !ENUM_KIND_WORD.test(String(theClass.kindWord || ""))
  && !isAFailureType(theClass)
  && (theClass.does === undefined || theClass.does === DOES.COMPUTES);

export const listInstanceFields = theClass => readList(theClass.fields).filter(field => isAText(field.name) && !CONSTANT_NAME.test(field.name));

const listInstanceFieldNames = theClass => listInstanceFields(theClass).map(field => field.name);

const readSupertypeNames = theClass => [...readList(theClass.extends), ...readList(theClass.implements)].map(String);

const isNestedIn = (theClass, other) => String(theClass.name || "").startsWith(`${other.name}.`);

const readOuterName = theClass => String(theClass.name || "").split(".").slice(0, -1).join(".");

// 2 cases of 1 closed set, 2 types nested in 1 type, a type nested in the other and a type that extends or implements the other share their fields by their design, not by a copy.
export const areRelatedByTheirDesign = (theClass, other) => {
  const otherSupertypeNames = readSupertypeNames(other);
  if (readSupertypeNames(theClass).some(name => otherSupertypeNames.includes(name))) return true;
  if (readSupertypeNames(theClass).includes(other.name) || otherSupertypeNames.includes(theClass.name)) return true;
  if (isNestedIn(theClass, other) || isNestedIn(other, theClass)) return true;

  const outerName = readOuterName(theClass);
  return outerName !== "" && outerName === readOuterName(other);
};

export const isATypeOfASchema = theClass => isATypesOnlyFile(String(theClass.file || ""));

// A type of a schema carries the data of a domain object across the edge of the application, so beside that object it is no copy, while 2 types of the same side may still stand for 1 thing.
const standOnTheSameSideOfTheSchema = (theClass, other) => isATypeOfASchema(theClass) === isATypeOfASchema(other);

const countRepeatedFieldNames = (ownNames, otherNames) => otherNames.filter(name => ownNames.includes(name)).length;

const repeatsTheFieldsOf = (ownNames, otherNames) => {
  if (ownNames.length < MINIMUM_FIELD_COUNT || otherNames.length < MINIMUM_FIELD_COUNT) return false;

  const repeatedCount = countRepeatedFieldNames(ownNames, otherNames);
  return repeatedCount / ownNames.length >= REPEATED_SHARE && repeatedCount / otherNames.length >= REPEATED_SHARE;
};

export const mayBeACopy = (theClass, other) => readModuleOfTheClass(theClass) === readModuleOfTheClass(other)
  && !areRelatedByTheirDesign(theClass, other)
  && standOnTheSameSideOfTheSchema(theClass, other)
  && repeatsTheFieldsOf(listInstanceFieldNames(theClass), listInstanceFieldNames(other));

const mayCopyADomainObject = (model, theClass, boundaryTypes) => model.isChangedClass(theClass) && isADomainObject(model, theClass) && !boundaryTypes.has(theClass);

const findCopiedDomainObject = (model, theClass, boundaryTypes) => {
  for (const other of model.classes) {
    if (other === theClass || !isADomainObject(model, other) || boundaryTypes.has(other)) continue;
    // A pair of 2 changed types is reported once, on the type that the model lists later.
    if (mayCopyADomainObject(model, other, boundaryTypes) && model.classes.indexOf(other) > model.classes.indexOf(theClass)) continue;
    if (mayBeACopy(theClass, other)) return other;
  }
  return null;
};

const createCopyDefect = (model, theClass, copiedObject) => {
  const otherNames = listInstanceFieldNames(copiedObject);
  const repeatedNames = listInstanceFieldNames(theClass).filter(name => otherNames.includes(name));
  return createRecheckDefect(
    DEFECT_CODES.COPIES_A_DOMAIN_OBJECT,
    model.getClassPath(theClass),
    `${theClass.name} repeats ${repeatedNames.length} of the ${otherNames.length} fields of ${copiedObject.name}, a domain object of the same module: ${repeatedNames.join(", ")}`,
  );
};

// A changed domain object whose instance fields and those of another domain object of the same module each repeat 4 in 5 or more of the other, both with 3 or more, may copy that type, unless 1 of the 2 is a type of a module boundary. It is a recheck case, because only the business tells whether the 2 are 1 thing of the domain or 2 things that hold the same values today.
export const findDomainObjectCopyDefects = model => {
  const boundaryTypes = listTypesOfAModuleBoundary(model);
  const defects = [];
  for (const theClass of model.classes) {
    if (!mayCopyADomainObject(model, theClass, boundaryTypes)) continue;

    const copiedObject = findCopiedDomainObject(model, theClass, boundaryTypes);
    if (copiedObject) defects.push(createCopyDefect(model, theClass, copiedObject));
  }
  return defects;
};
