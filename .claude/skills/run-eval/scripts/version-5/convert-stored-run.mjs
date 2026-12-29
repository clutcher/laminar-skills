import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { convertStoredEngineRun } from "./convert-stored-results.mjs";
import { AbstractionsFile } from "../../../../../plugins/laminar/skills/review/scripts/abstractions/file/AbstractionsFile.mjs";
import { writeEachRuleAsAPlainDecisionOrUnderATitle } from "../../../../../plugins/laminar/skills/review/scripts/abstractions/file/PlainDecisionOrTitle.mjs";
import { createStatedTextWithItsCell } from "../../../../../plugins/laminar/skills/review/scripts/abstractions/StatedTextCell.mjs";
import { isAPlaceInCode } from "../../../../../plugins/laminar/skills/review/scripts/abstractions/SourcePlace.mjs";
import { BodyAvailability, listDeclaredTypesAndLimits, Mention, readIdOfTheDecision, RelationKind, ReviewScope } from "../../../../../plugins/laminar/skills/review/scripts/abstractions/Abstraction.mjs";
import { ChangeKind } from "../../../../../plugins/laminar/skills/review/scripts/abstractions/AbstractionChange.mjs";
import { createPiecesOfTheInternals, findPiecesOfTheInternals } from "../../../../../plugins/laminar/skills/review/scripts/enrichments/declarations/PiecesOfTheInternals.mjs";
import { createPossiblyTheSame, listPairsThatArePossiblyTheSame, POSSIBLY_THE_SAME } from "../../../../../plugins/laminar/skills/review/scripts/enrichments/declarations/PossiblyTheSame.mjs";
import { stopOnEnrichmentsThatDoNotFitTheFile } from "../../../../../plugins/laminar/skills/review/scripts/enrichments/declarations/SourceEnrichments.mjs";
import { createTextOnTheHeading, findTextOnTheHeading } from "../../../../../plugins/laminar/skills/review/scripts/enrichments/declarations/TextOnTheHeading.mjs";
import { createTextsThatCheckARule, listTextsThatCheckARule, TEXTS_THAT_CHECK_A_RULE } from "../../../../../plugins/laminar/skills/review/scripts/enrichments/declarations/TextsThatCheckARule.mjs";
import { findDeciderOfTheDecision, findTheOnlyStatedOwner } from "../../../../../plugins/laminar/skills/review/scripts/ask/DeciderOfADecision.mjs";
import { ENRICHMENTS_FILE, EnrichmentsFile } from "../../../../../plugins/laminar/skills/review/scripts/enrichments/file/EnrichmentsFile.mjs";
import { FOLDER_LISTING_FILE } from "../../../../../plugins/laminar/skills/review/scripts/review/abstractions/FolderListing.mjs";

const USAGE = "usage: node convert-stored-run.mjs <run folder>...";

const ABSTRACTIONS_FILE = "abstractions.json";

const OLD_VERSION = 4;

const NEW_VERSION = 5;

const TYPE_OF_NO_SCALE = "generic-abstraction";

const SCALE_BY_TYPE_MAP = new Map(["variable", "method", "class", "module", "system"].map(scale => [`${scale}-scale`, scale]));

const TYPE_BY_SCALE_MAP = new Map([...SCALE_BY_TYPE_MAP].map(([type, scale]) => [scale, type]));

const DESIGN_ID_START = "design";

const DOCUMENT_ID_START = "document";

const EVIDENCE_OF_EVERY_RELATION = "stated";

const createFlatStatedText = ({ cell, ...statedText }) => ({ ...statedText, ...cell });

const KEYS_OF_A_FILE_OF_THE_OLD_VERSION = Object.freeze(["version", "sourceRoot", "sources", "abstractions", "relations", "checkingTexts", "possiblePairs", "returnMessages"]);

const STATED_TEXT_FIELDS_BESIDE_THE_DECISION = Object.freeze(["sourceWord", "visiblePart", "internals"]);

const LISTS_OF_STATED_TEXTS_OF_AN_ABSTRACTION = Object.freeze(["furtherStatements", "declaredTypes", "limits"]);

