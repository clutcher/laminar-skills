import {
  ABSTRACTION_KEYS,
  ABSTRACTIONS_FILE_KEYS,
  ABSTRACTIONS_FILE_VERSION,
  CELL_KEYS,
  DECISION_KEYS,
  KEYS_ONLY_OF_A_DECISION_WITH_AN_ID,
  REQUIRED_SOURCE_PLACE_KEYS,
  readIdOfTheDecision,
  ReviewScope,
  LISTS_OF_STATED_TEXTS,
  MARKS_OF_A_STATED_TEXT,
  FIELDS_OF_A_MARK,
  PARTS_OF_AN_ABSTRACTION,
  OPTIONAL_AROUND_KEYS,
  OPTIONAL_RELATION_KEYS,
  OPTIONAL_STATED_TEXT_KEYS,
  RELATION_KEYS,
  RELATION_KINDS,
  REQUIRED_ABSTRACTION_KEYS,
  REQUIRED_AROUND_KEYS,
  SCALES,
  SOURCE_FILE_KEYS,
  SOURCE_PLACE_KEYS,
  STATED_TEXT_FIELDS,
  STATED_TEXT_KEYS,
} from "./Abstraction.mjs";
import { AbstractionsFileStop } from "./AbstractionsFileStop.mjs";
import { UnknownKeysStop } from "./UnknownKeysStop.mjs";
import { createPlaceWithItsLastLine, isAPlaceInCode } from "./SourcePlace.mjs";
import { CHANGE_KEYS, CHANGE_KINDS, ChangeKind, ChangeLimit, MARKS_OF_A_CHANGE } from "./AbstractionChange.mjs";
import { ValueKind } from "./ValueForm.mjs";
import { isPlainObject } from "../collections/PlainObject.mjs";

const LIST_KEYS_OF_AN_ABSTRACTION = Object.freeze(["places"]);

const OLD_VERSION_THAT_A_PERSON_CAN_CHANGE = 4;

const WRITE_THE_STATEMENT_OF_A_RELATION = 'write the "text" and the "place" of each relation as its "statement" and its "around" as "surroundingBlocks"';

const WRITE_THE_CELL_OF_A_STATED_TEXT = 'write the "columnName" and the "textWithTheHeaders" of each stated text in its part "cell"';

const ADD_THE_LIST_OF_DECISIONS = 'add the list "decisions", with 1 record for each rule, that holds its "statements", its "label" (for "decisionLabel") and either its "id" or, where the rule belongs to an abstraction as its own rule, "titleAbstractionId", take "decision", "decisionLabel" and "decider" out of the abstractions, write for a stated decider a relation "owns" from it to the decision';

const CHANGES_FROM_THE_OLD_VERSION = `write "scale" in place of "type", such as "method" for "method-scale", and leave it out for "generic-abstraction", take "tree" out, write "kind" in place of "relation" in each relation, ${WRITE_THE_STATEMENT_OF_A_RELATION}, ${WRITE_THE_CELL_OF_A_STATED_TEXT}, take "evidence" out, take "innerAbstractionIds" out, because the order of the list "abstractions" now decides the order of the inner ones, so put the abstractions in the order that each enclosing one needs, write "namesTheSubject" and "isGivenByAStandard" (for "namedByAStandard") in the part "naming", write "availability": "must be opened" (for "mustBeOpened") and "hasTheListOfATemplate" (for "listedByATemplate") in the part "body", write "mention": "in passing" (for "mentionedInPassing") or "not as a part" (for "notListedAsAPart"), write "reviewScope": "context only" for "givenAsContext", write a "false" that a person wrote on purpose as "false" under the new name, because it keeps a script from setting the mark, leave out each other mark that does not hold and a part with no mark, add the list "changes", with 1 record for each changed abstraction that holds its "abstractionId", its "kind" (for "change"), its "statements" (for "changeText", then "furtherChangeTexts") and "isStatedOnlyInPart": true (for "partial": true) or false (for a "false" that a person wrote in "partial" of a modified abstraction), take "change", "changeText", "furtherChangeTexts" and "partial" out, move each limit that holds "isTheTypeOfAField" into the list "declaredTypes" without that mark, leave out an empty list of limits, move "checkingTexts", "possiblePairs" and each "ownText" and "innerParts" of an abstraction into enrichments.json beside the file, in the form of abstraction-model.md, move each message of "returnMessages" into "relations" with "kind": "returns", ${ADD_THE_LIST_OF_DECISIONS}, and set the version to ${ABSTRACTIONS_FILE_VERSION}`;

