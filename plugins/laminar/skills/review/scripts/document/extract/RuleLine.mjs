import { normalizeStatedText } from "../../abstractions/StatedTextMatch.mjs";
import { PartForm, countIndent, countIndentOfTheItemText } from "./StatedParts.mjs";
import { LIST_MARKER_PATTERN } from "../../abstractions/text-forms/MarkdownRecognition.mjs";

const BLOCKQUOTE_MARK_PATTERN = /^\s*>\s?/;

const RULE_LABEL_PATTERN = /^\s*[*_~`]*Rule[*_~`]*:(?:[*_~`]+(?=\s|$))?/;

const NAMES_OF_THE_RULE_LABEL = Object.freeze(["rule", "rule:"]);

const removeQuoteMark = line => line.replace(BLOCKQUOTE_MARK_PATTERN, "");

const removeLineMarks = line => removeQuoteMark(line).replace(LIST_MARKER_PATTERN, "").trim();

const startsWithTheRuleLabel = line => RULE_LABEL_PATTERN.test(removeLineMarks(line));

const startsWithAListMarker = line => LIST_MARKER_PATTERN.test(removeQuoteMark(line));

export const removeRuleLabel = text => removeLineMarks(text).replace(RULE_LABEL_PATTERN, "").trim();

export const isOnlyTheRuleLabel = name => NAMES_OF_THE_RULE_LABEL.includes(normalizeStatedText(name));

const isNestedUnderTheItem = (line, firstLineOfTheItem) => countIndent(line) >= countIndentOfTheItemText(firstLineOfTheItem);

export function isNestedUnderAListItem(sourceLines, statedParts, statedPart) {
  const line = sourceLines[statedPart.place.fromLine - 1];
  if (countIndent(line) === 0) return false;
  for (let index = statedParts.indexOf(statedPart) - 1; index >= 0; index -= 1) {
    const { form, place } = statedParts[index];
    const firstLine = sourceLines[place.fromLine - 1];
    if (form === PartForm.LIST_ITEM && isNestedUnderTheItem(line, firstLine)) return true;
    if (countIndent(firstLine) === 0) return false;
  }
  return false;
}

function holdsAnotherStatedPart(sourceLines, statedParts, statedPart) {
  const nextPart = statedParts[statedParts.indexOf(statedPart) + 1];
  if (statedPart.form !== PartForm.LIST_ITEM || nextPart === undefined) return false;
  return isNestedUnderTheItem(sourceLines[nextPart.place.fromLine - 1], sourceLines[statedPart.place.fromLine - 1]);
}

function holdsANestedItemInTheQuote(firstLine, lineAfterTheRule) {
  if (lineAfterTheRule === undefined || !startsWithAListMarker(firstLine) || !startsWithAListMarker(lineAfterTheRule)) return false;
  return isNestedUnderTheItem(removeQuoteMark(lineAfterTheRule), removeQuoteMark(firstLine));
}

export function readRuleLine(sourceLines, statedParts, statedPart) {
  const { source, heading, fromLine, toLine } = statedPart.place;
  const [firstLine, ...laterLines] = sourceLines.slice(fromLine - 1, toLine);
  if (!startsWithTheRuleLabel(firstLine)) return undefined;
  const indexAfterTheRule = laterLines.findIndex(line => startsWithAListMarker(line) || startsWithTheRuleLabel(line));
  const isTheWholePart = indexAfterTheRule === -1;
  const linesOfTheRule = [firstLine, ...(isTheWholePart ? laterLines : laterLines.slice(0, indexAfterTheRule))];
  const text = removeRuleLabel(linesOfTheRule.map(removeLineMarks).join(" "));
  if (text === "") return undefined;
  return {
    decision: { text, place: { source, heading, fromLine, toLine: fromLine + linesOfTheRule.length - 1 } },
    partId: statedPart.partId,
    isTheWholePart,
    holdsNestedParts: holdsAnotherStatedPart(sourceLines, statedParts, statedPart) || holdsANestedItemInTheQuote(firstLine, laterLines[indexAfterTheRule]),
  };
}
