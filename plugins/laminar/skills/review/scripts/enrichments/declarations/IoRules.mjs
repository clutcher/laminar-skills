import { EnrichmentDeclaration } from "../EnrichmentDeclaration.mjs";
import { ANY_NUMBER_OF_TIMES } from "../EnrichmentItems.mjs";

export const IO_RULES = new EnrichmentDeclaration("ioRules", {
  rule: {
    times: ANY_NUMBER_OF_TIMES,
    has: ["name", "value"],
    items: { calledMethod: { times: ANY_NUMBER_OF_TIMES, has: ["name"] } },
  },
}, { targetIdCount: 0 });
