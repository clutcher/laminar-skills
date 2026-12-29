const ABSTRACTIONS_HEADING = "Abstractions";

const RELATIONS_HEADING = "Relations";

const ABSTRACTION_COLUMNS = Object.freeze(["Id", "Name", "Lines", "Enclosing abstraction", "Decision"]);

const RETIRED_ABSTRACTION_COLUMNS = Object.freeze(["Parent"]);

const RELATION_COLUMNS = Object.freeze(["Relation", "From", "To", "Lines", "Text"]);

const CHECKING_TEXT_TABLE = Object.freeze({
  headingName: "Checking texts",
  columns: Object.freeze(["Lines", "Text"]),
  createRow: ([lines, text], where) => ({ lineRanges: parseExpectedLinesColumn(lines, where), text }),
});

const POSSIBLE_PAIR_TABLE = Object.freeze({
  headingName: "Possible pairs",
  columns: Object.freeze(["First", "Second", "Difference"]),
  createRow: ([firstId, secondId, difference]) => ({ ids: [removeCodeSpan(firstId), removeCodeSpan(secondId)], difference }),
});

const NOT_READ_TABLE = Object.freeze({
  headingName: "Not read",
  columns: Object.freeze(["Lines", "Form", "Reason"]),
  createRow: ([lines, form, reason], where) => ({ lineRanges: parseExpectedLinesColumn(lines, where), form, reason }),
});

const CELL_SEPARATOR_PATTERN = /(?<!\\)\|/;

const ESCAPED_BAR_PATTERN = /\\\|/g;

const CODE_SPAN_PATTERN = /^`(.*)`$/;

const SEPARATOR_ROW_PATTERN = /^\|?(\s*:?-+:?\s*\|)+\s*:?-*:?\s*$/;

const LINE_RANGE_PATTERN = /^(\d+)(?:-(\d+))?$/;

const LINE_LIST_SEPARATOR = ", ";

export class ExpectedAbstractionsStop extends Error {}

const splitRowIntoCells = row => {
  const cells = row.split(CELL_SEPARATOR_PATTERN).map(cell => cell.replace(ESCAPED_BAR_PATTERN, "|").trim());
  return cells.slice(1, cells.length - 1);
};

const removeCodeSpan = cell => {
  const match = CODE_SPAN_PATTERN.exec(cell);
  return match === null ? cell : match[1];
};

export function parseExpectedLinesColumn(cell, where) {
  if (cell.trim() === "") return [];
  return cell.split(LINE_LIST_SEPARATOR).map(part => {
    const match = LINE_RANGE_PATTERN.exec(part.trim());
    if (match === null) throw new ExpectedAbstractionsStop(`${where}: the Lines cell "${cell}" holds "${part}", and the form is single lines and ranges joined by ", "`);
    const fromLine = Number(match[1]);
    const toLine = match[2] === undefined ? fromLine : Number(match[2]);
    if (toLine < fromLine) throw new ExpectedAbstractionsStop(`${where}: the range "${part}" ends before it starts`);
    return { fromLine, toLine };
  });
}

function listRowsUnderHeading(markdownLines, headingName) {
  const headingIndex = markdownLines.findIndex(line => line.trim() === `## ${headingName}`);
  if (headingIndex === -1) throw new ExpectedAbstractionsStop(`the file has no "## ${headingName}" heading`);
  const rows = [];
  for (let index = headingIndex + 1; index < markdownLines.length; index++) {
    const line = markdownLines[index].trim();
    if (line.startsWith("## ")) break;
    if (line.startsWith("|") && !SEPARATOR_ROW_PATTERN.test(line)) rows.push({ cells: splitRowIntoCells(line), lineNumber: index + 1 });
  }
  return rows;
}

function stopOnARetiredColumn(headerRow, headingName) {
  const retiredColumn = headerRow?.cells.find(cell => RETIRED_ABSTRACTION_COLUMNS.includes(cell));
  if (retiredColumn !== undefined) {
    throw new ExpectedAbstractionsStop(`the table under "## ${headingName}" holds the retired column ${retiredColumn}; write the column Enclosing abstraction in its place`);
  }
}

