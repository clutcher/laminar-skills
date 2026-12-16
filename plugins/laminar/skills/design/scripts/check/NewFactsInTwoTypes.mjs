import { splitNameWords } from "../../../review/scripts/code/index.mjs";
import { isAText, readHeadTypeName } from "../model/DesignModel.mjs";
import { DEFECT_CODES, createRecheckDefect } from "./DesignDefect.mjs";
import { areRelatedByTheirDesign, isADomainObject, isATypeOfASchema, listInstanceFields, listTypesOfAModuleBoundary, mayBeACopy } from "./DomainObjectCopies.mjs";
import { MEMBER_WRITES, findTheMemberWrite } from "./WrittenMembers.mjs";

const DOMAIN_OBJECT = "domain object";

const ID_WORD = "id";

const MINIMUM_REPEATED_FACTS = 2;

const ANNOTATION = /@[\w$.]+(?:\([^)]*\))?\s*/g;

const readInnermostName = typeName => typeName.split(".").pop();

const readNameOfTheFieldType = field => (isAText(field.type) ? readInnermostName(readHeadTypeName(field.type.replace(ANNOTATION, ""))) : "");

const holdTheSameFact = (field, otherField) => field.name === otherField.name && readNameOfTheFieldType(field) === readNameOfTheFieldType(otherField);

const listWordsOfTheType = theClass => splitNameWords(readInnermostName(theClass.name));

const readIdNameOf = theClass => [...listWordsOfTheType(theClass), ID_WORD].join(" ");

const readWordsOfTheField = field => splitNameWords(field.name).join(" ");

const findTheIdOfTheOther = (typeWithTheId, other) => listInstanceFields(typeWithTheId).find(field => readWordsOfTheField(field) === readIdNameOf(other));

const hasAnIdOfItsOwn = theClass => listInstanceFields(theClass).some(field => [ID_WORD, readIdNameOf(theClass)].includes(readWordsOfTheField(field)));

const holdsEveryWordOf = (theClass, other) => {
  const words = new Set(listWordsOfTheType(theClass));
  return listWordsOfTheType(other).every(word => words.has(word));
};

const shareTheWordOfTheThing = (theClass, other) => holdsEveryWordOf(theClass, other) || holdsEveryWordOf(other, theClass);

const standsForAThing = (model, theClass) => isAText(theClass.name)
  && isADomainObject(model, theClass)
  && !isATypeOfASchema(theClass)
  && (theClass.represents === undefined || theClass.represents === DOMAIN_OBJECT);

const mayStandForOneThing = (typeWithTheId, other) => !shareTheWordOfTheThing(typeWithTheId, other)
  && !areRelatedByTheirDesign(typeWithTheId, other)
  && !mayBeACopy(typeWithTheId, other);

const isANewFact = (model, currentTree, theClass, field) => !isAText(field.oldName)
  && findTheMemberWrite(model, currentTree, theClass, field.name) === MEMBER_WRITES.WRITTEN;

const readTheSharedFacts = (model, currentTree, typeWithTheId, other, idField) => {
  const newNames = [];
  const repeatedNames = [];
  for (const field of listInstanceFields(typeWithTheId)) {
    const otherField = listInstanceFields(other).find(fieldOfTheOther => holdTheSameFact(field, fieldOfTheOther));
    if (field === idField || !otherField) continue;

    const isNewInBoth = isANewFact(model, currentTree, typeWithTheId, field) && isANewFact(model, currentTree, other, otherField);
    (isNewInBoth ? newNames : repeatedNames).push(field.name);
  }
  return { newNames, repeatedNames };
};

const describeTheTwoPlaces = (typeWithTheId, other, idField, { newNames, repeatedNames }) => `${typeWithTheId.name} holds ${idField.name}, the id of ${other.name}, has no id of its own and repeats ${repeatedNames.join(", ")} of ${other.name}, and the change adds ${newNames.join(", ")} to both, so 1 fact gets 2 places; say in 1 word which thing each type stands for, because 2 names promise 2 things: where it is 1 thing, leave 1 type for it, or keep ${newNames.join(", ")} in 1 of the 2 types and ask the user under questions whether the other type stays; where they are 2 things, answer under scriptCases with both types and the event of the business that makes each one`;

const namesBothTypes = (typeWithTheId, other) => (_model, _theClass, reason) => {
  const namedTypes = new Set(String(reason || "").match(/[\w$]+/g));
  return [typeWithTheId, other].every(theClass => namedTypes.has(readInnermostName(theClass.name)));
};

export const findNewFactInTwoTypesDefects = (model, currentTree) => {
  const boundaryTypes = listTypesOfAModuleBoundary(model);
  const things = model.classes.filter(theClass => standsForAThing(model, theClass) && !boundaryTypes.has(theClass));
  const defects = [];
  for (const typeWithTheId of things.filter(theClass => !hasAnIdOfItsOwn(theClass))) {
    for (const other of things) {
      const idField = findTheIdOfTheOther(typeWithTheId, other);
      if (typeWithTheId === other || !idField || !mayStandForOneThing(typeWithTheId, other)) continue;

      const sharedFacts = readTheSharedFacts(model, currentTree, typeWithTheId, other, idField);
      if (!sharedFacts.newNames.length || sharedFacts.repeatedNames.length < MINIMUM_REPEATED_FACTS) continue;

      const defect = createRecheckDefect(DEFECT_CODES.NEW_FACT_IN_2_TYPES, model.getClassPath(typeWithTheId), describeTheTwoPlaces(typeWithTheId, other, idField, sharedFacts));
      defects.push({ ...defect, answerTest: namesBothTypes(typeWithTheId, other) });
    }
  }
  return defects;
};