const quoteKeys = keys => keys.map(key => `"${key}"`).join(", ");

const WAY_OUT_BY_UNKNOWN_KEY_MAP = new Map([
  ["around", WRITE_THE_STATEMENT_OF_A_RELATION],
  ["place", WRITE_THE_STATEMENT_OF_A_RELATION],
  ["text", WRITE_THE_STATEMENT_OF_A_RELATION],
  ["columnName", WRITE_THE_CELL_OF_A_STATED_TEXT],
  ["textWithTheHeaders", WRITE_THE_CELL_OF_A_STATED_TEXT],
]);

const tellTheWayOut = waysOut => [...new Set(waysOut.filter(wayOut => wayOut !== undefined))].map(wayOut => `; ${wayOut}`).join("");

function stopOnAnObjectThatIsNotAllowed(object, allowedKeys, requiredKeys, where) {
  if (!isPlainObject(object)) throw new AbstractionsFileStop(`${where} must be an object`);
  const unknownKeys = Object.keys(object).filter(key => !allowedKeys.includes(key));
  if (unknownKeys.length) {
    throw new UnknownKeysStop({
      unknownKeys,
      fault: `${where} holds the unknown key ${quoteKeys(unknownKeys)}; its form names only ${quoteKeys(allowedKeys)}`,
      wayOut: tellTheWayOut(unknownKeys.map(key => WAY_OUT_BY_UNKNOWN_KEY_MAP.get(key))),
    });
  }
  const missingKeys = requiredKeys.filter(key => !(key in object));
  if (missingKeys.length) {
    const wayOut = missingKeys.includes("decisions") ? [ADD_THE_LIST_OF_DECISIONS, WRITE_THE_STATEMENT_OF_A_RELATION, WRITE_THE_CELL_OF_A_STATED_TEXT] : [];
    throw new AbstractionsFileStop(`${where} lacks the key ${quoteKeys(missingKeys)}${tellTheWayOut(wayOut)}`);
  }
}

function stopOnAKeyWithNoText(object, key, where) {
  if (typeof object[key] !== "string") throw new AbstractionsFileStop(`${where} must hold a text in the key "${key}"`);
}

function stopOnAValueThatIsNotListed(value, allowedValues, where) {
  if (allowedValues.includes(value)) return;
  throw new AbstractionsFileStop(`${where} has the value ${JSON.stringify(value)}, and the closed list names only ${quoteKeys(allowedValues)}`);
}

function stopOnAPlaceThatIsNotAllowed(place, where) {
  stopOnAnObjectThatIsNotAllowed(place, SOURCE_PLACE_KEYS, REQUIRED_SOURCE_PLACE_KEYS, where);
  if (place.toLine !== undefined && place.fromLine === undefined) throw new AbstractionsFileStop(`${where} holds "toLine" and lacks the key "fromLine"`);
}

function stopOnACellThatIsNotAllowed(cell, where) {
  stopOnAnObjectThatIsNotAllowed(cell, CELL_KEYS, [], where);
  Object.keys(cell).forEach(key => stopOnAKeyWithNoText(cell, key, where));
}

