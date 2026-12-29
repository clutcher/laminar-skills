import { MARKS_OF_CODE_AND_BOLD_PATTERN } from "../../../abstractions/NameMarks.mjs";
import { createEndpointName, isALocation, isAMethod } from "../EndpointName.mjs";
import { countIndent } from "../StatedParts.mjs";
import { LIST_MARKER_PATTERN } from "../../../abstractions/text-forms/MarkdownRecognition.mjs";

const QUOTE_MARKS_PATTERN = /^\s*(?:>\s?)+/;

const BOLD_OR_CODE_AT_THE_START = /^(\*\*|__|`)(.+?)\1/;

const TEXT_BEFORE_A_SEPARATOR = /^(.+?)(?::(?=\s|$)|\s[-–—](?=\s))/;

const SEPARATOR_AT_THE_START = /^\s*[:\-–—](?=\s|$)\s*/;

const CUT_SPAN_MARKS = ["`", '"'];

const BRACKET_PAIRS = [["(", ")"], ["[", "]"]];

const HOLDS_A_LETTER = /\p{L}/u;

const ONLY_NUMBERS_PATTERN = /^(?:\p{L}+\s)?[(#]?(?:\p{Nd}+(?:\.\p{Nd}+)*\p{L}?|\p{L})[).]?$/u;

const SENTENCE_END_PATTERN = /[.!?]["'”’)\]*_]*$/;

const ONLY_CODE_SPANS_PATTERN = /^`[^`]+`(?:(?:\s*,\s*(?:and\s+)?|\s+and\s+)`[^`]+`)+$/i;

const CODE_SPAN_PATTERN = /`([^`]+)`/g;

const FEWEST_WORDS_ABOUT_A_CELL_NAME = 3;

const CELL_SEPARATOR = /(?<!\\)\|/;

const ESCAPED_SEPARATOR = /\\\|/g;

const LINK_PATTERN = /\[([^\]]*)\]\([^)]*\)/g;


const BOLD_SPAN_PATTERN = /(\*\*|__)(?=\S)(.+?)\1/g;

const removeQuoteMarks = line => line.replace(QUOTE_MARKS_PATTERN, "");

export const removeNameMarks = text => text.replace(LINK_PATTERN, "$1").replace(MARKS_OF_CODE_AND_BOLD_PATTERN, "").replace(/\s+/g, " ").trim();

export const listCleanLines = (sourceLines, fromLine, toLine) =>
  sourceLines
    .slice(fromLine - 1, toLine)
    .map((text, index) => ({ text: removeQuoteMarks(text).trim(), line: fromLine + index }))
    .filter(({ text }) => text !== "");

const createNameOfTheStatedName = statedName => removeNameMarks(statedName).replace(/:$/, "").trim();

export const listBoldNames = text => [...text.matchAll(BOLD_SPAN_PATTERN)].map(match => createNameOfTheStatedName(match[2]));

export const listCodeNames = text => [...text.matchAll(CODE_SPAN_PATTERN)].map(match => match[1].trim());

const onlyNumbersTheItem = name => ONLY_NUMBERS_PATTERN.test(name);

function splitAtTheFirstSeparator(text) {
  const marked = BOLD_OR_CODE_AT_THE_START.exec(text);
  const separated = marked === null ? TEXT_BEFORE_A_SEPARATOR.exec(text) : null;
  const match = marked ?? separated;
  if (match === null) return undefined;

  const statedName = marked === null ? match[1] : match[2];
  const name = createNameOfTheStatedName(statedName);
  const afterTheName = text.slice(match[0].length);
  const rest = afterTheName.replace(SEPARATOR_AT_THE_START, "").trim();
  const isSeparated = marked === null || statedName.endsWith(":") || SEPARATOR_AT_THE_START.test(afterTheName);
  return name === "" ? undefined : { name, rest, statedName, isSeparated };
}

function joinTheNumberWithItsTitle(text, { rest }, title) {
  const statedName = `${text.slice(0, text.length - rest.length)}${title.statedName}`;
  return { ...title, name: createNameOfTheStatedName(statedName), statedName };
}

function splitTheNameOfTheItem(firstLineText, wholeText) {
  const split = splitAtTheFirstSeparator(firstLineText);
  if (split === undefined || !split.isSeparated || !onlyNumbersTheItem(split.name) || split.rest === "") return split;

  const title = splitAtTheFirstSeparator(split.rest);
  if (title !== undefined && title.isSeparated) return joinTheNumberWithItsTitle(firstLineText, split, title);
  return SENTENCE_END_PATTERN.test(wholeText) ? split : undefined;
}

function createItem(sourceLines, { place }, level) {
  const [first, ...later] = listCleanLines(sourceLines, place.fromLine, place.toLine);
  const lines = [{ ...first, text: first.text.replace(LIST_MARKER_PATTERN, "") }, ...later];
  const text = lines.map(line => line.text).join(" ");
  const split = splitTheNameOfTheItem(lines[0].text, text);
  const restLines = split === undefined ? [] : [{ ...lines[0], text: split.rest }, ...later].filter(line => line.text !== "");
  return {
    text,
    level,
    fromLine: place.fromLine,
    toLine: place.toLine,
    name: split?.name ?? removeNameMarks(text),
    hasASeparatedName: split !== undefined,
    lines,
    restLines,
  };
}

export function createList(sourceLines, parts) {
  const openIndents = [];
  const items = parts.map(part => {
    const indent = countIndent(removeQuoteMarks(sourceLines[part.place.fromLine - 1]));
    while (openIndents.length > 0 && openIndents[openIndents.length - 1] >= indent) openIndents.pop();
    openIndents.push(indent);
    return createItem(sourceLines, part, openIndents.length);
  });
  return { fromLine: items[0].fromLine, toLine: items[items.length - 1].toLine, items };
}

export function splitIntoCells(line) {
  const cells = removeQuoteMarks(line).trim().split(CELL_SEPARATOR);
  const fromIndex = cells[0] === "" ? 1 : 0;
  const toIndex = cells[cells.length - 1] === "" ? cells.length - 1 : cells.length;
  return cells.slice(fromIndex, toIndex).map(cell => cell.replace(ESCAPED_SEPARATOR, "|").trim());
}

function createRow(cells, line) {
  return { fromLine: line, toLine: line, cells: joinTheMethodWithItsPath(cells).map(text => (text === "" ? [] : [{ text, line }])) };
}

function joinTheMethodWithItsPath(cells) {
  const texts = cells.map(removeNameMarks);
  const methodIndex = texts.findIndex(isAMethod);
  const pathIndex = texts.findIndex(isALocation);
  if (methodIndex < 0 || pathIndex < 0) return cells;
  return cells.with(Math.min(methodIndex, pathIndex), createEndpointName(texts[methodIndex], texts[pathIndex]));
}

function continueTheRow(row, continuation) {
  row.toLine = continuation.toLine;
  continuation.cells.forEach((fragments, index) => {
    row.cells[index] = [...(row.cells[index] ?? []), ...fragments];
  });
}

export const readCellText = fragments => (fragments ?? []).map(fragment => fragment.text).join(" ");

const countTheMark = (text, mark) => text.split(mark).length - 1;

const cutsASpan = text =>
  CUT_SPAN_MARKS.some(mark => countTheMark(text, mark) % 2 !== 0) || BRACKET_PAIRS.some(([open, close]) => countTheMark(text, open) !== countTheMark(text, close));

const saysWordsAboutAName = text => text.split(/\s+/).filter(word => HOLDS_A_LETTER.test(word)).length >= FEWEST_WORDS_ABOUT_A_CELL_NAME;

function splitTheNameOfACell(fragments) {
  const [first, ...later] = fragments;
  const split = first === undefined ? undefined : splitTheNameOfTheItem(first.text, readCellText(fragments));
  if (split === undefined || !split.isSeparated || !HOLDS_A_LETTER.test(split.name) || onlyNumbersTheItem(split.name)) return undefined;
  if (split.statedName.endsWith(" :") || cutsASpan(split.statedName)) return undefined;

  const restFragments = [{ ...first, text: split.rest }, ...later].filter(fragment => fragment.text !== "");
  return saysWordsAboutAName(readCellText(restFragments)) ? { name: split.name, restFragments } : undefined;
}

function listNamesOfTheCell(cellText, name) {
  if (ONLY_CODE_SPANS_PATTERN.test(cellText)) return listCodeNames(cellText);
  return name === "" ? [] : [name];
}

export function readNameCell(fragments = []) {
  const split = splitTheNameOfACell(fragments);
  const nameFragments = split === undefined ? fragments : fragments.slice(0, 1);
  const cellText = readCellText(fragments);
  const text = split?.name ?? removeNameMarks(cellText);
  return {
    text,
    names: listNamesOfTheCell(cellText.trim(), text),
    fromLine: nameFragments[0]?.line,
    toLine: nameFragments[nameFragments.length - 1]?.line,
    restFragments: split?.restFragments ?? [],
  };
}

export const readNameOfTheRow = line => removeNameMarks(splitIntoCells(line)[0] ?? "");

export const startsARow = (sourceLines, part) => splitIntoCells(sourceLines[part.place.fromLine - 1])[0] !== "";

export function createTable(sourceLines, parts, headerPart) {
  const partsWithTheHeader = headerPart === undefined ? parts : [headerPart, ...parts];
  const [header, ...others] = partsWithTheHeader.map(part => createRow(splitIntoCells(sourceLines[part.place.fromLine - 1]), part.place.fromLine));
  const rows = [];
  for (const row of others) {
    if (rows.length > 0 && row.cells[0]?.length === 0) continueTheRow(rows[rows.length - 1], row);
    else rows.push(row);
  }
  return {
    fromLine: parts[0].place.fromLine,
    headerLine: header.fromLine,
    toLine: parts[parts.length - 1].place.toLine,
    columns: header.cells.map(readCellText),
    rows,
  };
}
