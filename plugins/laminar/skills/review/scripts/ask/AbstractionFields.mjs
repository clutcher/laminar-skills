import { isAStatementAboutTheName, isMentionedInPassing, isNamedInCode, isNotListedAsAPart, listDeclaredTypesAndLimits, mustBeOpened, namesTheSubject, RELATIONS_OF_WORK, RelationKind, Scale } from "../abstractions/Abstraction.mjs";
import { isARemoval } from "../abstractions/AbstractionChange.mjs";
import {
  collapseWhitespace,
  createColumnLabel,
  createKeyOfTheStatedText,
  findSubjectOfThePlace,
  standsInTheOwnText,
  hasContent,
  isNamedByItsDecision,
  listLinesOfTheStatedText,
  numberTheLines,
  readColumnName,
  readName,
  readText,
  readTextWithItsHeaders,
} from "../abstractions/StatedLines.mjs";
import { listStatedTextsOfTheName } from "../enrichments/StatedTextReading.mjs";
import { haveACommonLine, normalizeStatedText } from "../abstractions/StatedTextMatch.mjs";
import { readHeading } from "../abstractions/SourcePlace.mjs";
import { createComparedName } from "./DeciderFields.mjs";
import { findDeciderOfTheDecision, listInnermostOwners, listStatedOwnerships } from "./DeciderOfADecision.mjs";
import { joinWords } from "./NameWords.mjs";
import { findSentenceAfterTheDecision } from "./SentenceAfterTheDecision.mjs";
import { comesFromAPresentAbstraction, getRelationOrder, hasRelationText, listCalls, listUsers } from "./RelationFields.mjs";
import { listTextsInside } from "./TextsInside.mjs";
import { addTheTextsThatNameIt } from "./TextsThatNameIt.mjs";
import { AbstractionsFile } from "../abstractions/file/AbstractionsFile.mjs";
import { listPairsThatArePossiblyTheSame } from "../enrichments/declarations/PossiblyTheSame.mjs";
import { findTextOnTheHeading } from "../enrichments/declarations/TextOnTheHeading.mjs";
import { listTextsThatCheckARule } from "../enrichments/declarations/TextsThatCheckARule.mjs";

const NAME_PATH_SEPARATOR = " / ";

const STATED_TEXT_SEPARATOR = "; ";

function readDecision({ decision, decisionLabel }) {
  const text = readText(decision);
  if (text === undefined || decisionLabel === undefined) return text;
  return `${collapseWhitespace(decisionLabel)}: ${text}`;
}

function listInnerAbstractionsThatAreNotRemoved(abstraction, indexedFile) {
  return indexedFile.listInnerAbstractionsAndDecisions(abstraction.id).filter(inner => !isARemoval(indexedFile.findChange(inner.id)));
}

const hasItsOwnText = ({ id }, enrichments) => findTextOnTheHeading(enrichments, id) !== undefined;

function listTextKeysOfTheThingsThatAreSetApart(indexedFile, enrichments) {
  const setApartThings = indexedFile.listAbstractionsAndDecisions().filter(abstraction => !hasItsOwnText(abstraction, enrichments) && !isMentionedInPassing(abstraction) && !isARemoval(indexedFile.findChange(abstraction.id)));
  return new Set(setApartThings.flatMap(thing => [...listStatedTextsOfTheName(thing, enrichments), ...listDeclaredTypesAndLimits(thing)]).map(createKeyOfTheStatedText));
}

const statesTheDecision = (limit, decision) =>
  readColumnName(limit) === readColumnName(decision) && haveACommonLine(limit.place, decision.place) && normalizeStatedText(limit.text).includes(normalizeStatedText(decision.text));

function createCheckOfTheOwnSection(abstraction, indexedFile, enrichments) {
  if (!hasItsOwnText(abstraction, enrichments)) return () => true;

  const abstractions = indexedFile.listAbstractionsAndDecisions();
  return ({ place }) => standsInTheOwnText(place, abstraction, abstractions);
}

