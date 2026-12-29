import { normalizeStatedText } from "../../../abstractions/StatedTextMatch.mjs";
import { removeNameMarks } from "../../extract/text/TextBlocks.mjs";
import { createNameKeyWithoutTheSectionNumber } from "./NameKey.mjs";
import { createNameKeyOfAThing } from "../../../abstractions/NameKeyCreation.mjs";

const ONLY_A_LINK_PATTERN = /^\[[^\]]*\]\([^)]*\)$/;

const ONLY_CODE_WITH_NO_SPACE_PATTERN = /^`[^`\s]+`$/;

const SEPARATOR_OF_THE_PIECES = /,\s+(?:and\s+)?|\s+and\s+/i;

const NUMBER_PATTERN = /^[^\p{L}]*\p{Nd}[^\p{L}]*$/u;

const HOLDS_A_DIGIT = /\p{Nd}/u;

const MOST_WORDS_OF_A_VALUE = 2;

const listWords = text => text.split(/\s+/).filter(word => word !== "");

const isOneWord = text => listWords(text).length === 1;

const isAReference = piece => isOneWord(piece) && HOLDS_A_DIGIT.test(piece);

function isANumberWithItsUnitOrLabel(text) {
  const words = listWords(text);
  return words.length <= MOST_WORDS_OF_A_VALUE && words.some(word => NUMBER_PATTERN.test(word));
}

const createCellKey = (line, columnName, text) => `${line}|${columnName ?? ""}|${normalizeStatedText(text)}`;

const listNameKeysOfTheThing = ({ isHeading, name }) => (isHeading ? [createNameKeyOfAThing(name), createNameKeyWithoutTheSectionNumber(name)] : [createNameKeyOfAThing(name)]);

const hasAFormOfItsOwn = ({ isHeading, isARowAnItemOrInABlock }) => isHeading || isARowAnItemOrInABlock;

const listOnlyFragmentsOfTheColumn = ({ rows }, column) => rows.map(row => row.cells[column] ?? []).filter(fragments => fragments.length === 1).flat();

export class CellsThatSayNothing {
  constructor(textGroups, things) {
    this.nameKeys = new Set(things.filter(hasAFormOfItsOwn).flatMap(listNameKeysOfTheThing));
    this.cellKeys = new Set(textGroups.flatMap(({ tables }) => tables).flatMap(table => this.listCellKeysOfTheTable(table)));
  }

  listCellKeysOfTheTable(table) {
    return table.columns.flatMap((columnName, column) => {
      const cells = listOnlyFragmentsOfTheColumn(table, column);
      const cellsByTextMap = Map.groupBy(cells, ({ text }) => normalizeStatedText(text));
      const isRepeated = ({ text }) => cellsByTextMap.get(normalizeStatedText(text)).length > 1;
      return cells.filter(cell => this.saysNothing(cell.text, isRepeated(cell))).map(({ line, text }) => createCellKey(line, columnName, text));
    });
  }

  saysNothing(text, isRepeatedInItsColumn) {
    const words = removeNameMarks(text);
    if (ONLY_A_LINK_PATTERN.test(text) || isOneWord(words)) return true;
    if (isRepeatedInItsColumn && listWords(words).length <= MOST_WORDS_OF_A_VALUE) return true;
    return this.isAKnownName(text) || text.split(SEPARATOR_OF_THE_PIECES).every(piece => this.isAValueANameOrAReference(piece));
  }

  isAValueANameOrAReference(piece) {
    return ONLY_CODE_WITH_NO_SPACE_PATTERN.test(piece) || isANumberWithItsUnitOrLabel(removeNameMarks(piece)) || isAReference(piece) || this.isAKnownName(piece);
  }

  isAKnownName(text) {
    return this.nameKeys.has(createNameKeyOfAThing(text));
  }

  createThingWithItsMarks(thing) {
    const markTheText = statedText => (this.standsInSuchACell(statedText) ? { ...statedText, saysNothingOfTheName: true } : statedText);
    return {
      ...thing,
      visiblePart: markTheText(thing.visiblePart),
      internals: markTheText(thing.internals),
      decision: markTheText(thing.decision),
      decisionStatements: thing.decisionStatements?.map(markTheText),
      limits: thing.limits.map(markTheText),
      furtherStatements: thing.furtherStatements.map(markTheText),
      ownText: thing.ownText?.map(markTheText),
    };
  }

  standsInSuchACell(statedText) {
    return statedText !== undefined && this.cellKeys.has(createCellKey(statedText.place.fromLine, statedText.columnName, statedText.text));
  }
}
