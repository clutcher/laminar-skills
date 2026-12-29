import path from "node:path";
import { readRepositoryFileLines } from "../../../code/index.mjs";
import { convertToRepositoryPath, liesInsideTheFolder } from "../../../files/paths.mjs";
import { findGivenInput, GIVEN_INPUTS } from "../second-look/GivenInput.mjs";
import { flattenText } from "./ShownLines.mjs";

const FEWEST_CHARACTERS_OF_A_PARTIAL_QUOTE = 12;

const NOT_IN_THE_INPUT = null;

const doesTheLineHold = (lineText, quotedText) => {
  const line = flattenText(lineText);
  return line === quotedText || (quotedText.length >= FEWEST_CHARACTERS_OF_A_PARTIAL_QUOTE && line.includes(quotedText));
};

const splitQuotedText = text => String(text || "").split(/\r?\n/).map(flattenText).filter(Boolean);

const holdTheQuotedTextFrom = (fileLines, start, quotedTexts) => {
  const following = fileLines.slice(start).filter(line => flattenText(line));
  return Boolean(flattenText(fileLines[start])) && quotedTexts.every((quotedText, order) => doesTheLineHold(following[order], quotedText));
};

const findTheLineNumber = (fileLines, line, quotedTexts) => {
  if (holdTheQuotedTextFrom(fileLines, line - 1, quotedTexts)) return line;
  return fileLines.findIndex((_, start) => holdTheQuotedTextFrom(fileLines, start, quotedTexts)) + 1;
};

// The lines of an answer are checked against the input itself, because the finder can quote a line that nobody wrote.
export class AnswerLines {
  constructor(givenInput, shownLines) {
    this.givenInput = givenInput;
    this.shownLines = shownLines;
  }

  checkQuotedLine(quoted) {
    const quotedTexts = splitQuotedText(quoted.text);
    if (!this.givenInput || !quotedTexts.length) return NOT_IN_THE_INPUT;
    const file = this.findFile(quoted.file);
    if (!file) return NOT_IN_THE_INPUT;
    const line = this.givenInput.word === GIVEN_INPUTS.PATCH
      ? this.findLineOfThePatch(file, Number(quoted.line), quotedTexts)
      : findTheLineNumber(readRepositoryFileLines(this.givenInput.target, file), Number(quoted.line), quotedTexts);
    return line ? { file, line, text: quotedTexts.join(" ") } : NOT_IN_THE_INPUT;
  }

  findFile(given) {
    if (this.givenInput.word === GIVEN_INPUTS.DOCUMENT) return this.givenInput.documents[0];
    if (this.givenInput.word === GIVEN_INPUTS.PATCH) return given;
    const absolute = path.resolve(this.givenInput.target, String(given || ""));
    return liesInsideTheFolder(absolute, this.givenInput.target) ? convertToRepositoryPath(path.relative(this.givenInput.target, absolute)) : "";
  }

  findLineOfThePatch(file, line, quotedTexts) {
    return quotedTexts.every((quotedText, order) => doesTheLineHold(this.shownLines.readTextAt(file, line + order), quotedText)) ? line : 0;
  }
}

// The lines that an answer about 1 run of the code review may quote. The slots, the engine and the report check a quote with these alone, so an answer never counts for 1 of them and not for another.
export const readAnswerLinesOfTheRun = ({ runFacts, runFolder }, shownLines) => new AnswerLines(findGivenInput(runFacts, runFolder), shownLines);
