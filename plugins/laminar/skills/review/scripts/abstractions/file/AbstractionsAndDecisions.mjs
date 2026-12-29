import { isDeepStrictEqual } from "node:util";
import { isAPlaceInCode } from "../SourcePlace.mjs";
import { findMentionOfAPlainDecision } from "./PlainDecisionOrTitle.mjs";

const PLACE_BEFORE_EVERY_LINE = Object.freeze([-1, 0]);

const createFieldsOfTheDecision = ({ statements: [firstStatement], label }) => ({ decision: firstStatement, ...(label === undefined ? {} : { decisionLabel: label }) });

function addThePlacesOfTheFurtherStatements(places, [, ...furtherStatements]) {
  const addedPlaces = furtherStatements.map(({ place }) => place).filter(place => !places.some(other => isDeepStrictEqual(place, other)));
  return [...places, ...addedPlaces];
}

function comparePlaces(sourceIndexByPathMap) {
  return (first, second) => sourceIndexByPathMap.get(first.source) - sourceIndexByPathMap.get(second.source) || first.fromLine - second.fromLine || first.toLine - second.toLine;
}

function createThingOfThePlainDecision(decisionRecord, sourceIndexByPathMap) {
  const { id, enclosingAbstractionId, reviewScope, statements } = decisionRecord;
  const [{ text, place }] = statements;
  const mention = findMentionOfAPlainDecision(place);
  return {
    id,
    name: text,
    namePlace: place,
    ...(enclosingAbstractionId === undefined ? {} : { enclosingAbstractionId }),
    ...createFieldsOfTheDecision(decisionRecord),
    ...(mention === undefined ? {} : { mention }),
    ...(reviewScope === undefined ? {} : { reviewScope }),
    places: statements.map(statement => statement.place).sort(comparePlaces(sourceIndexByPathMap)),
  };
}

function createPositionOfThePlace({ source, fromLine }, sourceIndexByPathMap) {
  const sourceIndex = sourceIndexByPathMap.get(source);
  return sourceIndex === undefined || fromLine === undefined ? PLACE_BEFORE_EVERY_LINE : [sourceIndex, fromLine];
}

function standsLater(abstraction, plainDecision, sourceIndexByPathMap) {
  const [abstractionSource, abstractionLine] = createPositionOfThePlace(abstraction.namePlace, sourceIndexByPathMap);
  const [decisionSource, decisionLine] = createPositionOfThePlace(plainDecision.namePlace, sourceIndexByPathMap);
  return (abstractionSource - decisionSource || abstractionLine - decisionLine) > 0;
}

function putTogether(abstractions, plainDecisions, sourceIndexByPathMap) {
  const decisionsLeft = [...plainDecisions];
  const things = abstractions.flatMap(abstraction => {
    const firstThatStaysBehind = decisionsLeft.findIndex(plainDecision => !standsLater(abstraction, plainDecision, sourceIndexByPathMap));
    return [...decisionsLeft.splice(0, firstThatStaysBehind === -1 ? decisionsLeft.length : firstThatStaysBehind), abstraction];
  });
  return [...things, ...decisionsLeft];
}

export function listAbstractionsAndDecisionsOfTheFile({ sources = [], abstractions, decisions = [] }) {
  if (decisions.length === 0) return abstractions;

  const sourceIndexByPathMap = new Map(sources.map(({ path }, index) => [path, index]));
  const decisionByTitleIdMap = new Map(decisions.filter(({ titleAbstractionId }) => titleAbstractionId !== undefined).map(decision => [decision.titleAbstractionId, decision]));
  const abstractionsWithTheirDecision = abstractions.map(abstraction => {
    const ownDecision = decisionByTitleIdMap.get(abstraction.id);
    if (ownDecision === undefined) return abstraction;
    return { ...abstraction, ...createFieldsOfTheDecision(ownDecision), places: addThePlacesOfTheFurtherStatements(abstraction.places, ownDecision.statements) };
  });
  const plainDecisions = decisions.filter(({ id }) => id !== undefined).map(decision => createThingOfThePlainDecision(decision, sourceIndexByPathMap));
  const decisionsInCode = plainDecisions.filter(({ namePlace }) => isAPlaceInCode(namePlace));
  const decisionsInDocuments = plainDecisions.filter(({ namePlace }) => !isAPlaceInCode(namePlace));
  return [...putTogether(abstractionsWithTheirDecision, decisionsInDocuments, sourceIndexByPathMap), ...decisionsInCode];
}