function listBesideTheTexts(furtherTexts, statedTexts) {
  const keysOfTheTexts = new Set(statedTexts.map(createKeyOfTheStatedText));
  return furtherTexts.filter(furtherText => hasContent(furtherText) && !keysOfTheTexts.has(createKeyOfTheStatedText(furtherText)));
}

function listInnerRules(abstraction, innerAbstractions, indexedFile, enrichments) {
  const innerRules = innerAbstractions.filter(isNamedByItsDecision);
  if (!hasItsOwnText(abstraction, enrichments)) return innerRules;

  const textKeysOfTheThingsThatAreSetApart = listTextKeysOfTheThingsThatAreSetApart(indexedFile, enrichments);
  return innerRules.filter(({ decision }) => !textKeysOfTheThingsThatAreSetApart.has(createKeyOfTheStatedText(decision)));
}

function listLinesOfTheRule(rule) {
  if (readColumnName(rule.decision) !== undefined || rule.decisionLabel === undefined) return listLinesOfTheStatedText(rule.decision, rule.id);
  return [{ text: readDecision(rule), sourceText: readText(rule.decision), abstractionId: rule.id, place: rule.decision.place }];
}

function listStatements(abstraction, innerAbstractions, indexedFile, enrichments) {
  const change = indexedFile.findChange(abstraction.id);
  if (change?.isStatedOnlyInPart) return numberTheLines(listLinesOfTheStatedText(change.statements[0], abstraction.id));

  const standsInItsOwnSection = createCheckOfTheOwnSection(abstraction, indexedFile, enrichments);
  const statedTexts = listStatedTextsOfTheName(abstraction, enrichments).filter(standsInItsOwnSection);
  const limits = listBesideTheTexts(abstraction.limits ?? [], statedTexts).filter(standsInItsOwnSection);
  const declaredTypes = listBesideTheTexts(abstraction.declaredTypes ?? [], statedTexts).filter(standsInItsOwnSection);
  const rules = listInnerRules(abstraction, innerAbstractions, indexedFile, enrichments)
    .filter(({ decision }) => standsInItsOwnSection(decision) && ![...declaredTypes, ...limits].some(limit => statesTheDecision(limit, decision)));
  const listLines = statedText => listLinesOfTheStatedText(statedText, abstraction.id);
  return numberTheLines([
    ...statedTexts.filter(isAStatementAboutTheName).flatMap(listLines),
    ...rules.filter(({ decision }) => isAStatementAboutTheName(decision)).flatMap(listLinesOfTheRule),
    ...limits.filter(isAStatementAboutTheName).flatMap(listLines),
  ]);
}

const isAnEntryOfTheList = abstraction => !isMentionedInPassing(abstraction) && !isNotListedAsAPart(abstraction) && !isNamedByItsDecision(abstraction);

const PLACE_OF_A_PARAMETER = /^in:\s*(?:query|path|header|cookie)$/i;

const isAParameterOfARequest = abstraction => listDeclaredTypesAndLimits(abstraction).some(({ text }) => PLACE_OF_A_PARAMETER.test(text.trim()));

const createInnerAbstractionLine = inner => ({
  name: collapseWhitespace(inner.name),
  sourceWord: readText(inner.sourceWord),
  columnName: inner.sourceWord?.cell?.columnName,
  visiblePart: readText(inner.visiblePart),
  isAParameterOfARequest: isAParameterOfARequest(inner),
  abstractionId: inner.id,
  place: inner.namePlace,
});

const isAMethod = ({ scale }) => scale === Scale.METHOD;

const isAboutCode = (abstraction, innerAbstractions) => [abstraction, ...innerAbstractions].some(isNamedInCode);

