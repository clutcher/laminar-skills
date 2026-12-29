import { createKeyOfTheStatedText, hasContent } from "../abstractions/StatedLines.mjs";
import { findTextOnTheHeading } from "./declarations/TextOnTheHeading.mjs";

export function listStatedTextsOfTheName({ id, visiblePart, internals, furtherStatements = [] }, enrichments) {
  const textsOnTheName = findTextOnTheHeading(enrichments, id) ?? [internals];
  const statedTexts = [visiblePart, ...textsOnTheName, ...furtherStatements].filter(hasContent);
  const keys = statedTexts.map(createKeyOfTheStatedText);
  return statedTexts.filter((statedText, index) => keys.indexOf(keys[index]) === index);
}
