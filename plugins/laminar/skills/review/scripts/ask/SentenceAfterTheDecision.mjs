import { findSubjectOfThePlace, hasContent } from "../abstractions/StatedLines.mjs";
import { haveACommonLine, normalizeStatedText } from "../abstractions/StatedTextMatch.mjs";
import { LIST_MARKER_PATTERN, startsATableWithoutOuterPipes } from "../abstractions/text-forms/MarkdownRecognition.mjs";
import { splitIntoSentences } from "../abstractions/text-forms/SentenceSplitting.mjs";

const START_OF_ANOTHER_BLOCK = /^\s*(?:$|[|#]|`{3}|~{3})/;

const startsAnotherBlock = (line, lineIndex, lines) => START_OF_ANOTHER_BLOCK.test(line) || LIST_MARKER_PATTERN.test(line) || startsATableWithoutOuterPipes(lines, lineIndex);

function listSentencesFromTheLine(sourceLines, fromLine) {
  const linesAfterTheFirst = sourceLines.slice(fromLine);
  const endIndex = linesAfterTheFirst.findIndex(startsAnotherBlock);
  const paragraphLines = [sourceLines[fromLine - 1], ...(endIndex === -1 ? linesAfterTheFirst : linesAfterTheFirst.slice(0, endIndex))];
  return splitIntoSentences(paragraphLines.map((text, index) => ({ text, line: fromLine + index })));
}

function statesADecision(sentence, place, abstractions) {
  const sentenceText = normalizeStatedText(sentence.text);
  const sentencePlace = { ...place, fromLine: sentence.fromLine, toLine: sentence.toLine };
  return abstractions.some(({ decision }) => hasContent(decision) && haveACommonLine(decision.place, sentencePlace) && sentenceText.includes(normalizeStatedText(decision.text)));
}

export function findSentenceAfterTheDecision({ decision }, abstractions, sourceTextByPathMap = new Map()) {
  if (!hasContent(decision) || findSubjectOfThePlace(decision.place, abstractions) === undefined) return undefined;

  const { source, fromLine } = decision.place;
  const sourceLines = sourceTextByPathMap.get(source) ?? [];
  if (sourceLines[fromLine - 1] === undefined || START_OF_ANOTHER_BLOCK.test(sourceLines[fromLine - 1])) return undefined;

  const sentences = listSentencesFromTheLine(sourceLines, fromLine);
  const decisionText = normalizeStatedText(decision.text);
  const lastIndex = sentences.findLastIndex(({ text }) => decisionText.includes(normalizeStatedText(text)) || normalizeStatedText(text).includes(decisionText));
  const nextSentence = lastIndex === -1 ? undefined : sentences[lastIndex + 1];
  return nextSentence === undefined || statesADecision(nextSentence, decision.place, abstractions) ? undefined : nextSentence.text;
}