function createPublicMembers(abstraction, listedInnerAbstractions) {
  if (abstraction.scale !== Scale.CLASS || !isAboutCode(abstraction, listedInnerAbstractions)) return { publicMethods: [], publicFields: [] };

  return {
    publicMethods: numberTheLines(listedInnerAbstractions.filter(isAMethod).map(createInnerAbstractionLine)),
    publicFields: numberTheLines(listedInnerAbstractions.filter(inner => !isAMethod(inner)).map(createInnerAbstractionLine)),
  };
}

const isTheRoot = ({ enclosingAbstractionId }) => enclosingAbstractionId === undefined;

const listEnclosingAbstractionsFromTheOutermost = (abstraction, indexedFile) => indexedFile.listEnclosingAbstractions(abstraction.id).reverse();

export function createHeadingPath(statedText, indexedFile) {
  if (!hasContent(statedText)) return undefined;

  const heading = findSubjectOfThePlace(statedText.place, indexedFile.listAbstractionsAndDecisions());
  if (heading === undefined) return readHeading(statedText.place);

  const enclosingHeadings = listEnclosingAbstractionsFromTheOutermost(heading, indexedFile).filter(enclosing => !isTheRoot(enclosing));
  return [...enclosingHeadings, heading].map(readName).join(NAME_PATH_SEPARATOR);
}

const standsAsASkill = abstraction => isTheRoot(abstraction) && abstraction.scale === undefined && !isNamedInCode(abstraction) && !namesTheSubject(abstraction) && readHeading(abstraction.namePlace) === "";

function isTheSkillOfItsSource(abstraction, indexedFile) {
  if (!standsAsASkill(abstraction)) return false;

  const skillsOfTheSource = indexedFile.listAbstractionsAndDecisions().filter(other => standsAsASkill(other) && other.namePlace.source === abstraction.namePlace.source);
  return skillsOfTheSource.length === 1;
}

function createPathOfTheDecision(abstraction, indexedFile) {
  const enclosingAbstractions = listEnclosingAbstractionsFromTheOutermost(abstraction, indexedFile);
  const shownAbstractions = isNamedByItsDecision(abstraction) ? enclosingAbstractions : [...enclosingAbstractions, abstraction];
  const names = shownAbstractions.filter(shown => !namesTheSubject(shown) && !isTheSkillOfItsSource(shown, indexedFile)).map(readName).filter(name => name !== undefined);
  return names.length === 0 ? undefined : names.join(NAME_PATH_SEPARATOR);
}

const thingsWithADecisionByIndexMap = new WeakMap();

// They hold for the whole file, and every abstraction of it asks for them.
function getThingsWithADecision(indexedFile) {
  if (!thingsWithADecisionByIndexMap.has(indexedFile)) {
    thingsWithADecisionByIndexMap.set(indexedFile, indexedFile.listAbstractionsAndDecisions().filter(thing => hasContent(thing.decision) && !isARemoval(indexedFile.findChange(thing.id))));
  }
  return thingsWithADecisionByIndexMap.get(indexedFile);
}

function listOtherDecisions(abstraction, indexedFile) {
  const others = getThingsWithADecision(indexedFile).filter(other => other.id !== abstraction.id);
  return numberTheLines(others.map(other => ({
    headingPath: createHeadingPath(other.decision, indexedFile),
    path: createPathOfTheDecision(other, indexedFile),
    decision: readDecision(other),
    abstractionId: other.id,
    place: other.decision.place,
    isInAnotherCellOfTheRow: standInTwoCellsOfOneRow(abstraction.decision, other.decision),
  })));
}

function standInTwoCellsOfOneRow(decision, otherDecision) {
  const columnName = decision === undefined ? undefined : readColumnName(decision);
  const otherColumnName = readColumnName(otherDecision);
  if (columnName === undefined || otherColumnName === undefined) return false;

  const isTheSameRow = decision.place.source === otherDecision.place.source && decision.place.fromLine === otherDecision.place.fromLine;
  return isTheSameRow && columnName !== otherColumnName;
}

