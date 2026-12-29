import { TargetAbstractionIds } from "../../abstractions/TargetAbstractionIds.mjs";
import { EnrichmentDeclaration } from "../EnrichmentDeclaration.mjs";
import { createItemOfTheStatedText, listStatedTextsOfTheItems, WORDS_OF_STATED_TEXTS } from "./StatedTextItem.mjs";

export const TEXT_ON_THE_HEADING = new EnrichmentDeclaration("textOnTheHeading", WORDS_OF_STATED_TEXTS, { targetIdCount: 1 });

export const createTextOnTheHeading = (abstractionId, statedTexts) =>
  TEXT_ON_THE_HEADING.createEnrichment(statedTexts.map(createItemOfTheStatedText), new TargetAbstractionIds([abstractionId]));

export function findTextOnTheHeading(enrichments, abstractionId) {
  const enrichment = enrichments.findEnrichment(TEXT_ON_THE_HEADING, new TargetAbstractionIds([abstractionId]));
  return enrichment === undefined ? undefined : listStatedTextsOfTheItems(enrichment.items);
}
