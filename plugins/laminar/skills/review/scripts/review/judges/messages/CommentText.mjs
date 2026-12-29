import { listCommentsTheJudgeReads } from "../settled/ScriptSettledForms.mjs";
import { formatHeadLine } from "./AbstractionText.mjs";
import { ChangedLinesOfAMessage } from "./ChangedLinesOfAMessage.mjs";
import { formatLineWithItsText, joinBlocks } from "./ShownLines.mjs";

const countWords = text => text.split(/\s+/).filter(Boolean).length;

const readCodeBelow = comment => comment.items.findByRole("codeBelow");

const createLinesOfAComment = comment => [
  formatLineWithItsText(comment),
  `    size: ${comment.place.toLine - comment.place.fromLine + 1} lines, ${countWords(comment.text)} words`,
  `    below ${formatLineWithItsText(readCodeBelow(comment))}`,
];

const listPlacesOfTheSpan = ({ source, fromLine, toLine }) => Array.from({ length: toLine - fromLine + 1 }, (_, offset) => ({ source, fromLine: fromLine + offset }));

const listPlacesOfAComment = comment => [...listPlacesOfTheSpan(comment.place), readCodeBelow(comment).place].filter(({ fromLine }) => fromLine > 0);

export function writeCommentText(judged, judgeCall, given) {
  const comments = listCommentsTheJudgeReads(judged);
  return joinBlocks([
    formatHeadLine(judged, judgeCall),
    `path: ${judged.path}`,
    ["Comments:", "```", ...comments.flatMap(createLinesOfAComment), "```"].join("\n"),
    new ChangedLinesOfAMessage(given.enrichments).formatLine(judged.path, comments.flatMap(listPlacesOfAComment)),
  ]);
}