function listStatedWrites(writes, abstractionsFile, indexedFile) {
  const statedWriteByKeyMap = new Map();
  for (const { fromId, statement } of [...writes].sort(getRelationOrder(abstractionsFile))) {
    const text = collapseWhitespace(statement.text);
    const headingPath = createHeadingPath(statement, indexedFile);
    const key = `${fromId}\n${headingPath}\n${text}`;
    if (!statedWriteByKeyMap.has(key)) statedWriteByKeyMap.set(key, { text, headingPath, place: statement.place });
  }
  return [...statedWriteByKeyMap.values()];
}

const listEnclosingAbstractionIds = (abstractionId, indexedFile) => indexedFile.listEnclosingAbstractions(abstractionId).map(({ id }) => id);

const isTheSameOrEncloses = (id, otherId, indexedFile) => id === otherId || listEnclosingAbstractionIds(otherId, indexedFile).includes(id);

function createJoinedWriterIdsByInnermostWriterIdMap(writerIds, indexedFile) {
  const enclosingWriterIdsByWriterIdMap = new Map(writerIds.map(writerId => {
    const enclosingIds = listEnclosingAbstractionIds(writerId, indexedFile);
    return [writerId, enclosingIds.filter(enclosingId => writerIds.includes(enclosingId))];
  }));
  const enclosingWriterIds = new Set([...enclosingWriterIdsByWriterIdMap.values()].flat());
  const innermostWriterIds = writerIds.filter(writerId => !enclosingWriterIds.has(writerId));

  const enclosesOneInnermostWriter = enclosingId => innermostWriterIds.filter(writerId => enclosingWriterIdsByWriterIdMap.get(writerId).includes(enclosingId)).length === 1;
  return new Map(innermostWriterIds.map(writerId => [writerId, [writerId, ...enclosingWriterIdsByWriterIdMap.get(writerId).filter(enclosesOneInnermostWriter)]]));
}

function listAsks(writerId, joinedWriterIds, targetIds, relations, indexedFile) {
  const relationsOfTheWriter = relations.filter(relation => joinedWriterIds.includes(relation.fromId) && relation.toId !== relation.fromId && relation.toId !== writerId);
  const writtenIds = relationsOfTheWriter.filter(relation => relation.kind === "writes").map(relation => relation.toId);
  const storageIds = new Set(writtenIds.flatMap(writtenId => [writtenId, ...listEnclosingAbstractionIds(writtenId, indexedFile)]));
  const isAnAsk = ({ kind, toId }) => kind === "calls" || (kind === "depends" && !storageIds.has(toId));
  const asks = relationsOfTheWriter
    .filter(relation => targetIds.has(relation.toId) && isAnAsk(relation) && hasRelationText(relation))
    .map(relation => ({ target: indexedFile.findAbstractionOrDecision(relation.toId), text: collapseWhitespace(relation.statement.text) }))
    .filter(({ target }) => target !== undefined && !isARemoval(indexedFile.findChange(target.id)))
    .map(({ target, text }) => `${collapseWhitespace(target.name)}: ${text}`);
  return [...new Set(asks)];
}

const RELATIONS_THAT_DATA_NEVER_STATES = Object.freeze([...RELATIONS_OF_WORK, RelationKind.OWNS]);

const RELATIONS_THAT_SHOW_AN_ACTOR = Object.freeze([...RELATIONS_OF_WORK, RelationKind.DEPENDS]);

function listServicesAround(writerId, relations, indexedFile) {
  const ownerIds = relations.filter(({ kind, toId }) => kind === RelationKind.OWNS && toId === writerId).map(({ fromId }) => fromId);
  const works = id => relations.some(({ kind, fromId, toId }) => (fromId === id || toId === id) && RELATIONS_OF_WORK.includes(kind));
  const innermostService = listEnclosingAbstractionIds(writerId, indexedFile).find(works);
  const idsAround = [...new Set([innermostService, ...ownerIds.filter(works)])];
  return idsAround.map(id => indexedFile.findAbstractionOrDecision(id)).filter(around => around !== undefined).map(around => ({ name: readName(around), abstractionId: around.id }));
}

