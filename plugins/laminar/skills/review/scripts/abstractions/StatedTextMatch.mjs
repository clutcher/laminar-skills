const LINK_PATTERN = /\[([^\]]*)\]\([^)]*\)/g;

const MARKS_THAT_VANISH_PATTERN = /[*_`~]/g;

const MARKS_THAT_SEPARATE_PATTERN = /[|#>]/g;

const LINE_BREAK_MARKS_PATTERN = /<br\s*\/?>|\\n/gi;

const WHITESPACE_PATTERN = /\s+/g;

const ESCAPED_PIPE_PATTERN = /\\\|/g;

const CELL_SEPARATOR_PATTERN = /(?<!\\)\|/;

const ONLY_UNDERSCORES_PATTERN = /^_+$/;

const TABLE_ROW_PATTERN = /^\s*(?:>\s?)*\|/;

export const normalizeStatedText = text =>
  text
    .replace(LINE_BREAK_MARKS_PATTERN, " ")
    .replace(ESCAPED_PIPE_PATTERN, "|")
    .replace(LINK_PATTERN, "$1")
    .replace(MARKS_THAT_VANISH_PATTERN, "")
    .replace(MARKS_THAT_SEPARATE_PATTERN, " ")
    .replace(WHITESPACE_PATTERN, " ")
    .trim()
    .toLowerCase();

const isTheWholeSource = ({ fromLine }) => fromLine === undefined;

export function haveACommonLine(firstPlace, secondPlace) {
  if (firstPlace.source !== secondPlace.source) return false;
  if (isTheWholeSource(firstPlace) || isTheWholeSource(secondPlace)) return true;
  return firstPlace.fromLine <= secondPlace.toLine && secondPlace.fromLine <= firstPlace.toLine;
}

const isAValidRange = (place, lineCount) => Number.isInteger(place.fromLine) && Number.isInteger(place.toLine) && place.fromLine >= 1 && place.fromLine <= place.toLine && place.toLine <= lineCount;

export function readLinesOfThePlace(sourceLines, place) {
  if (isTheWholeSource(place)) return sourceLines;
  if (!isAValidRange(place, sourceLines.length)) return undefined;
  return sourceLines.slice(place.fromLine - 1, place.toLine);
}

function findCellThatHoldsTheText(cells, text) {
  const cellOfTheTextAlone = cells.indexOf(text);
  return cellOfTheTextAlone === -1 ? cells.findIndex(cell => cell.includes(text)) : cellOfTheTextAlone;
}

export function findPositionInThePlace(text, sourceLines, place) {
  const lines = readLinesOfThePlace(sourceLines, place);
  if (lines === undefined) return 0;

  const cells = (TABLE_ROW_PATTERN.test(lines[0]) ? lines[0].split(CELL_SEPARATOR_PATTERN) : [lines.join(" ")]).map(normalizeStatedText);
  const normalizedText = normalizeStatedText(text);
  const cellIndex = findCellThatHoldsTheText(cells, normalizedText);
  if (cellIndex === -1) return 0;

  const lengthOfTheCellsBefore = cells.slice(0, cellIndex).reduce((length, cell) => length + cell.length + 1, 0);
  return lengthOfTheCellsBefore + cells[cellIndex].indexOf(normalizedText);
}

function listColumnTexts(lines) {
  if (!lines.every(line => TABLE_ROW_PATTERN.test(line))) return [];
  const cellsByLine = lines.map(line => line.split(CELL_SEPARATOR_PATTERN));
  return cellsByLine[0].map((firstCell, column) => cellsByLine.map(cells => cells[column] ?? "").join(" "));
}

export function isStatedInTheLines(text, sourceLines, place) {
  const linesOfThePlace = readLinesOfThePlace(sourceLines, place);
  if (linesOfThePlace === undefined) return false;
  if (ONLY_UNDERSCORES_PATTERN.test(text)) return linesOfThePlace.some(line => line.includes(text));

  const normalizedText = normalizeStatedText(text);
  if (normalizedText === "") return false;

  const statingTexts = [linesOfThePlace.join(" "), ...listColumnTexts(linesOfThePlace)];
  return statingTexts.some(statingText => normalizeStatedText(statingText).includes(normalizedText));
}