function stopOnStatedTextThatIsNotAllowed(statedText, where) {
  stopOnAnObjectThatIsNotAllowed(statedText, [...STATED_TEXT_KEYS, ...OPTIONAL_STATED_TEXT_KEYS], STATED_TEXT_KEYS, where);
  stopOnAKeyWithNoText(statedText, "text", where);
  if (statedText.cell !== undefined) stopOnACellThatIsNotAllowed(statedText.cell, `${where}.cell`);
  for (const mark of [...MARKS_OF_A_STATED_TEXT, "isABodyOfCode"]) {
    if (statedText[mark] !== undefined && typeof statedText[mark] !== "boolean") throw new AbstractionsFileStop(`${where} must hold true or false in the key "${mark}"`);
  }
  stopOnAPlaceThatIsNotAllowed(statedText.place, `${where}.place`);
  if (statedText.place.fromLine === undefined) throw new AbstractionsFileStop(`${where}.place lacks the key "fromLine", and the check of a stated text reads its lines`);
}

const IS_A_VALUE_OF_THE_KIND_MAP = Object.freeze({
  [ValueKind.TEXT]: value => typeof value === "string",
  [ValueKind.FLAG]: value => typeof value === "boolean",
  [ValueKind.COUNT]: value => Number.isInteger(value) && value >= 0,
});

const WORDS_OF_THE_KIND_MAP = Object.freeze({
  [ValueKind.TEXT]: "a text",
  [ValueKind.FLAG]: "true or false",
  [ValueKind.COUNT]: "a whole number of 0 or more",
});

function stopOnAMarkThatIsNotAllowed(value, { kind, listedValues, mayBeSaidNotToHold }, where) {
  if (listedValues !== undefined) {
    if (value !== false || !mayBeSaidNotToHold) stopOnAValueThatIsNotListed(value, listedValues, where);
    return;
  }
  if (!IS_A_VALUE_OF_THE_KIND_MAP[kind](value)) throw new AbstractionsFileStop(`${where} must hold ${WORDS_OF_THE_KIND_MAP[kind]}`);
}

function stopOnAPartThatIsNotAllowed(part, fieldsOfThePart, where) {
  stopOnAnObjectThatIsNotAllowed(part, Object.keys(fieldsOfThePart), [], where);
  if (Object.keys(part).length === 0) throw new AbstractionsFileStop(`${where} is an empty part; leave it out`);
  Object.entries(part).forEach(([field, value]) => stopOnAMarkThatIsNotAllowed(value, fieldsOfThePart[field], `${where}.${field}`));
}

function stopOnMarksThatAreNotAllowed(abstraction, where) {
  for (const [partName, fieldsOfThePart] of Object.entries(PARTS_OF_AN_ABSTRACTION)) {
    if (abstraction[partName] !== undefined) stopOnAPartThatIsNotAllowed(abstraction[partName], fieldsOfThePart, `${where}.${partName}`);
  }
  for (const [field, form] of Object.entries(FIELDS_OF_A_MARK)) {
    if (abstraction[field] !== undefined) stopOnAMarkThatIsNotAllowed(abstraction[field], form, `${where}.${field}`);
  }
  if (abstraction.shownName !== undefined) stopOnAKeyWithNoText(abstraction, "shownName", where);
}

const KEYS_THAT_A_DECISION_HOLDS_NOW = Object.freeze(["decision", "decisionLabel", "decider"]);

function stopOnADecisionWrittenOnAnAbstraction(abstraction, where) {
  if (!isPlainObject(abstraction)) return;
  const keys = KEYS_THAT_A_DECISION_HOLDS_NOW.filter(key => key in abstraction);
  if (keys.length) throw new AbstractionsFileStop(`${where} holds ${quoteKeys(keys)}: write a record in "decisions"; for the one that decides, write a relation "owns" from it to the decision`);
}

