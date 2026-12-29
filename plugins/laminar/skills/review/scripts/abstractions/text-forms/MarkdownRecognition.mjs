export const LIST_MARKER_PATTERN = /^[ \t]*(?:[-*+]|\d{1,9}[.)])[ \t]+(?=\S)/;

export const TABLE_SEPARATOR_PATTERN = /^[ \t]*\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/;

const CELL_MARK = "|";

export const holdsACellMark = line => line !== undefined && line.includes(CELL_MARK);

export const startsATableWithoutOuterPipes = (lines, lineIndex) =>
  holdsACellMark(lines[lineIndex]) && holdsACellMark(lines[lineIndex + 1]) && TABLE_SEPARATOR_PATTERN.test(lines[lineIndex + 1]);