function listTextsSaidOfTheWriter(writer, statedWrites, abstractionsFile, indexedFile) {
  const textsOfTheWrites = statedWrites.map(({ text }) => text);
  const rules = listInnerRules(writer, listInnerAbstractionsThatAreNotRemoved(writer, indexedFile), indexedFile, abstractionsFile.enrichments);
  const limits = listDeclaredTypesAndLimits(writer).filter(hasContent);
  const isSaidBesideTheWrites = statedText => hasContent(statedText) && !textsOfTheWrites.includes(readText(statedText));
  const statementsOfTheChange = indexedFile.findChange(writer.id)?.statements ?? [];
  const statedTexts = [...listStatedTextsOfTheName(writer, abstractionsFile.enrichments), ...limits, ...statementsOfTheChange].filter(isSaidBesideTheWrites);
  const rulesBesideTheLimits = rules.filter(({ decision }) => isSaidBesideTheWrites(decision) && !limits.some(limit => statesTheDecision(limit, decision)));
  const textsOfTheWriter = [...new Set([...statedTexts.map(readTextWithItsHeaders), ...rulesBesideTheLimits.map(readDecision)])];
  return addTheTextsThatNameIt(textsOfTheWriter, writer, abstractionsFile, textsOfTheWrites);
}

function listWritersUnderTheirHeadings(writers, abstractionsFile, indexedFile) {
  return writers.map(({ number, name, statedWrites, abstractionId, places }) => {
    const statedAs = statedWrites.map(({ headingPath, text }) => (headingPath === undefined ? text : `under ${headingPath}: ${text}`));
    const headingPaths = statedWrites.map(({ headingPath }) => headingPath).filter(headingPath => headingPath !== undefined);
    const saidOfIt = listTextsSaidOfTheWriter(indexedFile.findAbstractionOrDecision(abstractionId), statedWrites, abstractionsFile, indexedFile);
    return { number, name, statedAs: statedAs.join(STATED_TEXT_SEPARATOR), headingPaths, ...(saidOfIt.length === 0 ? {} : { saidOfIt: saidOfIt.join(STATED_TEXT_SEPARATOR) }), abstractionId, places };
  });
}

function createWriterLine(writer, statedWrites, asks, isTheOwner) {
  return {
    name: collapseWhitespace(writer.name),
    statedAs: [...new Set(statedWrites.map(write => write.text))].join(STATED_TEXT_SEPARATOR),
    ...(asks.length === 0 ? {} : { asks: asks.join(STATED_TEXT_SEPARATOR) }),
    ...(isTheOwner ? { isTheOwner } : {}),
    statedWrites,
    abstractionId: writer.id,
    places: statedWrites.map(write => write.place),
  };
}

function createRowLabel({ cell, place }, abstractions) {
  if (cell?.columnName === undefined) return "";

  const isNamedInTheRow = ({ namePlace }) => namePlace.source === place.source && namePlace.fromLine === place.fromLine;
  const nameOfTheRow = readName(abstractions.find(abstraction => isNamedInTheRow(abstraction) && isAnEntryOfTheList(abstraction)));
  return nameOfTheRow === undefined ? "" : `${nameOfTheRow} | `;
}

function listCheckingTexts(checkingTexts, abstractionId, indexedFile) {
  return numberTheLines(checkingTexts.filter(hasContent).map(checkingText => ({
    headingPath: createHeadingPath(checkingText, indexedFile),
    text: `${createRowLabel(checkingText, indexedFile.listAbstractionsAndDecisions())}${createColumnLabel(checkingText)}${readText(checkingText)}`,
    sourceText: readText(checkingText),
    abstractionId,
    place: checkingText.place,
  })));
}

function listNamesOfThePossiblePairs(possiblePairs, indexedFile) {
  return possiblePairs.map(({ ids }) => ids.map(id => collapseWhitespace(indexedFile.findAbstractionOrDecision(id).name)));
}