function createStoredAbstraction({ decision, decisionLabel, decider, ...abstraction }) {
  const storedAbstraction = { ...abstraction };
  for (const field of STATED_TEXT_FIELDS_BESIDE_THE_DECISION.filter(key => abstraction[key] !== undefined)) storedAbstraction[field] = createStatedTextWithItsCell(abstraction[field]);
  for (const field of LISTS_OF_STATED_TEXTS_OF_AN_ABSTRACTION.filter(key => abstraction[key] !== undefined)) storedAbstraction[field] = abstraction[field].map(createStatedTextWithItsCell);
  return storedAbstraction;
}

function createRuleOfTheAbstraction({ decision, decisionLabel, places }) {
  if (decision === undefined) return undefined;
  const furtherPlaces = places.filter(place => !isDeepStrictEqual(place, decision.place));
  const statements = [decision, ...furtherPlaces.map(place => ({ ...decision, place }))].map(createStatedTextWithItsCell);
  return { statements, ...createKeyWhereGiven("label", decisionLabel) };
}

const keepTheFirstStatementOfATitledDecision = decision => (decision.titleAbstractionId === undefined ? decision : { ...decision, statements: decision.statements.slice(0, 1) });

const createStoredChange = change => (change.statements === undefined ? change : { ...change, statements: change.statements.map(createStatedTextWithItsCell) });

const createStoredRelation = ({ text, place, around, ...relation }) => ({ ...relation, statement: { text, place }, ...createKeyWhereGiven("surroundingBlocks", around) });

function stopOnAnOrderThatTheFileDoesNotGive(abstraction, indexedFile) {
  const idsInTheOrderOfTheFile = indexedFile.listInnerAbstractionsAndDecisions(abstraction.id).map(({ id }) => id);
  if (JSON.stringify(idsInTheOrderOfTheFile) === JSON.stringify(abstraction.innerAbstractionIds)) return;
  throw new Error(`the abstraction "${abstraction.id}" lists its inner abstractions in an order that the list of the file does not give, which version 5 cannot keep`);
}

const createPartWhereAMarkHolds = fields => {
  const heldFields = Object.entries(fields).filter(([, value]) => value !== undefined);
  return heldFields.length === 0 ? undefined : Object.fromEntries(heldFields);
};

const createKeyWhereGiven = (key, value) => (value === undefined ? {} : { [key]: value });

function readMark(abstraction, mark) {
  const value = abstraction[mark];
  if (value === undefined || value === true) return value;
  throw new Error(`the abstraction "${abstraction.id}" holds ${JSON.stringify(value)} in the key "${mark}", which version 5 cannot keep`);
}

function findMention(abstraction) {
  const isMentionedInPassing = readMark(abstraction, "mentionedInPassing");
  const isNotListedAsAPart = readMark(abstraction, "notListedAsAPart");
  if (isMentionedInPassing && isNotListedAsAPart) throw new Error(`the abstraction "${abstraction.id}" holds 2 marks of its mention, of which version 5 keeps 1`);
  if (isMentionedInPassing) return Mention.IN_PASSING;
  return isNotListedAsAPart ? Mention.NOT_AS_A_PART : undefined;
}

function convertMarks(abstraction) {
  const { mustBeOpened, namesTheSubject, mentionedInPassing, notListedAsAPart, listedByATemplate, namedByAStandard, givenAsContext, ...rest } = abstraction;
  const naming = createPartWhereAMarkHolds({
    namesTheSubject: readMark(abstraction, "namesTheSubject"),
    isGivenByAStandard: readMark(abstraction, "namedByAStandard"),
  });
  const body = createPartWhereAMarkHolds({
    availability: readMark(abstraction, "mustBeOpened") ? BodyAvailability.MUST_BE_OPENED : undefined,
    hasTheListOfATemplate: readMark(abstraction, "listedByATemplate"),
  });
  return {
    ...rest,
    ...createKeyWhereGiven("naming", naming),
    ...createKeyWhereGiven("mention", findMention(abstraction)),
    ...createKeyWhereGiven("body", body),
    ...createKeyWhereGiven("reviewScope", readMark(abstraction, "givenAsContext") ? ReviewScope.CONTEXT_ONLY : undefined),
  };
}

function createChange({ id, change, changeText, furtherChangeTexts, partial }) {
  if (furtherChangeTexts !== undefined && (changeText === undefined || furtherChangeTexts.length === 0)) {
    throw new Error(`the abstraction "${id}" holds "furtherChangeTexts" with no first line to stand after, which version 5 cannot keep`);
  }
  if (partial === true && change !== ChangeKind.MODIFIED) throw new Error(`the abstraction "${id}" is partial and not modified, which version 5 cannot keep`);
  if (change === undefined && changeText === undefined) return [];

  const statements = changeText === undefined ? undefined : [changeText, ...(furtherChangeTexts ?? [])];
  return [{ abstractionId: id, ...createKeyWhereGiven("kind", change), ...createKeyWhereGiven("statements", statements), ...createRestoredMark("isStatedOnlyInPart", partial) }];
}

