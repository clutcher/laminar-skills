import { ABSTRACTIONS_FILE_VERSION, RelationKind } from "../../abstractions/Abstraction.mjs";
import { createAbstractionsFileFromJson } from "../../enrichments/file/AbstractionsFileReading.mjs";
import { PartialMarks } from "../../abstractions/PartialMarks.mjs";
import { createPossiblyTheSame } from "../../enrichments/declarations/PossiblyTheSame.mjs";
import { createTextsThatCheckARule, listTextsThatCheckARule } from "../../enrichments/declarations/TextsThatCheckARule.mjs";
import { EnrichmentsFile } from "../../enrichments/file/EnrichmentsFile.mjs";
import { createAbstractionsOfTheThings, createPossiblePairsOfTheIds, createRelationsOfTheIds } from "./AbstractionsOfTheThings.mjs";
import { CoverageReport } from "../extract/CoverageReport.mjs";
import { formatFound } from "./found/FoundText.mjs";
import { AbstractionsFile } from "../../abstractions/file/AbstractionsFile.mjs";
import { writeEachRuleAsAPlainDecisionOrUnderATitle } from "../../abstractions/file/PlainDecisionOrTitle.mjs";
import { createKeyOfTheTextInItsPlace } from "../../abstractions/SourcePlace.mjs";
import { createStatedTextWithItsCell } from "../../abstractions/StatedTextCell.mjs";
import { HeadingLookup } from "./HeadingLookup.mjs";
import { CellsThatSayNothing } from "./join/CellsThatSayNothing.mjs";
import { setEnclosingAbstractions } from "./join/EnclosingAbstractions.mjs";
import { removeTheKindsBesideMarkedNames } from "./join/NamesOfAKind.mjs";
import { OwnTexts } from "./join/OwnTexts.mjs";
import { listPossiblePairs } from "./join/PossiblePairs.mjs";
import { joinRelations, joinReturnMessages } from "./join/RelationJoin.mjs";
import { SetApartNames } from "./join/SetApartNames.mjs";
import { joinStatedTexts, joinThings, separateNamedOnlyThings } from "./join/ThingJoin.mjs";
import { QuotedTextCheck } from "../extract/QuotedTextCheck.mjs";
import { readStatedParts } from "../extract/StatedParts.mjs";

function listFailedSpansWithTheirPlaces(failedSpans, abstractionsFile) {
  const indexedFile = new AbstractionsFile(abstractionsFile);
  return failedSpans.map(failed => ({ ...failed, places: indexedFile.findAbstractionOrDecision(failed.abstractionId)?.places ?? [] }));
}

function listFailedSpansWithoutRepeats(failedSpans) {
  const failedSpansByKeyMap = new Map(failedSpans.map(failed => [`${failed.abstractionId}|${failed.field}|${failed.text ?? ""}|${failed.reason}`, failed]));
  return [...failedSpansByKeyMap.values()];
}

function listNotReadEntries(readings, dropped) {
  const unreadLines = readings.flatMap(({ unread, form }) => unread.map(entry => ({ ...entry, form })));
  const droppedAnswers = dropped.map(({ ask, fromLine, toLine, text, reason }) => ({ fromLine, toLine, form: ask, reason: `${text}: ${reason}` }));
  return [...unreadLines, ...droppedAnswers].sort((first, second) => (first.fromLine ?? 0) - (second.fromLine ?? 0));
}

const STATEMENT_FIELDS = Object.freeze(["sourceWord", "visiblePart", "internals", "decision"]);

const QUOTED_NAME_CHECK = "quoted-name check";

const createKeyOfTheRelation = ({ kind, fromId, toId, statement }) => [kind, fromId, toId, createKeyOfTheTextInItsPlace(statement)].join("|");