function isDataThatOnlyOthersWrite(id, relations) {
  const isWritten = relations.some(({ kind, toId }) => kind === RelationKind.WRITES && toId === id);
  return isWritten && !relations.some(({ kind, fromId }) => RELATIONS_THAT_DATA_NEVER_STATES.includes(kind) && fromId === id);
}

function listIdsThatTheWriterBelongsTo(writerId, relations, indexedFile) {
  const ids = [writerId];
  for (const id of ids) {
    if (isDataThatOnlyOthersWrite(id, relations)) continue;

    const ownerIds = relations.filter(({ kind, toId }) => kind === RelationKind.OWNS && toId === id).map(({ fromId }) => fromId);
    const nextIds = [indexedFile.findAbstractionOrDecision(id)?.enclosingAbstractionId, ...ownerIds];
    ids.push(...new Set(nextIds.filter(nextId => nextId !== undefined && !ids.includes(nextId))));
  }
  return ids;
}

function isTheOwnerOrBelongsToIt(writerId, ownerIds, relations, indexedFile) {
  const idsAboveTheWriter = listIdsThatTheWriterBelongsTo(writerId, relations, indexedFile);
  return ownerIds.some(ownerId => idsAboveTheWriter.includes(ownerId) || isTheSameOrEncloses(writerId, ownerId, indexedFile));
}

const relationsInSourceOrderByFileMap = new WeakMap();

// The order holds for the whole file, and every abstraction of it asks for it.
function getRelationsInSourceOrder(abstractionsFile) {
  if (!relationsInSourceOrderByFileMap.has(abstractionsFile)) relationsInSourceOrderByFileMap.set(abstractionsFile, [...abstractionsFile.relations].sort(getRelationOrder(abstractionsFile)));
  return relationsInSourceOrderByFileMap.get(abstractionsFile);
}

function listWriters(abstraction, abstractionsFile, ownerIds, indexedFile) {
  const { relations } = abstractionsFile;
  const writesOfTheData = indexedFile.listRelationsTo(abstraction.id).filter(relation => relation.kind === "writes");
  const statedWrites = writesOfTheData.filter(write => hasRelationText(write) && comesFromAPresentAbstraction(write, indexedFile));
  const writerIds = [...new Set(statedWrites.map(write => write.fromId))];
  const joinedWriterIdsByInnermostWriterIdMap = createJoinedWriterIdsByInnermostWriterIdMap(writerIds, indexedFile);

  const askTargetIds = new Set([abstraction.id, ...listEnclosingAbstractionIds(abstraction.id, indexedFile), ...writesOfTheData.map(write => write.fromId), ...ownerIds]);
  const relationsInSourceOrder = getRelationsInSourceOrder(abstractionsFile);
  return numberTheLines([...joinedWriterIdsByInnermostWriterIdMap].map(([writerId, joinedWriterIds]) => {
    const writes = statedWrites.filter(write => joinedWriterIds.includes(write.fromId));
    const asks = listAsks(writerId, joinedWriterIds, askTargetIds, relationsInSourceOrder, indexedFile);
    const writer = indexedFile.findAbstractionOrDecision(writerId);
    const line = createWriterLine(writer, listStatedWrites(writes, abstractionsFile, indexedFile), asks, isTheOwnerOrBelongsToIt(writerId, ownerIds, relations, indexedFile));
    return { ...line, servicesAround: listServicesAround(writerId, relations, indexedFile) };
  }));
}

const isAThing = (abstraction, indexedFile) => !isARemoval(indexedFile.findChange(abstraction.id)) && !isNamedByItsDecision(abstraction) && readName(abstraction) !== undefined;

const comparedNamesOfThePossibleDecidersByFileMap = new WeakMap();

