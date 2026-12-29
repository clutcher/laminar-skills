import { EnrichmentDeclaration } from "../EnrichmentDeclaration.mjs";
import { createItemOfTheStatedText, listStatedTextsOfTheItems, WORDS_OF_STATED_TEXTS } from "./StatedTextItem.mjs";

export const TEXTS_THAT_CHECK_A_RULE = new EnrichmentDeclaration("textsThatCheckARule", WORDS_OF_STATED_TEXTS, { targetIdCount: 0 });

export const createTextsThatCheckARule = statedTexts => TEXTS_THAT_CHECK_A_RULE.createEnrichment(statedTexts.map(createItemOfTheStatedText));

export function listTextsThatCheckARule(enrichments) {
  const enrichment = enrichments.findEnrichmentOfTheRun(TEXTS_THAT_CHECK_A_RULE);
  return enrichment === undefined ? [] : listStatedTextsOfTheItems(enrichment.items);
}