const createThingWithItsKeptStatements = (thing, keptAbstraction, keptChange) => ({
  ...thing,
  ...Object.fromEntries(STATEMENT_FIELDS.map(field => [field, keptAbstraction[field]])),
  change: keptChange?.kind,
  changeText: keptChange?.statements?.[0],
  limits: listTheKeptLimits(thing, keptAbstraction),
  furtherStatements: keptAbstraction.furtherStatements ?? [],
});

function listTheKeptLimits(thing, { declaredTypes = [], limits = [] }) {
  const keptTypes = new Set(declaredTypes.map(createKeyOfTheTextInItsPlace));
  const keptLimits = new Set(limits.map(createKeyOfTheTextInItsPlace));
  return thing.limits.filter(limit => (limit.isTheTypeOfAField ? keptTypes : keptLimits).has(createKeyOfTheTextInItsPlace(limit)));
}

function createFoundOfTheKept(joined, idsByRefMap, keptFile, keptEnrichments) {
  const indexedFile = new AbstractionsFile(keptFile);
  const createKeptThing = thing => {
    const abstractionId = idsByRefMap.get(thing.ref);
    return createThingWithItsKeptStatements(thing, indexedFile.findAbstractionOrDecision(abstractionId), indexedFile.findChange(abstractionId));
  };
  const keptRelationKeys = new Set(keptFile.relations.map(createKeyOfTheRelation));
  const isKept = ref => indexedFile.findAbstractionOrDecision(idsByRefMap.get(ref)) !== undefined;
  const isAKeptRelation = ({ relation, fromRef, toRef, text, place }) => keptRelationKeys.has(createKeyOfTheRelation({ kind: relation, fromId: idsByRefMap.get(fromRef), toId: idsByRefMap.get(toRef), statement: { text, place } }));
  return {
    ...joined,
    things: joined.things
      .filter(thing => isKept(thing.ref))
      .map(thing => ({ ...createKeptThing(thing), droppedEnclosingRefs: thing.droppedEnclosingRefs.filter(isKept) })),
    relations: joined.relations.filter(isAKeptRelation),
    returnMessages: joined.returnMessages.filter(({ fromRef, toRef }) => isKept(fromRef) && isKept(toRef)),
    checkingTexts: listTextsThatCheckARule(keptEnrichments),
    possiblePairs: joined.possiblePairs.filter(pair => pair.refs.every(isKept)),
    unclearMentions: joined.unclearMentions.map(mention => ({ ...mention, candidateRefs: mention.candidateRefs.filter(isKept) })).filter(mention => mention.candidateRefs.length > 0),
  };
}

function listNotReadEntriesOfTheCheck(failedSpans, unresolvedRelations) {
  const droppedSpans = failedSpans.map(({ abstractionId, field, reason, places = [] }) => ({
    fromLine: places[0]?.fromLine,
    toLine: places[0]?.toLine,
    form: QUOTED_NAME_CHECK,
    reason: `${abstractionId}, ${field}: ${reason}`,
  }));
  const droppedRelations = unresolvedRelations.map(({ name, text, reason }) => ({ form: "relation", reason: `${name}: ${reason}, so the relation "${text}" is left out` }));
  return [...droppedSpans, ...droppedRelations];
}

function joinTheReadings(readings, { headingAbstractions, textGroups }, sentencesOfTheSections, setApartNames) {
  const { things: joinedThings, unclearMentions, checkingTexts } = joinThings(readings, headingAbstractions);
  const { relations, unresolvedRelations } = joinRelations(readings, joinedThings, headingAbstractions);
  const returnMessages = joinReturnMessages(readings, joinedThings);
  const enclosedThings = setEnclosingAbstractions(joinedThings, headingAbstractions, relations);
  const { things, namedOnly } = separateNamedOnlyThings(enclosedThings, [...relations, ...returnMessages]);
  const possiblePairs = listPossiblePairs(things, relations);
  const ownTexts = new OwnTexts(things, headingAbstractions, sentencesOfTheSections);
  const cellsThatSayNothing = new CellsThatSayNothing(textGroups, things);
  const thingsWithTheirMarks = things.map(thing => cellsThatSayNothing.createThingWithItsMarks(setApartNames.createThingWithItsForm(ownTexts.createThingWithItsOwnText(thing))));
  return { things: thingsWithTheirMarks, relations, returnMessages, checkingTexts: joinStatedTexts(checkingTexts), possiblePairs, unclearMentions, namedOnly, unresolvedRelations };
}