function stopOnAnAbstractionThatIsNotAllowed(abstraction, index) {
  const where = `abstractions[${index}]${isPlainObject(abstraction) && abstraction.id ? ` (${abstraction.id})` : ""}`;
  stopOnADecisionWrittenOnAnAbstraction(abstraction, where);
  stopOnAnObjectThatIsNotAllowed(abstraction, ABSTRACTION_KEYS, REQUIRED_ABSTRACTION_KEYS, where);
  for (const listKey of LIST_KEYS_OF_AN_ABSTRACTION) {
    if (!Array.isArray(abstraction[listKey])) throw new AbstractionsFileStop(`${where} must hold a list in the key "${listKey}"`);
  }
  stopOnAKeyWithNoText(abstraction, "id", where);
  if (abstraction.id === "") throw new AbstractionsFileStop(`${where} holds an empty id`);
  stopOnAKeyWithNoText(abstraction, "name", where);
  stopOnMarksThatAreNotAllowed(abstraction, where);
  if (abstraction.scale !== undefined) stopOnAValueThatIsNotListed(abstraction.scale, SCALES, `${where}.scale`);
  stopOnAPlaceThatIsNotAllowed(abstraction.namePlace, `${where}.namePlace`);
  if (!isAPlaceInCode(abstraction.namePlace) && abstraction.namePlace.fromLine === undefined) {
    throw new AbstractionsFileStop(`${where}.namePlace lacks the key "fromLine", the line of the name in the document`);
  }
  abstraction.places.forEach((place, placeIndex) => stopOnAPlaceThatIsNotAllowed(place, `${where}.places[${placeIndex}]`));
  for (const field of STATED_TEXT_FIELDS) {
    if (abstraction[field] !== undefined) stopOnStatedTextThatIsNotAllowed(abstraction[field], `${where}.${field}`);
  }
  for (const listField of LISTS_OF_STATED_TEXTS.filter(field => abstraction[field] !== undefined)) {
    if (!Array.isArray(abstraction[listField])) throw new AbstractionsFileStop(`${where} must hold a list in the key "${listField}"`);
    abstraction[listField].forEach((statedText, textIndex) => stopOnStatedTextThatIsNotAllowed(statedText, `${where}.${listField}[${textIndex}]`));
  }
}

function stopOnAListThatIsEmptyOrNoList(list, where) {
  if (!Array.isArray(list) || list.length === 0) throw new AbstractionsFileStop(`${where} must be a list with 1 entry or more`);
}

function stopOnAChangeThatIsNotAllowed(change, index) {
  const where = `changes[${index}]`;
  stopOnAnObjectThatIsNotAllowed(change, CHANGE_KEYS, ["abstractionId"], where);
  const saysWhatHappened = change.kind !== undefined || change.statements !== undefined || change.isReferencedByTheChange === true;
  if (!saysWhatHappened) throw new AbstractionsFileStop(`${where} must hold a "kind" or "statements", or "isReferencedByTheChange": true`);
  if (change.kind !== undefined) stopOnAValueThatIsNotListed(change.kind, CHANGE_KINDS, `${where}.kind`);
  if (change.kindByItsLines !== undefined) stopOnAValueThatIsNotListed(change.kindByItsLines, CHANGE_KINDS, `${where}.kindByItsLines`);
  if (change.limitedTo !== undefined) {
    stopOnAListThatIsEmptyOrNoList(change.limitedTo, `${where}.limitedTo`);
    change.limitedTo.forEach(limit => stopOnAValueThatIsNotListed(limit, Object.values(ChangeLimit), `${where}.limitedTo`));
  }
  if (change.statements !== undefined) {
    stopOnAListThatIsEmptyOrNoList(change.statements, `${where}.statements`);
    change.statements.forEach((statedText, textIndex) => stopOnStatedTextThatIsNotAllowed(statedText, `${where}.statements[${textIndex}]`));
  }
  for (const [mark, form] of Object.entries(MARKS_OF_A_CHANGE)) {
    if (change[mark] !== undefined) stopOnAMarkThatIsNotAllowed(change[mark], form, `${where}.${mark}`);
  }
  if (change.isStatedOnlyInPart === true) stopOnAPartialStatementThatIsNotAllowed(change, where);
}

