import { splitIntoSentences } from "../../../abstractions/text-forms/SentenceSplitting.mjs";
import { PartForm, countIndent } from "../../extract/StatedParts.mjs";
import { isLongerThanAName } from "./CellNames.mjs";
import { createList, createTable, listCleanLines, readCellText, readNameCell, removeNameMarks, startsARow } from "../../extract/text/TextBlocks.mjs";

export const MAXIMUM_GROUP_LINES = 80;

export const ItemStart = Object.freeze({
  NAME: "name",
  LABEL: "label",
  STATEMENT: "statement",
});

const BlockKind = Object.freeze({
  PARAGRAPH: "paragraph",
  LIST: "list",
  TABLE: "table",
  CLOSED: "closed",
});

const BLOCK_KIND_BY_PART_FORM_MAP = new Map([
  [PartForm.PARAGRAPH, BlockKind.PARAGRAPH],
  [PartForm.LIST_ITEM, BlockKind.LIST],
  [PartForm.TABLE_ROW, BlockKind.TABLE],
  [PartForm.FENCED_BLOCK, BlockKind.CLOSED],
  [PartForm.PICTURE, BlockKind.CLOSED],
]);

const CELL_SEPARATOR = " | ";

const findSectionOfTheLine = (sections, line) => sections.find(section => line >= section.fromLine && line <= section.ownToLine) ?? sections[0];

function continuesTheRun(run, part, kind, sourceLines) {
  if (run === undefined || run.kind !== kind || kind === BlockKind.PARAGRAPH || kind === BlockKind.CLOSED) return false;
  if (kind === BlockKind.LIST) return true;
  const linesBetween = sourceLines.slice(run.parts[run.parts.length - 1].place.toLine, part.place.fromLine - 1);
  return linesBetween.every(line => line.trim() !== "");
}

function listRunsOfTheParts(outline, statedParts) {
  const partIdsReadAsRuleLines = new Set(outline.listPartIdsReadAsRuleLines());
  const runs = [];
  let openRun;
  for (const part of statedParts.filter(candidate => !partIdsReadAsRuleLines.has(candidate.partId))) {
    const kind = BLOCK_KIND_BY_PART_FORM_MAP.get(part.form);
    if (kind === undefined) {
      openRun = undefined;
      continue;
    }
    const section = findSectionOfTheLine(outline.sections, part.place.fromLine);
    if (continuesTheRun(openRun, part, kind, outline.lines) && openRun.section === section) {
      openRun.parts.push(part);
      continue;
    }
    openRun = { kind, section, parts: [part] };
    runs.push(openRun);
  }
  return runs;
}

const countLinesOfTheParts = parts => parts[parts.length - 1].place.toLine - parts[0].place.fromLine + 1;

function cutIntoPieces(parts, startsAPiece) {
  const units = [];
  for (const part of parts) {
    if (units.length === 0 || startsAPiece(part)) units.push([part]);
    else units[units.length - 1].push(part);
  }
  const pieces = [];
  for (const unit of units) {
    const open = pieces[pieces.length - 1];
    if (open !== undefined && countLinesOfTheParts([...open, ...unit]) <= MAXIMUM_GROUP_LINES) open.push(...unit);
    else pieces.push([...unit]);
  }
  return pieces;
}

function cutTheLongRun(run, sourceLines) {
  const structureLine = run.parts[0].place.fromLine;
  const isAListOrATable = run.kind === BlockKind.LIST || run.kind === BlockKind.TABLE;
  if (!isAListOrATable || countLinesOfTheParts(run.parts) <= MAXIMUM_GROUP_LINES) return [{ ...run, structureLine }];
  if (run.kind === BlockKind.TABLE) {
    const [headerPart, ...rowParts] = run.parts;
    return cutIntoPieces(rowParts, part => startsARow(sourceLines, part)).map(parts => ({ ...run, parts, headerPart, structureLine }));
  }
  const topIndent = countIndent(sourceLines[structureLine - 1]);
  const startsATopItem = part => countIndent(sourceLines[part.place.fromLine - 1]) <= topIndent;
  return cutIntoPieces(run.parts, startsATopItem).map(parts => ({ ...run, parts, structureLine }));
}

const createBlockOfTheRun = run => ({ ...run, fromLine: run.parts[0].place.fromLine, toLine: run.parts[run.parts.length - 1].place.toLine });

const spanLineCount = blocks => blocks[blocks.length - 1].toLine - blocks[0].fromLine + 1;

function listUnits(blocks) {
  const blocksBySectionMap = Map.groupBy(blocks, block => block.section);
  return [...blocksBySectionMap.values()].flatMap(blocksOfTheSection =>
    spanLineCount(blocksOfTheSection) <= MAXIMUM_GROUP_LINES ? [blocksOfTheSection] : blocksOfTheSection.map(block => [block]),
  );
}