function listComparedNamesOfThePossibleDeciders(abstractionsFile, indexedFile) {
  if (!comparedNamesOfThePossibleDecidersByFileMap.has(abstractionsFile)) {
    comparedNamesOfThePossibleDecidersByFileMap.set(abstractionsFile, createComparedNamesOfThePossibleDeciders(abstractionsFile, indexedFile));
  }
  return comparedNamesOfThePossibleDecidersByFileMap.get(abstractionsFile);
}

function createComparedNamesOfThePossibleDeciders(abstractionsFile, indexedFile) {
  const { relations } = abstractionsFile;
  const abstractions = indexedFile.listAbstractionsAndDecisions();
  const actingIds = new Set(relations.filter(({ kind }) => RELATIONS_THAT_SHOW_AN_ACTOR.includes(kind)).map(({ fromId }) => fromId));
  const actingNames = abstractions.filter(thing => actingIds.has(thing.id) && isAThing(thing, indexedFile)).map(readName);
  const namesOfTheDeciders = abstractions.map(thing => findDeciderOfTheDecision(thing, abstractionsFile, indexedFile)?.name).filter(name => name !== undefined);
  return new Set([...actingNames, ...namesOfTheDeciders].map(createComparedName));
}

function listPossibleDecidersInTheDecision(abstraction, abstractionsFile, indexedFile) {
  if (!hasContent(abstraction.decision)) return [];

  const possibleDeciders = listComparedNamesOfThePossibleDeciders(abstractionsFile, indexedFile);
  return listNamesInTheText(abstraction.decision.text, abstraction.id, indexedFile).filter(name => possibleDeciders.has(name));
}

function listNamesInTheText(text, ownId, indexedFile) {
  const otherNames = indexedFile.listAbstractionsAndDecisions().filter(other => other.id !== ownId && isAThing(other, indexedFile)).map(other => createComparedName(readName(other)));
  const longestNamesFirst = [...new Set(otherNames)].sort((left, right) => right.length - left.length);
  let unreadWords = joinWords(text);
  return longestNamesFirst.filter(name => {
    const words = joinWords(name);
    if (words.trim() === "" || !unreadWords.includes(words)) return false;
    unreadWords = unreadWords.replaceAll(words, " | ");
    return true;
  });
}

function listPartsAndWholes(abstraction, { relations }, indexedFile) {
  if (!hasContent(abstraction.decision)) return [];

  return indexedFile.listAbstractionsAndDecisions().filter(part => isAThing(part, indexedFile)).flatMap(part => {
    const [, ...wholeIds] = listIdsThatTheWriterBelongsTo(part.id, relations, indexedFile);
    const wholes = wholeIds.map(id => indexedFile.findAbstractionOrDecision(id)).filter(whole => whole !== undefined && isAThing(whole, indexedFile));
    return wholes.map(whole => [createComparedName(readName(part)), createComparedName(readName(whole))]);
  });
}

export function stopOnAFileWithoutItsEnrichments({ enrichments }) {
  if (enrichments === undefined) throw new Error("the abstractions file comes without its enrichments; read it with its enrichments file");
}