function stopOnAHeaderThatDiffers(headerRow, columns, headingName) {
  if (headerRow === undefined || columns.some((column, index) => headerRow.cells[index] !== column)) {
    throw new ExpectedAbstractionsStop(`the table under "## ${headingName}" must start with the columns ${columns.join(", ")}`);
  }
}

const holdsTheHeading = (markdownLines, headingName) => markdownLines.some(line => line.trim() === `## ${headingName}`);

function listRowsOfTheOptionalTable(markdownLines, { headingName, columns, createRow }) {
  if (!holdsTheHeading(markdownLines, headingName)) return [];
  const [header, ...rows] = listRowsUnderHeading(markdownLines, headingName);
  stopOnAHeaderThatDiffers(header, columns, headingName);
  return rows.map(({ cells, lineNumber }) => {
    const where = `expected-abstractions.md line ${lineNumber}`;
    if (cells.length !== columns.length) throw new ExpectedAbstractionsStop(`${where}: a row under "## ${headingName}" holds ${columns.length} cells, and this one holds ${cells.length}`);
    return createRow(cells, where);
  });
}

function createExpectedAbstraction({ cells, lineNumber }) {
  const where = `expected-abstractions.md line ${lineNumber}`;
  if (cells.length !== ABSTRACTION_COLUMNS.length) throw new ExpectedAbstractionsStop(`${where}: an abstraction row holds ${ABSTRACTION_COLUMNS.length} cells, and this one holds ${cells.length}`);
  const [id, name, lines, enclosingAbstractionCell, decision] = cells;
  return {
    id: removeCodeSpan(id),
    name,
    lineRanges: parseExpectedLinesColumn(lines, where),
    enclosingAbstractionId: enclosingAbstractionCell === "" ? undefined : removeCodeSpan(enclosingAbstractionCell),
    decision: decision === "" ? undefined : decision,
  };
}

function createExpectedRelation({ cells, lineNumber }) {
  const where = `expected-abstractions.md line ${lineNumber}`;
  if (cells.length !== RELATION_COLUMNS.length) throw new ExpectedAbstractionsStop(`${where}: a relation row holds ${RELATION_COLUMNS.length} cells, and this one holds ${cells.length}`);
  const [relation, fromId, toId, lines, text] = cells;
  return { kind: relation, fromId: removeCodeSpan(fromId), toId: removeCodeSpan(toId), lineRanges: parseExpectedLinesColumn(lines, where), text };
}

export function parseExpectedAbstractionsMarkdown(markdownText) {
  const markdownLines = markdownText.split("\n");
  const titleLine = markdownLines.find(line => line.startsWith("# "));
  if (titleLine === undefined) throw new ExpectedAbstractionsStop("the file has no title line of the form \"# <case>\"");
  const [abstractionHeader, ...abstractionRows] = listRowsUnderHeading(markdownLines, ABSTRACTIONS_HEADING);
  stopOnARetiredColumn(abstractionHeader, ABSTRACTIONS_HEADING);
  stopOnAHeaderThatDiffers(abstractionHeader, ABSTRACTION_COLUMNS, ABSTRACTIONS_HEADING);
  const [relationHeader, ...relationRows] = listRowsUnderHeading(markdownLines, RELATIONS_HEADING);
  stopOnAHeaderThatDiffers(relationHeader, RELATION_COLUMNS, RELATIONS_HEADING);
  return {
    caseName: titleLine.slice(2).trim(),
    abstractions: abstractionRows.map(createExpectedAbstraction),
    relations: relationRows.map(createExpectedRelation),
    checkingTexts: listRowsOfTheOptionalTable(markdownLines, CHECKING_TEXT_TABLE),
    possiblePairs: listRowsOfTheOptionalTable(markdownLines, POSSIBLE_PAIR_TABLE),
    notRead: listRowsOfTheOptionalTable(markdownLines, NOT_READ_TABLE),
  };
}
