import { collapseWhitespace } from "../abstractions/StatedLines.mjs";
import { readFieldValue } from "./AbstractionFields.mjs";

const COLUMN_SEPARATOR = " | ";

const ANSWER_MARK = "answers";

const TEXT_BELOW_ITS_LABEL = "innerPart";

const STATEMENTS_FIELD = "statements";

const NUMBERS_ALONE = "chosenNumbers";

const LINE_KEYS_BY_NUMBERED_FIELD_MAP = Object.freeze({
  statements: Object.freeze(["text"]),
  textsInside: Object.freeze(["text"]),
  textsOfTheDecider: Object.freeze(["text"]),
  users: Object.freeze(["name", "statedAs"]),
  calls: Object.freeze(["text", "inside", "saidOfIt"]),
  textsOnTheSides: Object.freeze(["text"]),
  innerAbstractions: Object.freeze(["name", "sourceWord", "visiblePart"]),
  "innerAbstractions.name": Object.freeze(["name"]),
  publicMethods: Object.freeze(["name", "sourceWord", "visiblePart"]),
  publicFields: Object.freeze(["name", "sourceWord", "visiblePart"]),
  otherDecisions: Object.freeze(["path", "decision"]),
  writers: Object.freeze(["name", "statedAs", "asks"]),
  writersUnderTheirHeadings: Object.freeze(["name", "statedAs", "saidOfIt"]),
  owners: Object.freeze(["name", "statedAs"]),
  checkingTexts: Object.freeze(["text"]),
  columns: Object.freeze(["name"]),
  rows: Object.freeze(["cells"]),
  items: Object.freeze(["text", "level"]),
  sentences: Object.freeze(["text"]),
  names: Object.freeze(["name"]),
  namesBeside: Object.freeze(["name"]),
  innerParts: Object.freeze(["line"]),
  textsOnTheData: Object.freeze(["text"]),
  possibleKeepers: Object.freeze(["name"]),
});

const LABEL_BY_FIELD_MAP = Object.freeze({
  namesTheSubject: "Is a heading",
  "enclosing.name": "Enclosing abstraction",
  "innerAbstractions.name": "Inner abstractions",
  sourceName: "Source",
  writersUnderTheirHeadings: "Writers",
  namesBeside: "Names",
  innerPart: "Inner abstraction",
  innerParts: "Inner abstractions",
  decider: "Who",
  pathOfTheDecider: "Path of Who",
  textsOfTheDecider: "Texts of Who",
  chosenNumbers: "Numbers",
  textsOnTheSides: "Texts on Name and Calls",
  sentenceAfterTheDecision: "Sentence after Decision",
  textsOnTheData: "Texts",
  possibleKeepers: "Abstractions",
});

const formatWords = fieldName => fieldName.replace(/[A-Z]/g, capital => ` ${capital.toLowerCase()}`);

function formatLabel(fieldName) {
  const words = formatWords(fieldName);
  return LABEL_BY_FIELD_MAP[fieldName] ?? `${words[0].toUpperCase()}${words.slice(1)}`;
}

function formatValue(value) {
  if (typeof value === "boolean") return value ? "yes" : "no";
  if (Array.isArray(value)) return value.length === 0 ? "none" : value.join(", ");
  return collapseWhitespace(String(value));
}

const LIST_NUMBER_PATTERN = /(?:^|\s)\p{Nd}+[.:)](?=\s)/u;

const formatLeadText = (seen, text) => (seen === STATEMENTS_FIELD && LIST_NUMBER_PATTERN.test(text) ? `"${text}"` : text);

const formatColumn = (name, value) => `${formatWords(name)}: ${formatValue(value)}`;

const isAnAnswer = seen => seen.startsWith(`${ANSWER_MARK}.`);

function readSeenAnswer(seen, answers, steps) {
  const [, stepName, answerField] = seen.split(".");
  return { answerField, value: answers[stepName]?.[answerField], form: steps[stepName].answer[answerField] };
}