export function listAbstractionFields(abstractionsFile, abstractionId) {
  stopOnAFileWithoutItsEnrichments(abstractionsFile);
  const indexedFile = AbstractionsFile.getIndexOf(abstractionsFile);
  const abstraction = indexedFile.findAbstractionOrDecision(abstractionId);
  if (abstraction === undefined) throw new Error(`the abstractions file holds no abstraction "${abstractionId}"`);

  const enclosing = indexedFile.findAbstractionOrDecision(abstraction.enclosingAbstractionId);
  const isTheEnclosingShown = enclosing !== undefined && !isARemoval(indexedFile.findChange(enclosing.id));
  const innerAbstractions = listInnerAbstractionsThatAreNotRemoved(abstraction, indexedFile);
  const listedInnerAbstractions = innerAbstractions.filter(isAnEntryOfTheList);
  const statedOwnerships = listStatedOwnerships(abstraction, abstractionsFile, indexedFile);
  const ownerIds = statedOwnerships.map(ownership => ownership.fromId);
  const owners = listInnermostOwners(statedOwnerships, indexedFile);
  const decider = findDeciderOfTheDecision(abstraction, abstractionsFile, indexedFile);
  const writers = listWriters(abstraction, abstractionsFile, ownerIds, indexedFile);
  return {
    abstractionId,
    scale: abstraction.scale,
    partial: indexedFile.findChange(abstractionId)?.isStatedOnlyInPart === true,
    sourceWord: readText(abstraction.sourceWord),
    namesTheSubject: namesTheSubject(abstraction) ? true : undefined,
    mustBeOpened: mustBeOpened(abstraction),
    isNamedInCode: isNamedInCode(abstraction),
    name: readName(abstraction),
    enclosing: isTheEnclosingShown ? { name: readName(enclosing), abstractionId: enclosing.id } : {},
    statements: listStatements(abstraction, innerAbstractions, indexedFile, abstractionsFile.enrichments),
    innerAbstractions: numberTheLines(listedInnerAbstractions.map(createInnerAbstractionLine)),
    ...createPublicMembers(abstraction, listedInnerAbstractions),
    headingPath: createHeadingPath(abstraction.decision, indexedFile),
    path: createPathOfTheDecision(abstraction, indexedFile),
    decision: readDecision(abstraction),
    sourceTextOfTheDecision: readText(abstraction.decision),
    sentenceAfterTheDecision: findSentenceAfterTheDecision(abstraction, indexedFile.listAbstractionsAndDecisions(), abstractionsFile.sourceTextByPathMap),
    otherDecisions: listOtherDecisions(abstraction, indexedFile),
    writers,
    writersUnderTheirHeadings: listWritersUnderTheirHeadings(writers, abstractionsFile, indexedFile),
    owners,
    decider: decider?.name,
    textsInside: listTextsInside(abstraction, abstractionsFile, indexedFile),
    users: listUsers(abstraction, abstractionsFile, indexedFile),
    calls: listCalls(abstraction, abstractionsFile, indexedFile),
    checkingTexts: listCheckingTexts(listTextsThatCheckARule(abstractionsFile.enrichments), abstractionId, indexedFile),
    possiblePairs: listNamesOfThePossiblePairs(listPairsThatArePossiblyTheSame(abstractionsFile.enrichments), indexedFile),
    possibleDecidersInTheDecision: listPossibleDecidersInTheDecision(abstraction, abstractionsFile, indexedFile),
    partsAndWholes: listPartsAndWholes(abstraction, abstractionsFile, indexedFile),
    placeByTextFieldNameMap: {
      sourceWord: abstraction.sourceWord?.place,
      name: abstraction.namePlace,
      decision: abstraction.decision?.place,
      decider: decider?.place ?? owners[0]?.place,
    },
  };
}

export function readFieldValue(fields, fieldName) {
  const [rootName] = fieldName.split(".");
  if (rootName === "enclosing") return fields.enclosing.name;
  return fields[rootName];
}

function countTheValuesOfTheField(fields, fieldName) {
  const value = readFieldValue(fields, fieldName);
  if (Array.isArray(value)) return value.length;
  return value === undefined ? 0 : 1;
}

export function holdsWhatTheCheckNeeds(fields, check) {
  return Object.entries(check.needs).every(([fieldName, leastCount]) => countTheValuesOfTheField(fields, fieldName) >= leastCount);
}

export function listCitedPlaces(fields, fieldName, numbers) {
  const value = readFieldValue(fields, fieldName);
  if (!Array.isArray(value)) return [{ abstractionId: fields.abstractionId, place: fields.placeByTextFieldNameMap[fieldName] }];

  return numbers.flatMap(number => {
    const { abstractionId, text, place, places = [place] } = value[number - 1];
    return places.map(statedPlace => ({ abstractionId, place: statedPlace, ...(text === undefined ? {} : { text }) }));
  });
}
