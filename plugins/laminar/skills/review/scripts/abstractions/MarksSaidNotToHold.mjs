import { FIELDS_OF_A_MARK, LISTS_OF_STATED_TEXTS, MARKS_OF_A_STATED_TEXT, PARTS_OF_AN_ABSTRACTION, STATED_TEXT_FIELDS } from "./Abstraction.mjs";
import { MARKS_OF_A_CHANGE } from "./AbstractionChange.mjs";

const createObjectWithoutTheSaidNos = (object, isAMark) => Object.fromEntries(Object.entries(object).filter(([key, value]) => !(isAMark(key) && value === false)));

const createStatedTextWithoutItsSaidNos = statedText => createObjectWithoutTheSaidNos(statedText, key => MARKS_OF_A_STATED_TEXT.includes(key));

function createAbstractionWithoutItsSaidNos(abstraction) {
  const keptEntries = Object.entries(abstraction).flatMap(([key, value]) => {
    if (Object.hasOwn(FIELDS_OF_A_MARK, key)) return value === false ? [] : [[key, value]];
    if (STATED_TEXT_FIELDS.includes(key)) return [[key, createStatedTextWithoutItsSaidNos(value)]];
    if (LISTS_OF_STATED_TEXTS.includes(key)) return [[key, value.map(createStatedTextWithoutItsSaidNos)]];
    if (!Object.hasOwn(PARTS_OF_AN_ABSTRACTION, key)) return [[key, value]];

    const keptPart = createObjectWithoutTheSaidNos(value, () => true);
    return Object.keys(keptPart).length === 0 ? [] : [[key, keptPart]];
  });
  return Object.fromEntries(keptEntries);
}

function createChangeWithoutItsSaidNos(change) {
  const keptChange = createObjectWithoutTheSaidNos(change, key => Object.hasOwn(MARKS_OF_A_CHANGE, key));
  return keptChange.statements === undefined ? keptChange : { ...keptChange, statements: keptChange.statements.map(createStatedTextWithoutItsSaidNos) };
}

function createDecisionWithoutItsSaidNos(decision) {
  const keptDecision = createObjectWithoutTheSaidNos(decision, key => Object.hasOwn(FIELDS_OF_A_MARK, key));
  return { ...keptDecision, statements: keptDecision.statements.map(createStatedTextWithoutItsSaidNos) };
}

export const createAbstractionsFileWithoutTheSaidNos = abstractionsFile => ({
  ...abstractionsFile,
  abstractions: abstractionsFile.abstractions.map(createAbstractionWithoutItsSaidNos),
  decisions: abstractionsFile.decisions.map(createDecisionWithoutItsSaidNos),
  changes: abstractionsFile.changes.map(createChangeWithoutItsSaidNos),
});
