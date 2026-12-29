import { isAnEndpointName } from "../extract/EndpointName.mjs";
import { buildAbstractionIdsByRefMap, TreeName } from "../../abstractions/AbstractionIds.mjs";
import { BodyAvailability, Mention } from "../../abstractions/Abstraction.mjs";
import { createStatedTextWithItsCell } from "../../abstractions/StatedTextCell.mjs";
import { createTextOnTheHeading } from "../../enrichments/declarations/TextOnTheHeading.mjs";

const createMissingFieldsLeftOut = fields => Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));

const createStoredTextWhereStated = statedText => (statedText === undefined ? undefined : createStatedTextWithItsCell(statedText));

function findTreeOfTheThing(thing, thingsByRefMap) {
  if (thing.isHeading) return TreeName.DOCUMENT;
  if (!thing.isRule) return TreeName.DESIGN;
  const enclosing = thingsByRefMap.get(thing.enclosingRef);
  return enclosing === undefined || enclosing.isHeading || enclosing.isRule ? TreeName.DOCUMENT : TreeName.DESIGN;
}

function buildDesignIdsByRefMap(designThings) {
  const designRefs = new Set(designThings.map(thing => thing.ref));
  const refs = designThings.map(({ ref, enclosingRef, name }) => ({ ref, enclosingAbstractionRef: designRefs.has(enclosingRef) ? enclosingRef : undefined, name }));
  return buildAbstractionIdsByRefMap(TreeName.DESIGN, refs);
}

function buildDocumentIdsByRefMap(headingAbstractions, documentThings) {
  const headingRefs = headingAbstractions.map(heading => ({ ref: heading.id, enclosingAbstractionRef: heading.enclosingAbstractionId, name: heading.name }));
  const refsBelowTheHeadings = documentThings.filter(thing => !thing.isHeading).map(({ ref, enclosingRef, name }) => ({ ref, enclosingAbstractionRef: enclosingRef, name }));
  return buildAbstractionIdsByRefMap(TreeName.DOCUMENT, [...headingRefs, ...refsBelowTheHeadings]);
}

const isNamedByItsHeading = ({ isHeading, isNamedInTheFrontMatter }) => isHeading && !isNamedInTheFrontMatter;

const isTheTitle = thing => isNamedByItsHeading(thing) && thing.enclosingRef === undefined && thing.name !== "";

function listMarksOfTheEndpoints(things) {
  const refsOfTheBodies = new Set(things.filter(({ isABodyField }) => isABodyField).map(({ enclosingRef }) => enclosingRef));
  const isAPartBesideTheBody = ({ isAPartOfTheForm, enclosingRef }) => isAPartOfTheForm && refsOfTheBodies.has(enclosingRef);
  return things.map(thing => ({ ...thing, isListedByItsForm: isAnEndpointName(thing.name) && !refsOfTheBodies.has(thing.ref), isNoEntryOfAList: thing.isNoEntryOfAList || isAPartBesideTheBody(thing) }));
}

const isAnEntryOfItsEnclosing = thing => !thing.isRule && !thing.isOnlyInSentences && !thing.isSetApartElsewhere && !thing.isNoEntryOfAList;

function listMarksOfTheItemsUnderAnItemWithNoName(things) {
  const entriesByEnclosingRefMap = Map.groupBy(things.filter(isAnEntryOfItsEnclosing), ({ enclosingRef }) => enclosingRef);
  return things.map(thing => {
    if (thing.lineOfTheItemWithNoName === undefined) return thing;
    const entries = entriesByEnclosingRefMap.get(thing.enclosingRef) ?? [];
    const standsBesideOtherEntries = entries.some(entry => entry.lineOfTheItemWithNoName !== thing.lineOfTheItemWithNoName);
    return standsBesideOtherEntries ? { ...thing, isNoEntryOfAList: true } : thing;
  });
}

const createPartWhereAMarkHolds = fields => {
  const part = createMissingFieldsLeftOut(fields);
  return Object.keys(part).length === 0 ? undefined : part;
};

function findMention(thing) {
  if (thing.isOnlyInSentences) return Mention.IN_PASSING;
  return thing.isSetApartElsewhere || thing.isNoEntryOfAList ? Mention.NOT_AS_A_PART : undefined;
}

const createMarksOfMeaning = thing => ({
  naming: createPartWhereAMarkHolds({
    namesTheSubject: isNamedByItsHeading(thing) ? true : undefined,
    isGivenByAStandard: thing.isNamedByAStandard ? true : undefined,
  }),
  mention: findMention(thing),
  body: createPartWhereAMarkHolds({
    availability: thing.isHeading || thing.isATypeOfCode ? BodyAvailability.MUST_BE_OPENED : undefined,
    hasTheListOfATemplate: isTheTitle(thing) || thing.isListedByItsForm ? true : undefined,
  }),
});