function restoreChange({ kind, statements = [], isStatedOnlyInPart = false } = {}) {
  const [changeText, ...furtherChangeTexts] = statements.map(createFlatStatedText);
  return {
    ...createKeyWhereGiven("change", kind),
    ...createKeyWhereGiven("changeText", changeText),
    ...createKeyWhereGiven("furtherChangeTexts", furtherChangeTexts.length === 0 ? undefined : furtherChangeTexts),
    partial: isStatedOnlyInPart,
  };
}

const leaveOutAnEmptyList = list => (list.length === 0 ? undefined : list);

function separateTheDeclaredTypes({ id, limits }) {
  const isADeclaredType = limit => limit.isTheTypeOfAField === true;
  const separatedLimits = { declaredTypes: limits.filter(isADeclaredType), limits: limits.filter(limit => !isADeclaredType(limit)) };
  const isTheOrderKept = listDeclaredTypesAndLimits(separatedLimits).every((limit, index) => limit === limits[index]);
  if (!isTheOrderKept || limits.some(limit => limit.isTheTypeOfAField === false)) {
    throw new Error(`the abstraction "${id}" holds limits whose "isTheTypeOfAField" version 5 cannot keep`);
  }
  const declaredTypes = separatedLimits.declaredTypes.map(({ isTheTypeOfAField, ...statedText }) => statedText);
  return {
    ...createKeyWhereGiven("declaredTypes", leaveOutAnEmptyList(declaredTypes)),
    ...createKeyWhereGiven("limits", leaveOutAnEmptyList(separatedLimits.limits)),
  };
}

const restoreLimits = ({ declaredTypes = [], limits = [] }) =>
  listDeclaredTypesAndLimits({ declaredTypes: declaredTypes.map(statedText => ({ ...statedText, isTheTypeOfAField: true })), limits });

function convertAbstraction({ tree, type, innerAbstractionIds, change, changeText, furtherChangeTexts, partial, limits, ownText, innerParts, ...abstraction }) {
  const convertedAbstraction = { ...convertMarks(abstraction), ...separateTheDeclaredTypes({ id: abstraction.id, limits }) };
  if (type === TYPE_OF_NO_SCALE) return convertedAbstraction;

  const scale = SCALE_BY_TYPE_MAP.get(type);
  if (scale === undefined) throw new Error(`the abstraction "${abstraction.id}" has the unknown type ${JSON.stringify(type)}, which has no scale`);
  return { ...convertedAbstraction, scale };
}

const createRestoredMark = (mark, holds) => (holds ? { [mark]: true } : {});

function restoreMarks({ naming, mention, body, reviewScope, ...rest }) {
  return {
    ...rest,
    ...createRestoredMark("namesTheSubject", naming?.namesTheSubject),
    ...createRestoredMark("namedByAStandard", naming?.isGivenByAStandard),
    ...createRestoredMark("mustBeOpened", body?.availability === BodyAvailability.MUST_BE_OPENED),
    ...createRestoredMark("listedByATemplate", body?.hasTheListOfATemplate),
    ...createRestoredMark("mentionedInPassing", mention === Mention.IN_PASSING),
    ...createRestoredMark("notListedAsAPart", mention === Mention.NOT_AS_A_PART),
    ...createRestoredMark("givenAsContext", reviewScope === ReviewScope.CONTEXT_ONLY),
  };
}

function convertRelation({ relation, evidence, ...rest }) {
  if (evidence !== EVIDENCE_OF_EVERY_RELATION) throw new Error(`a relation from "${rest.fromId}" has the unknown evidence ${JSON.stringify(evidence)}, which version 5 cannot keep`);
  return { kind: relation, ...rest };
}

const isACodeRun = ({ sources }) => sources.some(source => source.path === FOLDER_LISTING_FILE);

function stopOnAListThatAnEnrichmentCannotKeep(restoredList, storedList, where) {
  if (!isDeepStrictEqual(restoredList, storedList)) throw new Error(`${where} holds a value that no enrichment keeps`);
}

