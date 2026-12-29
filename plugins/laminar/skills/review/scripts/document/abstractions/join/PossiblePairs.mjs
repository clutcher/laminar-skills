import { differOnlyByAPrefix, isAnEndpointName } from "../../extract/EndpointName.mjs";
import { DeclaredForm } from "../reading/Reading.mjs";
import { NameDifference, createJoinKey, findDifferenceOfPossiblySameNames } from "./NameKey.mjs";

const createPairKey = (leftRef, rightRef) => [leftRef, rightRef].sort().join("|");

function listEnclosingRefs(thing, thingsByRefMap) {
  const enclosingRefs = [];
  for (let ref = thing.enclosingRef; ref !== undefined; ref = thingsByRefMap.get(ref)?.enclosingRef) enclosingRefs.push(ref);
  return enclosingRefs;
}

const standInOneStructure = (left, right) => left.structureReadings.some(reading => right.structureReadings.includes(reading));

const FORMS_OF_A_SCHEMA_AND_A_DATABASE = Object.freeze([DeclaredForm.TYPE_OF_A_SCHEMA, DeclaredForm.TABLE_OF_A_DATABASE]);

const areASchemaAndADatabase = things => things.flatMap(({ declaredForms = [] }) => declaredForms).every(declaredForm => FORMS_OF_A_SCHEMA_AND_A_DATABASE.includes(declaredForm));

const standsAlone = ({ joinsOnlyInItsOwner, statedEnclosingRef }) => joinsOnlyInItsOwner !== true && statedEnclosingRef === undefined;

const isJoinedOnlyInItsOwner = ({ joinsOnlyInItsOwner }) => joinsOnlyInItsOwner === true;

function findReasonOfOneName(left, right) {
  if (isJoinedOnlyInItsOwner(left) || isJoinedOnlyInItsOwner(right)) return standsAlone(left) || standsAlone(right) ? NameDifference.INSIDE_ANOTHER_THING : undefined;
  if (left.isKeptApartByItsForm || right.isKeptApartByItsForm) return areASchemaAndADatabase([left, right]) ? NameDifference.DECLARED_IN_TWO_FORMS : NameDifference.DECLARED_IN_OTHER_FORMS;
  if (left.isKeptApartFromAField || right.isKeptApartFromAField) return NameDifference.FIELD_OF_A_SCHEMA;
  return left.isKeptApartByItsHeading && right.isKeptApartByItsHeading ? NameDifference.NO_DIFFERENCE : undefined;
}

function findReasonOfThePair(left, right) {
  if (createJoinKey(left.name) === createJoinKey(right.name)) return findReasonOfOneName(left, right);
  if (isJoinedOnlyInItsOwner(left) || isJoinedOnlyInItsOwner(right)) return undefined;
  if (isAnEndpointName(left.name) || isAnEndpointName(right.name)) return differOnlyByAPrefix(left.name, right.name) ? NameDifference.PREFIX_OF_A_PATH : undefined;
  return findDifferenceOfPossiblySameNames(left.name, right.name);
}

export function listPossiblePairs(things, relations) {
  const thingsByRefMap = new Map(things.map(thing => [thing.ref, thing]));
  const connectedPairKeys = new Set(relations.map(relation => createPairKey(relation.fromRef, relation.toRef)));
  const isKeptApartByTheText = (left, right) =>
    listEnclosingRefs(left, thingsByRefMap).includes(right.ref)
    || listEnclosingRefs(right, thingsByRefMap).includes(left.ref)
    || connectedPairKeys.has(createPairKey(left.ref, right.ref))
    || standInOneStructure(left, right);

  const namedThings = things.filter(thing => !thing.isRule && thing.entryKeys.length > 0);
  return namedThings.flatMap((left, index) =>
    namedThings.slice(index + 1).flatMap(right => {
      const reason = findReasonOfThePair(left, right);
      if (reason === undefined || isKeptApartByTheText(left, right)) return [];
      return [{ refs: [left.ref, right.ref], reason }];
    }),
  );
}
