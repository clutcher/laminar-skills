import { ChangeWord } from "../JudgedAbstraction.mjs";
import { ChangedLinesOfAMessage } from "./ChangedLinesOfAMessage.mjs";
import { formatLineWithItsText, formatRootLine, formatSpan, joinBlocks, quote } from "./ShownLines.mjs";

export const formatNames = names => (names.length > 0 ? names.map(quote).join(", ") : "none");

export const fenceLines = lines => ["```", ...lines.map(formatLineWithItsText), "```"].join("\n");

export const formatSpanInItsSource = place => `${place.source}:${formatSpan(place)}`;

export const listLines = item => item.items.listByRole("line");

export const listPlacesOfTheLines = item => listLines(item).map(({ place }) => place);

const WORDS_BY_CHANGE_WORD_MAP = new Map([
  [ChangeWord.CREATED, "created"],
  [ChangeWord.BOUNDARY_CHANGED, "boundary changed"],
  [ChangeWord.INTERNALS_CHANGED, "the internals of the abstraction changed"],
]);

export const formatChangeWord = changeWord => WORDS_BY_CHANGE_WORD_MAP.get(changeWord) ?? changeWord.toLowerCase();

// A test plan keeps the bare word of a change that has no words of its own, such as RENAMED.
export const formatChangeWordOfATestPlan = changeWord => WORDS_BY_CHANGE_WORD_MAP.get(changeWord) ?? changeWord;

// The file of 1 design relation: what it is, what it holds and which of the shown lines changed.
export function writeRelationText({ judgeCall, relationWord, shownName, ownSource, isPathShown = true }, { blocks, places }, given) {
  const head = [`### ${judgeCall.id} · ${relationWord} ${quote(shownName)}`, formatRootLine(given.runFacts), ...(isPathShown ? [`Path: ${ownSource}`] : [])].join("\n");
  return joinBlocks([head, ...blocks, new ChangedLinesOfAMessage(given.enrichments).formatLine(ownSource, places)]);
}