function addTheEnrichmentsOfTheRun(enrichments, abstractionsFile) {
  const { checkingTexts, possiblePairs } = abstractionsFile;
  const wasLookedFor = list => list.length > 0 || !isACodeRun(abstractionsFile);
  if (wasLookedFor(checkingTexts)) enrichments.addEnrichment(createTextsThatCheckARule(checkingTexts.map(createStatedTextWithItsCell)));
  if (wasLookedFor(possiblePairs)) enrichments.addEnrichment(createPossiblyTheSame(possiblePairs));
  stopOnAListThatAnEnrichmentCannotKeep(listTextsThatCheckARule(enrichments).map(createFlatStatedText), checkingTexts, 'the list "checkingTexts"');
  stopOnAListThatAnEnrichmentCannotKeep(listPairsThatArePossiblyTheSame(enrichments), possiblePairs, 'the list "possiblePairs"');
}

function addTheEnrichmentsOfTheAbstractions(enrichments, abstractions, { key, createEnrichment, findRecords }) {
  for (const { id, [key]: records } of abstractions.filter(abstraction => abstraction[key] !== undefined)) {
    enrichments.addEnrichment(createEnrichment(id, records));
    stopOnAListThatAnEnrichmentCannotKeep(findRecords(enrichments, id), records, `the abstraction "${id}" in "${key}"`);
  }
}

const KEYS_OF_AN_ABSTRACTION_THAT_ARE_ENRICHMENTS = Object.freeze([
  {
    key: "ownText",
    createEnrichment: (id, statedTexts) => createTextOnTheHeading(id, statedTexts.map(createStatedTextWithItsCell)),
    findRecords: (enrichments, id) => findTextOnTheHeading(enrichments, id)?.map(createFlatStatedText),
  },
  { key: "innerParts", createEnrichment: createPiecesOfTheInternals, findRecords: findPiecesOfTheInternals },
]);

const KEYS_OF_A_RUN_THAT_ARE_ENRICHMENTS = Object.freeze(["checkingTexts", "possiblePairs"]);

export function convertToEnrichments(abstractionsFile) {
  const enrichments = new EnrichmentsFile();
  addTheEnrichmentsOfTheRun(enrichments, abstractionsFile);
  KEYS_OF_AN_ABSTRACTION_THAT_ARE_ENRICHMENTS.forEach(enrichment => addTheEnrichmentsOfTheAbstractions(enrichments, abstractionsFile.abstractions, enrichment));
  return enrichments;
}

const listKeysThatAreEnrichmentsNow = ({ abstractions, ...file }) => [
  ...KEYS_OF_A_RUN_THAT_ARE_ENRICHMENTS.filter(key => file[key] !== undefined),
  ...KEYS_OF_AN_ABSTRACTION_THAT_ARE_ENRICHMENTS.map(({ key }) => key).filter(key => abstractions.some(abstraction => abstraction[key] !== undefined)),
];

function stopOnAFileInTheFormBeforeTheDecisions(storedFile) {
  if (storedFile.version !== NEW_VERSION || storedFile.decisions !== undefined) return;
  throw new Error(`the stored file is of version ${NEW_VERSION} in the form before the decisions, with no list "decisions", which the converter does not read; give it the stored run of version ${OLD_VERSION}`);
}

function stopOnAFileInTheFormBeforeTheEnrichments(storedFile) {
  if (storedFile.version !== NEW_VERSION) return;
  const keys = listKeysThatAreEnrichmentsNow(storedFile);
  if (keys.length === 0) return;
  throw new Error(`the stored file is of version ${NEW_VERSION} in the form before the enrichments, with ${keys.map(key => `"${key}"`).join(", ")}, which the converter does not read; give it the stored run of version ${OLD_VERSION}`);
}

export function convertStoredFile(storedFile) {
  stopOnAFileInTheFormBeforeTheEnrichments(storedFile);
  stopOnAFileInTheFormBeforeTheDecisions(storedFile);
  if (storedFile.version !== OLD_VERSION) return { abstractionsFile: storedFile };
  return { abstractionsFile: convertToVersion5(storedFile), enrichments: convertToEnrichments(storedFile) };
}

function stopOnAKeyOfTheFileThatVersion5CannotKeep(abstractionsFile) {
  const unknownKey = Object.keys(abstractionsFile).find(key => !KEYS_OF_A_FILE_OF_THE_OLD_VERSION.includes(key));
  if (unknownKey !== undefined) throw new Error(`the abstractions file holds the key "${unknownKey}", which version ${NEW_VERSION} cannot keep`);
}