function joinUnits(units) {
  const joined = [];
  for (const unit of units) {
    const open = joined[joined.length - 1];
    if (open !== undefined && spanLineCount([...open, ...unit]) <= MAXIMUM_GROUP_LINES) open.push(...unit);
    else joined.push([...unit]);
  }
  return joined;
}

const listHeadingsOfTheSections = sections =>
  sections.filter(section => section.name !== "").map(section => ({ text: section.name, fromLine: section.nameLine, toLine: section.nameLine }));

const listLinesOutsideTheDecisions = (outline, lines) => lines.filter(({ line }) => !outline.isALineOfAHeadingDecision(line));

const createListOutsideTheDecisions = (outline, block) => {
  const list = createList(outline.lines, block.parts);
  const items = list.items.map(item => ({ ...item, lines: listLinesOutsideTheDecisions(outline, item.lines), restLines: listLinesOutsideTheDecisions(outline, item.restLines) }));
  return { ...list, items };
};

function createGroup(outline, blocks, number) {
  const listBlocksOfTheKind = kind => blocks.filter(block => block.kind === kind);
  const createWithItsHeadingPath = (block, structure) => ({
    headingPath: outline.formatHeadingPath(block.section),
    structureLine: block.structureLine,
    ...structure,
  });
  const listSentencesOfTheParagraph = block => splitIntoSentences(listLinesOutsideTheDecisions(outline, listCleanLines(outline.lines, block.fromLine, block.toLine)));
  const sections = [...new Set(blocks.map(block => block.section))];
  return {
    number,
    fromLine: blocks[0].fromLine,
    toLine: blocks[blocks.length - 1].toLine,
    headingPath: outline.formatHeadingPath(blocks[0].section),
    headings: listHeadingsOfTheSections(sections),
    sectionStarts: sections.map(section => ({ fromLine: section.fromLine, headingPath: outline.formatHeadingPath(section) })),
    paragraphSentences: listBlocksOfTheKind(BlockKind.PARAGRAPH).flatMap(listSentencesOfTheParagraph),
    lists: listBlocksOfTheKind(BlockKind.LIST).map(block => createWithItsHeadingPath(block, createListOutsideTheDecisions(outline, block))),
    tables: listBlocksOfTheKind(BlockKind.TABLE).map(block => createWithItsHeadingPath(block, createTable(outline.lines, block.parts, block.headerPart))),
  };
}

export function createTextGroups(outline, statedParts) {
  const blocks = listRunsOfTheParts(outline, statedParts)
    .flatMap(run => cutTheLongRun(run, outline.lines))
    .map(createBlockOfTheRun);
  return joinUnits(listUnits(blocks)).map((blocksOfTheGroup, index) => createGroup(outline, blocksOfTheGroup, index + 1));
}

const splitWithTheShownName = (lines, shownName) => splitIntoSentences(lines).map(sentence => ({ ...sentence, shownName }));

const splitTheWordsAfterTheName = (lines, shownName, namesOfItsRowOrItem) => splitWithTheShownName(lines, shownName).map(sentence => ({ ...sentence, namesOfItsRowOrItem }));

function listSentencesOfTheItem(item, start) {
  const isReadByItsName = start === undefined ? item.hasASeparatedName && item.restLines.length > 0 : start === ItemStart.NAME;
  if (!isReadByItsName) return splitIntoSentences(item.lines);
  if (item.restLines.length === 0) return isLongerThanAName(item.name) ? splitIntoSentences(item.lines) : [];

  const namesOfTheItem = [{ text: item.name, fromLine: item.fromLine, toLine: item.fromLine }];
  return splitTheWordsAfterTheName(item.restLines, item.name, namesOfTheItem).map(sentence => ({ ...sentence, isInAListItem: true }));
}

const readColumnName = (header, column) => header[column] || undefined;

function createSentenceOfTheRowWithNoName(row, header) {
  const cells = row.cells.map((fragments, column) => ({ text: readCellText(fragments), columnName: readColumnName(header, column) })).filter(({ text }) => text !== "");
  if (cells.length === 0) return [];

  const cellsInWords = cells.filter(({ text }) => isLongerThanAName(text));
  return [{
    text: cells.map(({ text }) => text).join(CELL_SEPARATOR),
    textWithTheHeaders: cells.map(({ text, columnName }) => (columnName === undefined ? text : `${columnName}: ${text}`)).join(CELL_SEPARATOR),
    fromLine: row.fromLine,
    toLine: row.toLine,
    ...(cellsInWords.length === 1 ? { onlyCellInWords: cellsInWords[0] } : {}),
  }];
}