function findFieldThatTakesTheAnswer(step, { form }) {
  if (step.about !== undefined) return undefined;

  const hasOneItemPerNumber = form.eachOnce !== undefined && form.item[form.eachOnce.field].type === "number";
  if (!hasOneItemPerNumber) return undefined;
  return step.sees.find(seen => !isAnAnswer(seen) && seen.split(".")[0] === form.eachOnce.of);
}

function listColumnsOfTheNumber(number, { value, form }) {
  const numberKey = form.eachOnce.field;
  const item = value.find(each => each[numberKey] === number);
  return Object.entries(item).filter(([name]) => name !== numberKey).map(([name, itemValue]) => formatColumn(name, itemValue));
}

function createNumberedLine(seen, line, previousLine, answersOnTheLines) {
  const [leadKey, ...columnKeys] = LINE_KEYS_BY_NUMBERED_FIELD_MAP[seen];
  const leadTexts = line[leadKey] === undefined ? [] : [formatLeadText(seen, line[leadKey])];
  const columns = columnKeys.filter(key => line[key] !== undefined).map(key => formatColumn(key, line[key]));
  const answerColumns = answersOnTheLines.flatMap(answer => listColumnsOfTheNumber(line.number, answer));
  const numberedLine = `${line.number}. ${[...leadTexts, ...columns, ...answerColumns].join(COLUMN_SEPARATOR)}`;
  const isUnderTheSameHeading = line.headingPath === previousLine?.headingPath;
  return line.headingPath === undefined || isUnderTheSameHeading ? numberedLine : `${formatLabel("headingPath")}: ${formatValue(line.headingPath)}\n${numberedLine}`;
}

function listLinesOfTheField(seen, fields, answersOnTheLines) {
  const value = readFieldValue(fields, seen);
  if (value === undefined) return [];
  if (!Array.isArray(value)) return [`${formatLabel(seen)}: ${formatValue(value)}`];
  if (value.length === 0) return [];
  if (seen === NUMBERS_ALONE) return [`${formatLabel(seen)}: ${formatValue(value.map(({ number }) => number))}`];
  if (seen === TEXT_BELOW_ITS_LABEL) return [`${formatLabel(seen)}:`, ...value];
  return [`${formatLabel(seen)}:`, ...value.map((line, index) => createNumberedLine(seen, line, value[index - 1], answersOnTheLines))];
}

function listLinesOfTheAnswer({ answerField, value, form }) {
  if (value === undefined) return [];

  const label = formatLabel(answerField);
  if (form.type !== "list" || value.length === 0) return [`${label}: ${formatValue(value)}`];

  const itemLines = value.map(item => Object.entries(item).map(([name, itemValue]) => formatColumn(name, itemValue)).join(COLUMN_SEPARATOR));
  return [`${label}:`, ...itemLines];
}

function listPlacedAnswers(step, answers, steps) {
  return step.sees.flatMap((seen, position) => {
    if (!isAnAnswer(seen)) return [];

    const answer = readSeenAnswer(seen, answers, steps);
    if (answer.value === undefined) return [];
    return [{ ...answer, position, takenBy: findFieldThatTakesTheAnswer(step, answer) }];
  });
}

function createBlockOfTheField(seen, position, fields, placedAnswers) {
  const answersOnTheLines = placedAnswers.filter(answer => answer.takenBy === seen);
  const lastPosition = Math.max(position, ...answersOnTheLines.map(answer => answer.position));
  return { position: lastPosition, lines: listLinesOfTheField(seen, fields, answersOnTheLines) };
}

function listTextLines(step, fields, answers, steps) {
  const placedAnswers = listPlacedAnswers(step, answers, steps);
  const fieldBlocks = step.sees.flatMap((seen, position) => (isAnAnswer(seen) ? [] : [createBlockOfTheField(seen, position, fields, placedAnswers)]));
  const answerBlocks = placedAnswers
    .filter(answer => answer.takenBy === undefined)
    .map(answer => ({ position: answer.position, lines: listLinesOfTheAnswer(answer) }));
  return [...fieldBlocks, ...answerBlocks].sort((left, right) => left.position - right.position).flatMap(block => block.lines);
}

export function formatMessage(step, fields, answers, steps) {
  const textLines = listTextLines(step, fields, answers, steps);
  return `${textLines.join("\n")}\n`;
}