export function convertToVersion5(abstractionsFile) {
  if (abstractionsFile.version !== OLD_VERSION) return abstractionsFile;
  stopOnAKeyOfTheFileThatVersion5CannotKeep(abstractionsFile);
  const { sourceRoot, sources } = abstractionsFile;
  const convertedAbstractions = abstractionsFile.abstractions.map(convertAbstraction);
  const records = convertedAbstractions.map(converted => ({ abstraction: createStoredAbstraction(converted), rule: createRuleOfTheAbstraction(converted) }));
  const changes = abstractionsFile.abstractions.flatMap(createChange).map(createStoredChange);
  const { abstractions, decisions } = writeEachRuleAsAPlainDecisionOrUnderATitle(records, changes);
  const convertedFile = {
    version: NEW_VERSION,
    sourceRoot,
    sources,
    abstractions,
    decisions: decisions.map(keepTheFirstStatementOfATitledDecision),
    changes,
    relations: convertRelations(abstractionsFile).map(createStoredRelation),
  };
  const storedOrder = new AbstractionsFile(abstractionsFile);
  abstractionsFile.abstractions.forEach(abstraction => stopOnAnOrderThatTheFileDoesNotGive(abstraction, storedOrder));
  const indexedFile = new AbstractionsFile(convertedFile);
  convertedAbstractions.forEach(converted => stopOnAnAbstractionThatTheDecisionsCannotKeep(converted, convertedFile, indexedFile));
  return convertedFile;
}

function createDeciderThatTheFileGives(thing, abstractionsFile, indexedFile) {
  const isWorkedOutFromTheCode = thing.decision !== undefined && isAPlaceInCode(thing.decision.place) && findTheOnlyStatedOwner(thing, abstractionsFile, indexedFile) === undefined;
  if (!isWorkedOutFromTheCode) return undefined;

  const decider = findDeciderOfTheDecision(thing, abstractionsFile, indexedFile);
  return decider === undefined ? undefined : { text: decider.name, place: decider.place };
}

function stopOnAnAbstractionThatTheDecisionsCannotKeep(converted, convertedFile, indexedFile) {
  const thing = indexedFile.findAbstractionOrDecision(converted.id);
  const { id, decision, decisionLabel, decider } = converted;
  const expected = { ...createStoredAbstraction(converted), ...(decision === undefined ? {} : { decision: createStatedTextWithItsCell(decision) }), ...createKeyWhereGiven("decisionLabel", decisionLabel) };
  if (!isDeepStrictEqual(thing, expected)) throw new Error(`the abstraction "${id}" holds a rule that the list "decisions" of version ${NEW_VERSION} cannot keep`);
  if (!isDeepStrictEqual(createDeciderThatTheFileGives(thing, convertedFile, indexedFile), decider)) {
    throw new Error(`the abstraction "${id}" holds a "decider" that version ${NEW_VERSION} cannot keep`);
  }
}

const readTreeFromTheId = id => (id.startsWith(`${DOCUMENT_ID_START}:`) ? DOCUMENT_ID_START : DESIGN_ID_START);

function restoreTheKeysOfTheEnrichments(abstractionId, enrichments) {
  return Object.assign({}, ...KEYS_OF_AN_ABSTRACTION_THAT_ARE_ENRICHMENTS.map(({ key, findRecords }) => createKeyWhereGiven(key, findRecords(enrichments, abstractionId))));
}

function restoreStatedTexts({ sourceWord, visiblePart, internals, furtherStatements, decision }) {
  const texts = Object.entries({ sourceWord, visiblePart, internals, decision }).filter(([, statedText]) => statedText !== undefined);
  return {
    ...Object.fromEntries(texts.map(([field, statedText]) => [field, createFlatStatedText(statedText)])),
    ...createKeyWhereGiven("furtherStatements", furtherStatements?.map(createFlatStatedText)),
  };
}

