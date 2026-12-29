import { EnrichmentDeclaration } from "../EnrichmentDeclaration.mjs";
import { ANY_NUMBER_OF_TIMES } from "../EnrichmentItems.mjs";

export const CHANGED_LINES_OF_THE_FILES = new EnrichmentDeclaration("changedLinesOfTheFiles", {
  file: {
    times: ANY_NUMBER_OF_TIMES,
    has: ["place"],
    items: {
      changed: { times: ANY_NUMBER_OF_TIMES, mayBeMissing: true, has: ["place"] },
      removedAfter: { times: ANY_NUMBER_OF_TIMES, mayBeMissing: true, has: ["place"] },
      added: { mayBeMissing: true },
    },
  },
}, { targetIdCount: 0 });
