import { RelationKind } from "../../../abstractions/Abstraction.mjs";
import { normalizeStatedText } from "../../../abstractions/StatedTextMatch.mjs";
import { HeadingLookup } from "../HeadingLookup.mjs";

export const UnresolvedReason = Object.freeze({
  NO_ONE_THING: "no 1 abstraction has this name",
});

const SOURCE_WORDS_OF_A_TABLE = Object.freeze(["table", "entity"]);

const RELATION_ENDS = Object.freeze([
  { end: "from", refField: "fromRef" },
  { end: "to", refField: "toRef" },
]);

const formatAround = (around = []) => around.map(({ word, text = "" }) => `${word} ${text}`).join("; ");

function listStatedRelations(readings, refsByEntryKeyMap) {
  return readings.flatMap(({ form, abstractions, relations }, readingIndex) => {
    const namesByKeyMap = new Map(abstractions.map(abstraction => [abstraction.key, abstraction.name.text]));
    return relations.map(({ relation, fromKey, toKey, text, around }) => ({
      relation: relation ?? RelationKind.DEPENDS,
      form,
      text,
      around,
      fromName: namesByKeyMap.get(fromKey) ?? fromKey,
      toName: namesByKeyMap.get(toKey) ?? toKey,
      fromRef: refsByEntryKeyMap.get(`${readingIndex}/${fromKey}`),
      toRef: refsByEntryKeyMap.get(`${readingIndex}/${toKey}`),
    }));
  });
}

const createPlaceOfTheText = text => (text === undefined ? undefined : { fromLine: text.fromLine, toLine: text.toLine });

const createRelation = ({ relation, fromRef, toRef, text, around, form }, source) => ({
  relation,
  fromRef,
  toRef,
  text: text?.text ?? "",
  place: text === undefined ? undefined : { source, ...createPlaceOfTheText(text) },
  ...(around === undefined ? {} : { around }),
  form,
});

function createReturnMessage(returnMessage, source) {
  const { relation, ...message } = createRelation(returnMessage, source);
  return message;
}

const listUnresolvedEnds = statedRelation =>
  RELATION_ENDS.filter(({ refField }) => statedRelation[refField] === undefined).map(({ end }) => ({
    end,
    name: statedRelation[`${end}Name`],
    text: statedRelation.text?.text ?? "",
    reason: UnresolvedReason.NO_ONE_THING,
  }));

const hasBothEnds = statedRelation => statedRelation.fromRef !== undefined && statedRelation.toRef !== undefined;

const isATable = thing => SOURCE_WORDS_OF_A_TABLE.includes(thing?.sourceWord?.text.toLowerCase());

const isStatedByAStructure = thing => thing.structureReadings.length > 0;

const createEndsKey = ({ fromRef, toRef }) => `${fromRef}|${toRef}`;

const isAWrite = ({ relation }) => relation === RelationKind.WRITES;

function findTableOfTheField(fieldRef, thingsByRefMap) {
  const field = thingsByRefMap.get(fieldRef);
  const enclosingThing = thingsByRefMap.get(field.statedEnclosingRef);
  return enclosingThing !== undefined && (field.isAFieldOfStoredData || (isATable(enclosingThing) && isStatedByAStructure(field))) ? enclosingThing : undefined;
}

const isTheSameStatement = (relation, otherRelation) =>
  relation.fromRef === otherRelation.fromRef && relation.place?.fromLine === otherRelation.place?.fromLine && normalizeStatedText(relation.text) === normalizeStatedText(otherRelation.text);

function writeOnTheTablesOfTheFields(relations, thingsByRefMap) {
  const ownershipKeys = new Set(relations.filter(({ relation }) => relation === RelationKind.OWNS).map(createEndsKey));
  const isAWriteOfTheOwner = relation => ownershipKeys.has(createEndsKey(relation));
  const writesOnOwnFields = relations.filter(relation => isAWrite(relation) && isAWriteOfTheOwner(relation) && findTableOfTheField(relation.toRef, thingsByRefMap) !== undefined);
  const repeatsAWriteOnAnOwnField = relation =>
    writesOnOwnFields.some(write => findTableOfTheField(write.toRef, thingsByRefMap).ref === relation.toRef && isTheSameStatement(write, relation));

  return relations.flatMap(relation => {
    if (!isAWrite(relation) || isAWriteOfTheOwner(relation)) return [relation];
    if (repeatsAWriteOnAnOwnField(relation)) return [];

    const table = findTableOfTheField(relation.toRef, thingsByRefMap);
    return table === undefined ? [relation] : [relation, { ...relation, toRef: table.ref }];
  });
}

function listRelationsWithoutDoubles(relations, headingLookup) {
  const findHeadingIdOfTheWrite = relation => (isAWrite(relation) && relation.place !== undefined ? headingLookup.findHeadingAboveTheLine(relation.place.fromLine)?.id : undefined);
  const relationsByKeyMap = new Map();
  for (const relation of relations) {
    const key = [relation.relation, relation.fromRef, relation.toRef, normalizeStatedText(relation.text), formatAround(relation.around), findHeadingIdOfTheWrite(relation)].join("|");
    if (!relationsByKeyMap.has(key)) relationsByKeyMap.set(key, relation);
  }
  return [...relationsByKeyMap.values()];
}

export function joinReturnMessages(readings, things) {
  const refsByEntryKeyMap = new Map(things.flatMap(thing => thing.entryKeys.map(entryKey => [entryKey, thing.ref])));
  const source = things[0]?.namePlace.source;
  return readings.flatMap(({ returnMessages = [], form }, readingIndex) =>
    returnMessages
      .map(({ fromKey, toKey, text, around }) => ({ fromRef: refsByEntryKeyMap.get(`${readingIndex}/${fromKey}`), toRef: refsByEntryKeyMap.get(`${readingIndex}/${toKey}`), text, around, form }))
      .filter(hasBothEnds)
      .map(returnMessage => createReturnMessage(returnMessage, source)));
}

export function joinRelations(readings, things, headings) {
  const thingsByRefMap = new Map(things.map(thing => [thing.ref, thing]));
  const refsByEntryKeyMap = new Map(things.flatMap(thing => thing.entryKeys.map(entryKey => [entryKey, thing.ref])));
  const source = things[0]?.namePlace.source;
  const statedRelations = listStatedRelations(readings, refsByEntryKeyMap);
  const relations = statedRelations
    .filter(hasBothEnds)
    .map(statedRelation => createRelation(statedRelation, source))
    .sort((first, second) => (first.place?.fromLine ?? 0) - (second.place?.fromLine ?? 0));
  return {
    relations: listRelationsWithoutDoubles(writeOnTheTablesOfTheFields(relations, thingsByRefMap), new HeadingLookup(headings)),
    unresolvedRelations: statedRelations.flatMap(listUnresolvedEnds),
  };
}