function restoreAbstraction({ scale, ...abstraction }, abstractionsFile, indexedFile, enrichments) {
  const type = TYPE_BY_SCALE_MAP.get(scale) ?? TYPE_OF_NO_SCALE;
  const innerAbstractionIds = indexedFile.listInnerAbstractionsAndDecisions(abstraction.id).map(({ id }) => id);
  const { declaredTypes, limits, ...rest } = abstraction;
  const decider = createDeciderThatTheFileGives(abstraction, abstractionsFile, indexedFile);
  return {
    ...restoreMarks(rest),
    ...restoreStatedTexts(rest),
    ...createKeyWhereGiven("decider", decider),
    ...restoreTheKeysOfTheEnrichments(abstraction.id, enrichments),
    limits: restoreLimits({ declaredTypes: declaredTypes?.map(createFlatStatedText), limits: limits?.map(createFlatStatedText) }),
    ...restoreChange(indexedFile.findChange(abstraction.id)),
    innerAbstractionIds,
    tree: readTreeFromTheId(abstraction.id),
    type,
  };
}

function restoreMessage({ statement, surroundingBlocks, ...message }) {
  const { text, place, ...marks } = statement;
  if (Object.keys(marks).length > 0) throw createStopOnTheWayBack(message.fromId, `statement.${Object.keys(marks)[0]}`);
  return { ...message, place, text, ...createKeyWhereGiven("around", surroundingBlocks) };
}

function restoreRelation({ kind, ...rest }) {
  return { relation: kind, ...restoreMessage(rest), evidence: EVIDENCE_OF_EVERY_RELATION };
}

const isASentAnswer = relation => relation.kind === RelationKind.RETURNS;

const convertReturnMessage = returnMessage => ({ kind: RelationKind.RETURNS, ...returnMessage });

function convertRelations({ relations, returnMessages }) {
  if (returnMessages !== undefined && returnMessages.length === 0) throw new Error('the empty list "returnMessages" cannot be kept by version 5');
  return [...relations.map(convertRelation), ...(returnMessages ?? []).map(convertReturnMessage)];
}

function restoreRelations(relations) {
  const returnMessages = relations.filter(isASentAnswer).map(({ kind, ...returnMessage }) => restoreMessage(returnMessage));
  return {
    relations: relations.filter(relation => !isASentAnswer(relation)).map(restoreRelation),
    ...createKeyWhereGiven("returnMessages", leaveOutAnEmptyList(returnMessages)),
  };
}

const FIELDS_OF_AN_ABSTRACTION_WITH_NO_PLACE_IN_VERSION_4 = Object.freeze(["shownName", "applicationRole", "isAFileOfFunctions", "lacksATestRunner"]);

const VALUES_THAT_VERSION_4_KEEPS_BY_FIELD_MAP = new Map([
  ["mention", Object.values(Mention)],
  ["reviewScope", [ReviewScope.CONTEXT_ONLY]],
  ["naming.namesTheSubject", [true]],
  ["naming.isGivenByAStandard", [true]],
  ["naming.leftOutOuterTypeName", []],
  ["body.availability", [BodyAvailability.MUST_BE_OPENED]],
  ["body.hasTheListOfATemplate", [true]],
  ["body.stepCount", []],
  ["body.phaseMarkCount", []],
]);

const KEYS_OF_A_CHANGE_THAT_VERSION_4_KEEPS = Object.freeze(["abstractionId", "kind", "statements", "isStatedOnlyInPart"]);

const KINDS_OF_A_CHANGE_IN_VERSION_4 = Object.freeze([ChangeKind.CREATED, ChangeKind.MODIFIED, ChangeKind.UNCHANGED, ChangeKind.REMOVED]);

const createStopOnTheWayBack = (abstractionId, field) => new Error(`the abstraction "${abstractionId}" holds a value in "${field}" that version 4 cannot keep`);

function stopOnAnAbstractionThatVersion4CannotKeep(abstraction) {
  const unkeptField = FIELDS_OF_AN_ABSTRACTION_WITH_NO_PLACE_IN_VERSION_4.find(field => abstraction[field] !== undefined);
  if (unkeptField !== undefined) throw createStopOnTheWayBack(abstraction.id, unkeptField);
  for (const [field, keptValues] of VALUES_THAT_VERSION_4_KEEPS_BY_FIELD_MAP) {
    const value = field.split(".").reduce((part, key) => part?.[key], abstraction);
    if (value !== undefined && !keptValues.includes(value)) throw createStopOnTheWayBack(abstraction.id, field);
  }
}