function stopOnAPartialStatementThatIsNotAllowed(change, where) {
  if (change.kind !== ChangeKind.MODIFIED) {
    throw new AbstractionsFileStop(`${where} holds "isStatedOnlyInPart", which stands only with the kind "${ChangeKind.MODIFIED}"`);
  }
  if (change.statements === undefined) throw new AbstractionsFileStop(`${where} holds "isStatedOnlyInPart", which speaks about a stated line, and no "statements"`);
}

function stopOnTheTextAroundARelationThatIsNotAllowed(around, where) {
  if (!Array.isArray(around)) throw new AbstractionsFileStop(`${where} must be a list`);
  around.forEach((aroundEntry, index) => {
    const entryPath = `${where}[${index}]`;
    stopOnAnObjectThatIsNotAllowed(aroundEntry, [...REQUIRED_AROUND_KEYS, ...OPTIONAL_AROUND_KEYS], REQUIRED_AROUND_KEYS, entryPath);
    Object.keys(aroundEntry).forEach(key => stopOnAKeyWithNoText(aroundEntry, key, entryPath));
  });
}

function stopOnAMessageThatIsNotAllowed({ statement, surroundingBlocks }, where) {
  stopOnStatedTextThatIsNotAllowed(statement, `${where}.statement`);
  if (surroundingBlocks !== undefined) stopOnTheTextAroundARelationThatIsNotAllowed(surroundingBlocks, `${where}.surroundingBlocks`);
}

function stopOnADecisionThatIsNotAllowed(decision, index) {
  const name = isPlainObject(decision) ? readIdOfTheDecision(decision) : undefined;
  const where = `decisions[${index}]${name ? ` (${name})` : ""}`;
  stopOnAnObjectThatIsNotAllowed(decision, DECISION_KEYS, ["statements"], where);
  if ((decision.id === undefined) === (decision.titleAbstractionId === undefined)) throw new AbstractionsFileStop(`${where} must hold either "id" or "titleAbstractionId"`);
  for (const key of ["id", "titleAbstractionId", "enclosingAbstractionId", "label"].filter(textKey => decision[textKey] !== undefined)) stopOnAKeyWithNoText(decision, key, where);
  if (decision.id === "") throw new AbstractionsFileStop(`${where} holds an empty id`);
  const keysOfAPlainDecision = KEYS_ONLY_OF_A_DECISION_WITH_AN_ID.filter(key => decision[key] !== undefined);
  if (decision.titleAbstractionId !== undefined && keysOfAPlainDecision.length) {
    throw new AbstractionsFileStop(`${where} holds ${quoteKeys(keysOfAPlainDecision)}, which only a decision with an "id" holds; the abstraction of its title says both`);
  }
  if (decision.reviewScope !== undefined && decision.reviewScope !== false) stopOnAValueThatIsNotListed(decision.reviewScope, Object.values(ReviewScope), `${where}.reviewScope`);
  stopOnAListThatIsEmptyOrNoList(decision.statements, `${where}.statements`);
  decision.statements.forEach((statedText, textIndex) => stopOnStatedTextThatIsNotAllowed(statedText, `${where}.statements[${textIndex}]`));
}

function stopOnARelationThatIsNotAllowed(relation, index) {
  const where = `relations[${index}]`;
  stopOnAnObjectThatIsNotAllowed(relation, [...RELATION_KEYS, ...OPTIONAL_RELATION_KEYS], RELATION_KEYS, where);
  stopOnAValueThatIsNotListed(relation.kind, RELATION_KINDS, `${where}.kind`);
  stopOnAMessageThatIsNotAllowed(relation, where);
}

