import { RELATIONS_BESIDE_SENT_ANSWERS, RELATIONS_OF_WORK, RelationKind } from "../abstractions/Abstraction.mjs";
import { isARemoval } from "../abstractions/AbstractionChange.mjs";
import { collapseWhitespace, numberTheLines, readName } from "../abstractions/StatedLines.mjs";
import { findPositionInThePlace } from "../abstractions/StatedTextMatch.mjs";
import { joinWords } from "./NameWords.mjs";

const AROUND_SEPARATOR = "; ";

const STATEMENT_SEPARATOR = "; ";

function createPlaceOrder({ sources, sourceTextByPathMap = new Map() }) {
  const sourceIndexByPathMap = new Map(sources.map((source, index) => [source.path, index]));
  const findPosition = ({ text, sourceText = text, place }) => findPositionInThePlace(sourceText, sourceTextByPathMap.get(place.source) ?? [], place);
  return (left, right) =>
    sourceIndexByPathMap.get(left.place.source) - sourceIndexByPathMap.get(right.place.source)
    || left.place.fromLine - right.place.fromLine
    || findPosition(left) - findPosition(right)
    || left.place.toLine - right.place.toLine;
}

const placeOrderByFileMap = new WeakMap();

// The order holds for the whole file, and every abstraction of it asks for it.
export function getPlaceOrder(abstractionsFile) {
  if (!placeOrderByFileMap.has(abstractionsFile)) placeOrderByFileMap.set(abstractionsFile, createPlaceOrder(abstractionsFile));
  return placeOrderByFileMap.get(abstractionsFile);
}

export function getRelationOrder(abstractionsFile) {
  const compareStatements = getPlaceOrder(abstractionsFile);
  return (left, right) => compareStatements(left.statement, right.statement);
}

export const hasRelationText = relation => relation.statement.text.trim() !== "";

export function comesFromAPresentAbstraction({ fromId }, indexedFile) {
  const abstraction = indexedFile.findAbstractionOrDecision(fromId);
  return abstraction !== undefined && !isARemoval(indexedFile.findChange(fromId));
}

export function formatAround(around = []) {
  if (around.length === 0) return undefined;
  return around.map(({ word, text = "" }) => collapseWhitespace(`${word} ${text}`)).join(AROUND_SEPARATOR);
}

function isAShownAbstraction(abstractionId, indexedFile) {
  const abstraction = indexedFile.findAbstractionOrDecision(abstractionId);
  return abstraction !== undefined && !isARemoval(indexedFile.findChange(abstractionId)) && readName(abstraction) !== undefined;
}

const createKeyOfTheRelation = ({ fromId, toId, statement: { text, place } }) => `${fromId}\n${toId}\n${place.source}:${place.fromLine}\n${collapseWhitespace(text)}`;

function isTheSameWrite(relation, other) {
  if (relation.kind !== RelationKind.WRITES || other.kind !== RelationKind.WRITES) return false;
  return relation.fromId === other.fromId && relation.toId === other.toId && collapseWhitespace(relation.statement.text) === collapseWhitespace(other.statement.text) && formatAround(relation.surroundingBlocks) === formatAround(other.surroundingBlocks);
}

function listDistinctRelations(relations) {
  const relationsWithEachWriteOnce = relations.filter((relation, index) => !relations.slice(0, index).some(earlier => isTheSameWrite(earlier, relation)));
  return [...new Map(relationsWithEachWriteOnce.map(relation => [createKeyOfTheRelation(relation), relation])).values()];
}

export function listCalls({ id }, abstractionsFile, indexedFile) {
  const callsOfTheAbstraction = indexedFile.listRelationsFrom(id).filter(relation => relation.toId !== id && RELATIONS_OF_WORK.includes(relation.kind) && hasRelationText(relation));
  const shownCalls = listDistinctRelations(callsOfTheAbstraction).filter(({ toId }) => isAShownAbstraction(toId, indexedFile));
  return numberTheLines(shownCalls.sort(getRelationOrder(abstractionsFile)).map(({ toId, statement: { text, place }, surroundingBlocks }) => {
    const to = readName(indexedFile.findAbstractionOrDecision(toId));
    const words = collapseWhitespace(text);
    return { to, toId, words, text: `${to}: ${words}`, sourceText: words, inside: formatAround(surroundingBlocks), abstractionId: id, place };
  }));
}

const PARAMETER_IN_A_REQUEST = /[?&]([^=&?\s`]+)|\{([^}\s]+)\}/g;

function listParametersInTheWords(words) {
  return [...words.matchAll(PARAMETER_IN_A_REQUEST)].map(([, queryName, pathName]) => joinWords(queryName ?? pathName));
}

function listTextsOnTheNamedParameters({ words, toId }, fieldsByIdMap) {
  const parametersInTheWords = listParametersInTheWords(words);
  const isAParameter = ({ name, isAParameterOfARequest }) => isAParameterOfARequest || parametersInTheWords.includes(joinWords(name));

  const called = fieldsByIdMap.get(toId);
  const wordsOfTheCalledName = joinWords(called.name);
  const isNamedInTheCall = ({ name }) => joinWords(name).trim() !== "" && joinWords(words).includes(joinWords(name)) && !wordsOfTheCalledName.includes(joinWords(name));
  return called.innerAbstractions
    .filter(inner => isNamedInTheCall(inner) && isAParameter(inner))
    .flatMap(({ name, abstractionId }) => fieldsByIdMap.get(abstractionId).statements.map(({ text }) => `${name}: ${text}`));
}

export function addWhatIsSaidOfTheCalled(calls, fieldsByIdMap) {
  return calls.map(call => {
    const textsOnTheCalled = fieldsByIdMap.get(call.toId).statements.map(({ text }) => text);
    const saidTexts = [...textsOnTheCalled, ...listTextsOnTheNamedParameters(call, fieldsByIdMap)];
    return saidTexts.length === 0 ? call : { ...call, saidOfIt: saidTexts.join(STATEMENT_SEPARATOR) };
  });
}

export function listUsers({ id }, abstractionsFile, indexedFile) {
  const usesOfTheAbstraction = indexedFile.listRelationsTo(id).filter(relation => relation.fromId !== id && RELATIONS_BESIDE_SENT_ANSWERS.includes(relation.kind) && hasRelationText(relation));
  const shownUses = listDistinctRelations(usesOfTheAbstraction).filter(({ fromId }) => isAShownAbstraction(fromId, indexedFile));
  return numberTheLines(shownUses.sort(getRelationOrder(abstractionsFile)).map(({ fromId, statement: { text, place } }) => (
    { name: readName(indexedFile.findAbstractionOrDecision(fromId)), statedAs: collapseWhitespace(text), abstractionId: fromId, place }
  )));
}