function listSentencesOfTheRow(row, header, { nameColumn, textColumns, limitColumns }) {
  if (nameColumn === undefined) return createSentenceOfTheRowWithNoName(row, header);

  const { text: rowName, names, fromLine, toLine, restFragments } = readNameCell(row.cells[nameColumn]);
  const namesOfTheRow = names.map(text => ({ text, fromLine, toLine }));
  const sentencesAfterTheName = splitTheWordsAfterTheName(restFragments, rowName, namesOfTheRow);
  const listSentencesOfTheCell = column =>
    splitTheWordsAfterTheName(row.cells[column] ?? [], `${rowName} | ${header[column]}`, namesOfTheRow).map(sentence => ({ ...sentence, columnName: readColumnName(header, column) }));
  const limitSentences = limitColumns.flatMap(listSentencesOfTheCell).map(sentence => ({ ...sentence, isALimitCell: true }));
  return [...sentencesAfterTheName, ...textColumns.flatMap(listSentencesOfTheCell), ...limitSentences];
}

export function listSentencesOfTheGroup(group, { arrows = [], itemStartByLineMap = new Map(), columnsByTableLineMap = new Map() } = {}) {
  const itemSentences = group.lists.flatMap(list => list.items.flatMap(item => listSentencesOfTheItem(item, itemStartByLineMap.get(item.fromLine))));
  const cellSentences = group.tables
    .filter(table => columnsByTableLineMap.has(table.fromLine))
    .flatMap(table => table.rows.flatMap(row => listSentencesOfTheRow(row, table.columns, columnsByTableLineMap.get(table.fromLine))));
  const arrowsOfTheGroup = arrows.filter(arrow => arrow.fromLine >= group.fromLine && arrow.fromLine <= group.toLine);
  return [...group.paragraphSentences, ...itemSentences, ...cellSentences, ...arrowsOfTheGroup].sort((left, right) => left.fromLine - right.fromLine);
}

function listItemsOutsideTheNamedItems(items, itemStartByLineMap) {
  const outsideItems = [];
  let levelOfTheNamedItem = Infinity;
  for (const item of items) {
    if (item.level > levelOfTheNamedItem) continue;
    const isNamed = itemStartByLineMap.get(item.fromLine) === ItemStart.NAME;
    levelOfTheNamedItem = isNamed ? item.level : Infinity;
    if (!isNamed) outsideItems.push(item);
  }
  return outsideItems;
}

function listCellTextsOfTheRowsWithNoName({ rows, columns }, nameColumn) {
  const rowsWithNoName = rows.filter(row => nameColumn === undefined || readNameCell(row.cells[nameColumn]).names.length === 0);
  return rowsWithNoName.flatMap(row => row.cells.flatMap((fragments, column) => splitIntoSentences(fragments).map(sentence => ({ ...sentence, columnName: readColumnName(columns, column) }))));
}

export function listSentencesOutsideTheRowsAndItems(group, { itemStartByLineMap, columnsByTableLineMap }) {
  const itemSentences = group.lists.flatMap(list => listItemsOutsideTheNamedItems(list.items, itemStartByLineMap).flatMap(item => splitIntoSentences(item.lines)));
  const cellTexts = group.tables.flatMap(table => listCellTextsOfTheRowsWithNoName(table, columnsByTableLineMap.get(table.fromLine)?.nameColumn));
  return [...group.paragraphSentences, ...itemSentences, ...cellTexts].sort((left, right) => left.fromLine - right.fromLine);
}

export function listCellSentencesWithTheirHeader(group, columnsByTableLineMap) {
  return group.tables
    .filter(table => columnsByTableLineMap.get(table.fromLine)?.nameColumn !== undefined)
    .flatMap(table => {
      const { nameColumn, labelColumns } = columnsByTableLineMap.get(table.fromLine);
      return table.rows.flatMap(row => {
        const { text: rowName, names, fromLine, toLine } = readNameCell(row.cells[nameColumn]);
        const namesOfTheRow = names.map(text => ({ text, fromLine, toLine }));
        return labelColumns.flatMap(column =>
          splitTheWordsAfterTheName(row.cells[column] ?? [], `${rowName} | ${table.columns[column]}`, namesOfTheRow).map(sentence => ({ ...sentence, columnName: readColumnName(table.columns, column) })),
        );
      });
    });
}

const isReadByTheRuleQuestion = sentence => sentence.arrow === undefined && !sentence.isALimitCell;

export const listLongLabelCells = labelCells => labelCells.filter(({ text }) => isLongerThanAName(text));

export const listSentencesOfTheRuleQuestion = ({ sentences, longLabelCells = [] }) =>
  [...sentences.filter(isReadByTheRuleQuestion), ...longLabelCells].sort((left, right) => left.fromLine - right.fromLine);

export const listEverySentenceOfTheGroup = group => listSentencesOutsideTheRowsAndItems(group, { itemStartByLineMap: new Map(), columnsByTableLineMap: new Map() });

export function formatShownSentence({ shownName, text, textWithTheHeaders }) {
  if (textWithTheHeaders !== undefined) return textWithTheHeaders;
  return shownName === undefined ? text : `${shownName}: ${text}`;
}
