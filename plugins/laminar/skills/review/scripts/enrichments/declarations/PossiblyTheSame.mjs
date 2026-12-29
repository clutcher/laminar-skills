import { EnrichmentDeclaration } from "../EnrichmentDeclaration.mjs";
import { ANY_NUMBER_OF_TIMES } from "../EnrichmentItems.mjs";

const MEMBERS_OF_A_PAIR = 2;

export const POSSIBLY_THE_SAME = new EnrichmentDeclaration("possiblyTheSame", {
  pair: { times: ANY_NUMBER_OF_TIMES, items: { member: { times: MEMBERS_OF_A_PAIR, has: ["recordId"] }, reason: { has: ["value"] } } },
}, { targetIdCount: 0 });

const createItemOfThePair = ({ ids, reason }) => ({ role: "pair", items: [...ids.map(recordId => ({ role: "member", recordId })), { role: "reason", value: reason }] });

const readPairOfTheItem = ({ items }) => ({ ids: items.listByRole("member").map(({ recordId }) => recordId), reason: items.findByRole("reason").value });

export const createPossiblyTheSame = pairs => POSSIBLY_THE_SAME.createEnrichment(pairs.map(createItemOfThePair));

export function listPairsThatArePossiblyTheSame(enrichments) {
  const enrichment = enrichments.findEnrichmentOfTheRun(POSSIBLY_THE_SAME);
  return enrichment === undefined ? [] : enrichment.items.listByRole("pair").map(readPairOfTheItem);
}
