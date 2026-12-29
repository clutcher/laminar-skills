import { EnrichmentsFile } from "../../../../../plugins/laminar/skills/review/scripts/enrichments/file/EnrichmentsFile.mjs";
import * as abstractionFields from "../../../../../plugins/laminar/skills/review/scripts/ask/AbstractionFields.mjs";
import { NotCheckedCause } from "../../../../../plugins/laminar/skills/review/scripts/checks/check-result/NotCheckedReason.mjs";
import * as stageCalls from "../../../../../plugins/laminar/skills/review/scripts/ask/StageCalls.mjs";

export * from "../../../../../plugins/laminar/skills/review/scripts/ask/AbstractionFields.mjs";
export * from "../../../../../plugins/laminar/skills/review/scripts/ask/StageCalls.mjs";
export { NotCheckedCause };

const giveTheHandBuiltFileItsEnrichments = abstractionsFile => ({ enrichments: new EnrichmentsFile(), ...abstractionsFile });

export const listAbstractionFields = (abstractionsFile, abstractionId) =>
  abstractionFields.listAbstractionFields(giveTheHandBuiltFileItsEnrichments(abstractionsFile), abstractionId);

export const matchChecksToAbstractions = (abstractionsFile, ...choices) =>
  stageCalls.matchChecksToAbstractions(giveTheHandBuiltFileItsEnrichments(abstractionsFile), ...choices);