const leaveOutAnEmptyList = list => (list.length === 0 ? undefined : list);

function separateTheDeclaredTypes(limitsOfTheThing) {
  const declaredTypes = limitsOfTheThing.filter(limit => limit.isTheTypeOfAField).map(({ isTheTypeOfAField, ...statedText }) => statedText);
  const limits = limitsOfTheThing.filter(limit => !limit.isTheTypeOfAField);
  return { declaredTypes: leaveOutAnEmptyList(declaredTypes)?.map(createStatedTextWithItsCell), limits: leaveOutAnEmptyList(limits)?.map(createStatedTextWithItsCell) };
}

function createAbstraction(thing, idsByRefMap) {
  return createMissingFieldsLeftOut({
    id: idsByRefMap.get(thing.ref),
    name: thing.name,
    namePlace: thing.namePlace,
    enclosingAbstractionId: idsByRefMap.get(thing.enclosingRef),
    scale: thing.isHeading ? undefined : thing.scale,
    sourceWord: createStoredTextWhereStated(thing.sourceWord),
    visiblePart: createStoredTextWhereStated(thing.visiblePart),
    internals: createStoredTextWhereStated(thing.internals),
    furtherStatements: leaveOutAnEmptyList(thing.furtherStatements)?.map(createStatedTextWithItsCell),
    ...createMarksOfMeaning(thing),
    ...separateTheDeclaredTypes(thing.limits),
    places: thing.places,
  });
}

function createRuleOfTheThing({ decision, decisionStatements, decisionLabel }) {
  if (decision === undefined) return undefined;
  return createMissingFieldsLeftOut({ statements: decisionStatements.map(createStatedTextWithItsCell), label: decisionLabel });
}

function createChange(thing, idsByRefMap) {
  const statements = [thing.changeText, ...(thing.furtherChangeTexts ?? [])].filter(statedText => statedText !== undefined);
  if (thing.change === undefined && statements.length === 0) return [];
  return [createMissingFieldsLeftOut({ abstractionId: idsByRefMap.get(thing.ref), kind: thing.change, statements: leaveOutAnEmptyList(statements)?.map(createStatedTextWithItsCell) })];
}

export function createAbstractionsOfTheThings(things, headingAbstractions) {
  const thingsByRefMap = new Map(things.map(thing => [thing.ref, thing]));
  const treesByRefMap = new Map(things.map(thing => [thing.ref, findTreeOfTheThing(thing, thingsByRefMap)]));
  const listThingsOfTheTree = tree => things.filter(thing => treesByRefMap.get(thing.ref) === tree);
  const idsByRefMap = new Map([
    ...buildDesignIdsByRefMap(listThingsOfTheTree(TreeName.DESIGN)),
    ...buildDocumentIdsByRefMap(headingAbstractions, listThingsOfTheTree(TreeName.DOCUMENT)),
  ]);
  const thingsInTheOrderOfTheSource = listMarksOfTheItemsUnderAnItemWithNoName(listMarksOfTheEndpoints(things))
    .toSorted((first, second) => first.namePlace.fromLine - second.namePlace.fromLine);
  const records = thingsInTheOrderOfTheSource.map(thing => ({ abstraction: createAbstraction(thing, idsByRefMap), rule: createRuleOfTheThing(thing) }));
  const changes = thingsInTheOrderOfTheSource.flatMap(thing => createChange(thing, idsByRefMap));
  const headingsWithTheirText = thingsInTheOrderOfTheSource.filter(thing => thing.ownText !== undefined);
  const textsOnTheHeadings = headingsWithTheirText.map(thing => createTextOnTheHeading(idsByRefMap.get(thing.ref), thing.ownText.map(createStatedTextWithItsCell)));
  return { records, changes, textsOnTheHeadings, idsByRefMap };
}

export function createRelationsOfTheIds(relations, idsByRefMap, headingLookup) {
  return relations.map(({ relation, fromRef, toRef, text, around, place }) => ({
    kind: relation,
    fromId: idsByRefMap.get(fromRef),
    toId: idsByRefMap.get(toRef),
    statement: { text, place: headingLookup.createPlaceWithItsHeading(place) },
    ...(around === undefined ? {} : { surroundingBlocks: around }),
  }));
}

export const createPossiblePairsOfTheIds = (possiblePairs, idsByRefMap) => possiblePairs.map(({ refs, reason }) => ({ ids: refs.map(ref => idsByRefMap.get(ref)), reason }));