function stopOnASourceThatIsNotAllowed(source, index) {
  const where = `sources[${index}]`;
  stopOnAnObjectThatIsNotAllowed(source, SOURCE_FILE_KEYS, ["path"], where);
  stopOnAKeyWithNoText(source, "path", where);
}

function stopOnAFileThatIsNotAllowed(json) {
  stopOnAnObjectThatIsNotAllowed(json, ABSTRACTIONS_FILE_KEYS, ABSTRACTIONS_FILE_KEYS, "the abstractions file");
  if (json.version !== ABSTRACTIONS_FILE_VERSION) {
    const changes = json.version === OLD_VERSION_THAT_A_PERSON_CAN_CHANGE ? `; ${CHANGES_FROM_THE_OLD_VERSION}` : "";
    throw new AbstractionsFileStop(`the abstractions file has the version ${JSON.stringify(json.version)}, and this step reads only the version ${ABSTRACTIONS_FILE_VERSION}${changes}`);
  }
  stopOnAKeyWithNoText(json, "sourceRoot", "the abstractions file");
  for (const listKey of ["sources", "abstractions", "decisions", "changes", "relations"]) {
    if (!Array.isArray(json[listKey])) throw new AbstractionsFileStop(`the key "${listKey}" of the abstractions file must be a list`);
  }
  json.sources.forEach(stopOnASourceThatIsNotAllowed);
  json.abstractions.forEach(stopOnAnAbstractionThatIsNotAllowed);
  json.decisions.forEach(stopOnADecisionThatIsNotAllowed);
  json.changes.forEach(stopOnAChangeThatIsNotAllowed);
  json.relations.forEach(stopOnARelationThatIsNotAllowed);
}

const WAY_OUT_OF_A_PLAIN_DECISION = "write the rule as an abstraction with the sentence as its name, and a decision that has it as its title";

function stopOnIdsThatStandTwice(abstractions, decisions) {
  const seenIds = new Set();
  for (const { id } of [...abstractions, ...decisions.filter(decision => decision.id !== undefined)]) {
    if (seenIds.has(id)) throw new AbstractionsFileStop(`the id "${id}" stands 2 times; the abstractions and the decisions share 1 space of ids`);
    seenIds.add(id);
  }
}

function stopOnATitleThatIsNotInTheFileOrStandsTwice(abstractions, decisions) {
  const abstractionIds = new Set(abstractions.map(abstraction => abstraction.id));
  const titleIds = new Set();
  decisions.forEach(({ titleAbstractionId }, index) => {
    if (titleAbstractionId === undefined) return;
    if (!abstractionIds.has(titleAbstractionId)) throw new AbstractionsFileStop(`decisions[${index}] has the title "${titleAbstractionId}", which is no abstraction of the file`);
    if (titleIds.has(titleAbstractionId)) {
      throw new AbstractionsFileStop(`decisions[${index}] is the second decision with the title "${titleAbstractionId}"; leave the first one with the title, and give the second an "id" and the title as its "enclosingAbstractionId"`);
    }
    titleIds.add(titleAbstractionId);
  });
}

function stopOnAnEnclosingAbstractionThatIsNotInTheFile(enclosed, abstractionsByIdMap, plainDecisionIds) {
  for (const { id, enclosingAbstractionId } of enclosed) {
    if (enclosingAbstractionId === undefined || abstractionsByIdMap.has(enclosingAbstractionId)) continue;
    if (plainDecisionIds.has(enclosingAbstractionId)) {
      throw new AbstractionsFileStop(`"${id}" has the enclosing abstraction "${enclosingAbstractionId}", which is a decision with no name of its own: ${WAY_OUT_OF_A_PLAIN_DECISION}`);
    }
    throw new AbstractionsFileStop(`"${id}" has the enclosing abstraction "${enclosingAbstractionId}", which is no abstraction of the file`);
  }
}

