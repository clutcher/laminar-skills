export const UnreadReason = Object.freeze({
  UNKNOWN_LINE: "the reader does not know this line",
  NO_FORM_WORD: "the block names no form",
  UNCLOSED_BLOCK: "the block does not close, so it takes every line to the end of the document",
  PICTURE: "no reader for pictures yet",
});

export const DeclaredForm = Object.freeze({
  TYPE_OF_A_SCHEMA: "type of a schema",
  TABLE_OF_A_DATABASE: "table of a database",
  TYPE_OF_A_DATABASE: "type of a database",
  TYPE_OF_A_CONTRACT: "type of a contract",
});

const isBlank = line => line.trim() === "";

const omitMissingValues = object => Object.fromEntries(Object.entries(object).filter(([, value]) => value !== undefined));

const listStatedTexts = ({ name, sourceWord, visiblePart, internals, limits, furtherStatements = [], decision, changeText }) =>
  [name, sourceWord, visiblePart, internals, ...limits, ...furtherStatements, decision, changeText].filter(statedText => statedText !== undefined);

const listLinesOfTheSpan = ({ fromLine, toLine }) => Array.from({ length: toLine - fromLine + 1 }, (_, offset) => fromLine + offset);

export class ReadingBuilder {
  constructor({ lines = [], firstLine = 1 } = {}) {
    this.lines = lines;
    this.firstLine = firstLine;
    this.abstractions = [];
    this.relations = [];
    this.returnMessages = [];
    this.unread = [];
    this.skippedLines = new Set();
  }

  addAbstraction({ key, name, enclosingKey, sourceWord, visiblePart, internals, limits = [], furtherStatements, decision, decisionLabel, change, changeText, furtherChangeTexts, isAFieldOfStoredData, isARowOrItem, lineOfTheItemWithNoName, isATypeOfCode, scale, declaredForm, joinsOnlyInItsOwner, isAPartOfTheForm, isNamedByAStandard, isABodyField, mentioningSentences, reason }) {
    this.abstractions.push(omitMissingValues({ key, name, enclosingKey, sourceWord, visiblePart, internals, limits, furtherStatements, decision, decisionLabel, change, changeText, furtherChangeTexts, isAFieldOfStoredData, isARowOrItem, lineOfTheItemWithNoName, isATypeOfCode, scale, declaredForm, joinsOnlyInItsOwner, isAPartOfTheForm, isNamedByAStandard, isABodyField, mentioningSentences, reason }));
  }

  addRelation({ relation, fromKey, toKey, text, around }) {
    this.relations.push(omitMissingValues({ relation, fromKey, toKey, text, around }));
  }

  addReturnMessage({ fromKey, toKey, text, around }) {
    this.returnMessages.push(omitMissingValues({ fromKey, toKey, text, around }));
  }

  addUnreadLines({ fromLine, toLine = fromLine, reason }) {
    this.unread.push(omitMissingValues({ fromLine, toLine, reason }));
  }

  addSkippedLine(line) {
    this.skippedLines.add(line);
  }

  createReading() {
    const unread = [...this.unread, ...this.listUnknownLines()].sort((first, second) => first.fromLine - second.fromLine);
    const returnMessages = this.returnMessages.length === 0 ? {} : { returnMessages: [...this.returnMessages] };
    return { abstractions: [...this.abstractions], relations: [...this.relations], ...returnMessages, unread };
  }

  listUnknownLines() {
    const knownLines = this.listKnownLines();
    return this.lines
      .map((text, index) => ({ text, line: this.firstLine + index }))
      .filter(({ text, line }) => !isBlank(text) && !knownLines.has(line))
      .map(({ line }) => ({ fromLine: line, toLine: line, reason: UnreadReason.UNKNOWN_LINE }));
  }

  listKnownLines() {
    const spans = [
      ...this.abstractions.flatMap(listStatedTexts),
      ...[...this.relations, ...this.returnMessages].map(({ text }) => text),
      ...this.unread.filter(entry => entry.fromLine !== undefined),
    ];
    return new Set([...spans.flatMap(listLinesOfTheSpan), ...this.skippedLines]);
  }
}
