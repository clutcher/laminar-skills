import { AbstractionsFile } from "../../../abstractions/file/AbstractionsFile.mjs";
import { AnswerOutcome } from "../../../results/second-look/SlotReturns.mjs";
import { asksByFailure } from "../../../run-files/RunFactsFile.mjs";
import { GIVEN_INPUTS } from "../second-look/GivenInput.mjs";
import { AnswerLines, readAnswerLinesOfTheRun } from "./AnswerLines.mjs";
import { ShownLines } from "./ShownLines.mjs";

function findStandingLine({ source, line, text }, answerLines) {
  const found = answerLines.checkQuotedLine({ file: source, line, text });
  return found === null ? undefined : { source: found.file, line: found.line, text: found.text };
}

// The source root of a code review holds only the lines that the judges were shown of an unchanged file, and an answer may quote any line of the repository.
function createAnswerLines(sourceRootFolder, given) {
  if (asksByFailure(given.runFacts)) return new AnswerLines({ word: GIVEN_INPUTS.FOLDER, target: sourceRootFolder });
  return readAnswerLinesOfTheRun(given, new ShownLines({ ...given, abstractionsFile: new AbstractionsFile(given.abstractionsFile) }));
}

// An answer that quotes a line that does not stand in the input counts as none. An answer that settles the point quotes 1 line or more.
export function findStandingLines({ outcome, lines = [] }, sourceRootFolder, given) {
  const answerLines = createAnswerLines(sourceRootFolder, given);
  const standingLines = lines.map(line => findStandingLine(line, answerLines));
  if (standingLines.includes(undefined)) return undefined;
  return outcome === AnswerOutcome.OPEN || standingLines.length > 0 ? standingLines : undefined;
}