function stopOnACycleOfEnclosingAbstractions(abstractionsByIdMap) {
  for (const abstraction of abstractionsByIdMap.values()) {
    const visitedIds = new Set();
    for (let current = abstraction; current !== undefined; current = abstractionsByIdMap.get(current.enclosingAbstractionId)) {
      if (visitedIds.has(current.id)) throw new AbstractionsFileStop(`the enclosing abstractions of "${abstraction.id}" form a cycle through "${current.id}"`);
      visitedIds.add(current.id);
    }
  }
}

function stopOnEnclosingAbstractionsThatBreakTheForm(abstractions, decisions, plainDecisionIds) {
  const abstractionsByIdMap = new Map(abstractions.map(abstraction => [abstraction.id, abstraction]));
  const plainDecisions = decisions.filter(decision => decision.id !== undefined);
  stopOnAnEnclosingAbstractionThatIsNotInTheFile([...abstractions, ...plainDecisions], abstractionsByIdMap, plainDecisionIds);
  stopOnACycleOfEnclosingAbstractions(abstractionsByIdMap);
}

function stopOnAnEndThatIsNotInTheFile(messages, listKey, ids) {
  messages.forEach(({ fromId, toId }, index) => {
    for (const endId of [fromId, toId]) {
      if (!ids.has(endId)) throw new AbstractionsFileStop(`${listKey}[${index}] has the end "${endId}", which is no abstraction or decision of the file`);
    }
  });
}

function stopOnAChangeThatPointsNowhereOrStandsTwice(changes, abstractions, plainDecisionIds) {
  const ids = new Set(abstractions.map(abstraction => abstraction.id));
  const changedIds = new Set();
  changes.forEach(({ abstractionId }, index) => {
    if (plainDecisionIds.has(abstractionId)) throw new AbstractionsFileStop(`changes[${index}] has the id "${abstractionId}", which is a decision with no name of its own: ${WAY_OUT_OF_A_PLAIN_DECISION}`);
    if (!ids.has(abstractionId)) throw new AbstractionsFileStop(`changes[${index}] has the id "${abstractionId}", which is no abstraction of the file`);
    if (changedIds.has(abstractionId)) throw new AbstractionsFileStop(`the id "${abstractionId}" stands on 2 changes`);
    changedIds.add(abstractionId);
  });
}

const PLACE_KEYS_OF_A_FILE = Object.freeze(["place", "namePlace"]);

function createContentWithTheLastLines(value, key) {
  if (PLACE_KEYS_OF_A_FILE.includes(key)) return createPlaceWithItsLastLine(value);
  if (Array.isArray(value)) {
    const entries = value.map(entry => createContentWithTheLastLines(entry, key === "places" ? "place" : undefined));
    return entries.every((entry, index) => entry === value[index]) ? value : entries;
  }
  if (!isPlainObject(value)) return value;

  const completed = Object.entries(value).map(([entryKey, entry]) => [entryKey, createContentWithTheLastLines(entry, entryKey)]);
  return completed.every(([entryKey, entry]) => entry === value[entryKey]) ? value : Object.fromEntries(completed);
}

export function createAbstractionsFileInItsForm(json) {
  stopOnAFileThatIsNotAllowed(json);
  const plainDecisionIds = new Set(json.decisions.map(decision => decision.id).filter(id => id !== undefined));
  stopOnIdsThatStandTwice(json.abstractions, json.decisions);
  stopOnATitleThatIsNotInTheFileOrStandsTwice(json.abstractions, json.decisions);
  stopOnAChangeThatPointsNowhereOrStandsTwice(json.changes, json.abstractions, plainDecisionIds);
  stopOnEnclosingAbstractionsThatBreakTheForm(json.abstractions, json.decisions, plainDecisionIds);
  stopOnAnEndThatIsNotInTheFile(json.relations, "relations", new Set([...json.abstractions.map(abstraction => abstraction.id), ...plainDecisionIds]));
  return createContentWithTheLastLines(json);
}