function createEnrichmentsOfTheDocument(joined, idsByRefMap, textsOnTheHeadings) {
  const enrichments = new EnrichmentsFile();
  const possiblePairs = createPossiblePairsOfTheIds(joined.possiblePairs, idsByRefMap);
  for (const enrichment of [createTextsThatCheckARule(joined.checkingTexts.map(createStatedTextWithItsCell)), createPossiblyTheSame(possiblePairs), ...textsOnTheHeadings]) {
    enrichments.addEnrichment(enrichment);
  }
  return enrichments;
}

export function createDocumentAbstractions(outlineJson, { readings, dropped, questionsOfTheDocument = [], sentencesOfTheSections = [] }, sourceLines) {
  const { headingAbstractions, statedParts } = outlineJson;
  const { visibleLines } = readStatedParts(outlineJson.source, sourceLines);
  const joined = joinTheReadings(removeTheKindsBesideMarkedNames(readings, visibleLines), outlineJson, sentencesOfTheSections, new SetApartNames(statedParts, visibleLines, headingAbstractions));
  const { records, changes, textsOnTheHeadings, idsByRefMap } = createAbstractionsOfTheThings(joined.things, headingAbstractions);
  const headingLookup = new HeadingLookup(headingAbstractions);
  const sentAnswers = joined.returnMessages.map(returnMessage => ({ ...returnMessage, relation: RelationKind.RETURNS }));
  const { abstractions, decisions } = writeEachRuleAsAPlainDecisionOrUnderATitle(records, changes);
  const abstractionsFile = createAbstractionsFileFromJson({
    version: ABSTRACTIONS_FILE_VERSION,
    sourceRoot: outlineJson.sourceRoot,
    sources: [{ path: outlineJson.source, lineCount: outlineJson.lineCount }],
    abstractions,
    decisions,
    changes,
    relations: createRelationsOfTheIds([...joined.relations, ...sentAnswers], idsByRefMap, headingLookup),
  });
  const enrichments = createEnrichmentsOfTheDocument(joined, idsByRefMap, textsOnTheHeadings);
  const abstractionsCheck = new QuotedTextCheck(abstractionsFile, new Map([[outlineJson.source, visibleLines]]), enrichments);
  const failedSpans = listFailedSpansWithoutRepeats(listFailedSpansWithTheirPlaces(abstractionsCheck.listLeftOutSpans(), abstractionsFile));
  const keptFile = new PartialMarks(abstractionsCheck.createAbstractionsFileWithoutTheFailedSpans()).createAbstractionsFileWithThePartialMarks();
  const keptEnrichments = abstractionsCheck.createEnrichmentsWithoutTheFailedSpans();
  const notRead = listNotReadEntries(readings, dropped);
  const coverage = new CoverageReport(outlineJson.statedParts, new AbstractionsFile(keptFile).listAbstractionsAndDecisionsOfTheIds(records.map(({ abstraction }) => abstraction.id)), failedSpans, joined.unresolvedRelations, outlineJson.linesLeftOutByTheScript, notRead);
  const found = formatFound({
    ...createFoundOfTheKept(joined, idsByRefMap, keptFile, keptEnrichments),
    questionsOfTheDocument,
    notRead: [...notRead, ...listNotReadEntriesOfTheCheck(failedSpans, joined.unresolvedRelations)],
  });
  return { abstractionsFile: keptFile, enrichments: keptEnrichments, coverage, found, failedSpans, unresolvedRelations: joined.unresolvedRelations };
}
