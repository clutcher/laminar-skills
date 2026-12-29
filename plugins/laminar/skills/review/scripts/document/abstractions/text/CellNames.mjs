import { createNameKeyOfAThing } from "../../../abstractions/NameKeyCreation.mjs";
import { removeNameMarks } from "../../extract/text/TextBlocks.mjs";

const CODE_SPAN_PATTERN = /`([^`]+)`/g;

const SEPARATOR_OF_2_NAMES_PATTERN = /,|\s+and\s+(?=(?:the|a|an|their|its)\s)/i;

const AND_PATTERN = /\s+and\s+/i;

const MARK_AT_THE_END_PATTERN = /[,;:.!?]+$/;

const MARK_AT_THE_START_PATTERN = /^[([;:.!?–—-]/;

const WORDS_THAT_CAN_FOLLOW_A_NAME = new Set(["until", "while", "when", "with", "that", "which", "by", "to", "after", "before", "once", "as", "on"]);

const WORDS_THAT_SAY_NO_THING = new Set(["none", "nothing", "n/a"]);

const WORDS_BEFORE_A_NAME_PATTERN = /^(?:and\s+)?(?:(?:the|a|an|their|its)\s+)?(?=\S)/i;

const HOLDS_A_LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;

const FEWEST_WORDS_OF_A_LONG_CELL = 3;

const removeTheWordsBeforeTheName = text => removeNameMarks(text).replace(WORDS_BEFORE_A_NAME_PATTERN, "");

const splitIntoWords = text => text.split(/\s+/);

export const isLongerThanAName = text => splitIntoWords(removeTheWordsBeforeTheName(text)).length >= FEWEST_WORDS_OF_A_LONG_CELL;

export const listSentencesOfTheLongCells = group =>
  group.tables.flatMap(table =>
    table.rows
      .flatMap(row => row.cells.flat())
      .filter(fragment => isLongerThanAName(fragment.text))
      .map(({ text, line }) => ({ text: removeNameMarks(text), fromLine: line, toLine: line, isATableCell: true })),
  );

const canFollowAName = word => word === undefined || MARK_AT_THE_START_PATTERN.test(word) || WORDS_THAT_CAN_FOLLOW_A_NAME.has(word.toLowerCase());

function findKnownNameAtTheStart(text, knownNameKeys) {
  const words = splitIntoWords(text);
  for (let wordCount = words.length; wordCount > 0; wordCount -= 1) {
    const start = words.slice(0, wordCount).join(" ");
    const name = start.replace(MARK_AT_THE_END_PATTERN, "");
    if (!knownNameKeys.has(createNameKeyOfAThing(name))) continue;
    const isFollowedByAMark = name !== start;
    if (isFollowedByAMark || canFollowAName(words[wordCount])) return name;
  }
  return undefined;
}

const isAKnownName = (text, knownNameKeys) => knownNameKeys.has(createNameKeyOfAThing(removeTheWordsBeforeTheName(text)));

function splitAtTheAndsBetweenKnownNames(piece, knownNameKeys) {
  const parts = piece.split(AND_PATTERN);
  return parts.every(part => isAKnownName(part, knownNameKeys)) ? parts : [piece];
}

const saysAThing = piece => !WORDS_THAT_SAY_NO_THING.has(removeTheWordsBeforeTheName(piece).replace(MARK_AT_THE_END_PATTERN, "").toLowerCase());

const splitIntoPieces = (text, knownNameKeys) => text.split(SEPARATOR_OF_2_NAMES_PATTERN).flatMap(piece => splitAtTheAndsBetweenKnownNames(piece, knownNameKeys));

function createNamedPiece(piece, line, knownNameKeys) {
  const statedPiece = { text: removeNameMarks(piece), fromLine: line, toLine: line };
  const wholeName = removeTheWordsBeforeTheName(piece);
  const knownName = isLongerThanAName(piece) ? findKnownNameAtTheStart(wholeName, knownNameKeys) : undefined;
  const name = { ...statedPiece, text: knownName ?? wholeName };
  return { name, statedPiece, visiblePart: name.text === wholeName ? undefined : statedPiece };
}

export function listNamedPieces({ text, line }, knownNameKeys) {
  const codeSpans = [...text.matchAll(CODE_SPAN_PATTERN)].map(match => match[1]);
  const pieces = codeSpans.length > 0 ? codeSpans : splitIntoPieces(text, knownNameKeys);
  return pieces
    .filter(piece => HOLDS_A_LETTER_OR_DIGIT.test(piece) && saysAThing(piece))
    .map(piece => createNamedPiece(piece.trim(), line, knownNameKeys));
}
