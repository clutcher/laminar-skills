import path from "node:path";
import { scripts } from "./scratch-change.mjs";

const { JudgedCode } = await import(path.join(scripts, "review/findings/JudgedCode.mjs"));
const { checkTheLines } = await import(path.join(scripts, "review/findings/lines/LineCheck.mjs"));
const { LinesOfTheJudgeFile } = await import(path.join(scripts, "review/findings/lines/LinesOfTheJudgeFile.mjs"));
const { readSourceRoot, ShownLines } = await import(path.join(scripts, "review/findings/lines/ShownLines.mjs"));

const createLinesOfTheJudgeFile = (call, code) => new LinesOfTheJudgeFile(() => call.text, call.path, readSourceRoot(code));

// Reads each line that a finding of a planned call names back from what its judge was shown.
export function checkTheLinesOfAFinding({ review, call, finding }) {
  const code = new JudgedCode(call.judgeCall, review.given);
  return checkTheLines(finding, code, new ShownLines(review.given), createLinesOfTheJudgeFile(call, code));
}

export const findPlaceInTheJudgeFile = ({ review, call, line }) => createLinesOfTheJudgeFile(call, new JudgedCode(call.judgeCall, review.given)).findPlace(line);

// The text that the judge of a planned call may cite at a line, or an empty text where nothing showed it that line.
export const readTextShownToTheJudge = ({ review, call, file, line }) => new ShownLines(review.given).readTextShownToTheJudge(new JudgedCode(call.judgeCall, review.given), file, line);