function stopOnAChangeThatVersion4CannotKeep(change) {
  const unkeptKey = Object.keys(change).find(key => !KEYS_OF_A_CHANGE_THAT_VERSION_4_KEEPS.includes(key));
  if (unkeptKey !== undefined) throw createStopOnTheWayBack(change.abstractionId, unkeptKey);
  if (change.kind !== undefined && !KINDS_OF_A_CHANGE_IN_VERSION_4.includes(change.kind)) throw createStopOnTheWayBack(change.abstractionId, "kind");
  if (change.isStatedOnlyInPart === false) throw createStopOnTheWayBack(change.abstractionId, "isStatedOnlyInPart");
}

function stopOnADecisionThatVersion4CannotKeep({ id, titleAbstractionId, statements: [firstStatement, ...furtherStatements] }) {
  const holdsItsOwnWords = statement => !isDeepStrictEqual({ ...statement, place: firstStatement.place }, firstStatement);
  if (furtherStatements.some(holdsItsOwnWords) || (titleAbstractionId !== undefined && furtherStatements.length > 0)) {
    throw createStopOnTheWayBack(readIdOfTheDecision({ id, titleAbstractionId }), "statements");
  }
}

function stopOnEnrichmentsThatVersion4CannotKeep(enrichments, abstractionsFile) {
  stopOnEnrichmentsThatDoNotFitTheFile(enrichments, abstractionsFile);
  const isACodeRunFile = isACodeRun(abstractionsFile);
  for (const declaration of [TEXTS_THAT_CHECK_A_RULE, POSSIBLY_THE_SAME]) {
    const enrichment = enrichments.findEnrichmentOfTheRun(declaration);
    if (enrichment === undefined && !isACodeRunFile) throw new Error(`the enrichment "${declaration.name}" was not looked for on a document run, which version ${OLD_VERSION} cannot keep`);
    if (enrichment?.items.isEmpty() && isACodeRunFile) throw new Error(`the enrichment "${declaration.name}" says that a code run looked and found nothing, which version ${OLD_VERSION} cannot keep`);
  }
}

export function convertToVersion4(abstractionsFile, enrichments) {
  stopOnEnrichmentsThatVersion4CannotKeep(enrichments, abstractionsFile);
  const indexedFile = new AbstractionsFile(abstractionsFile);
  indexedFile.listAbstractionsAndDecisions().forEach(stopOnAnAbstractionThatVersion4CannotKeep);
  abstractionsFile.decisions.forEach(stopOnADecisionThatVersion4CannotKeep);
  abstractionsFile.changes.forEach(stopOnAChangeThatVersion4CannotKeep);
  const { changes, decisions, ...restoredFile } = abstractionsFile;
  return {
    ...restoredFile,
    version: OLD_VERSION,
    abstractions: indexedFile.listAbstractionsAndDecisions().map(abstraction => restoreAbstraction(abstraction, abstractionsFile, indexedFile, enrichments)),
    checkingTexts: listTextsThatCheckARule(enrichments).map(createFlatStatedText),
    possiblePairs: listPairsThatArePossiblyTheSame(enrichments),
    ...restoreRelations(abstractionsFile.relations),
  };
}

const writeStoredFile = (file, content) => fs.writeFileSync(file, `${JSON.stringify(content, null, 1)}\n`);

export function convertStoredRun(runFolder) {
  const file = path.join(runFolder, ABSTRACTIONS_FILE);
  const { abstractionsFile, enrichments } = convertStoredFile(JSON.parse(fs.readFileSync(file, "utf8")));
  if (enrichments === undefined) return;
  writeStoredFile(file, abstractionsFile);
  writeStoredFile(path.join(runFolder, ENRICHMENTS_FILE), enrichments.convertToJson());
}

// A copy of the run folder is converted and then written back, so a stop on any of its files leaves the folder as it was.
export async function convertStoredRunFolder(runFolder) {
  const copy = fs.mkdtempSync(path.join(os.tmpdir(), "convert-stored-run-"));
  try {
    fs.cpSync(runFolder, copy, { recursive: true });
    convertStoredRun(copy);
    await convertStoredEngineRun(copy);
    fs.cpSync(copy, runFolder, { recursive: true });
  } finally {
    fs.rmSync(copy, { recursive: true, force: true });
  }
}

if (process.argv[1] === import.meta.filename) {
  const runFolders = process.argv.slice(2);
  if (runFolders.length === 0) {
    console.error(USAGE);
    process.exit(2);
  }
  for (const runFolder of runFolders) await convertStoredRunFolder(runFolder);
}
