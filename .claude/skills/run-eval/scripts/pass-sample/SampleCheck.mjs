import { readAbstractionsWithTheirEnrichments } from "../../../../../plugins/laminar/skills/review/scripts/run-files/abstractions/AbstractionsWithTheirEnrichments.mjs";
import { AbstractionsFile } from "../../../../../plugins/laminar/skills/review/scripts/abstractions/file/AbstractionsFile.mjs";
import { AbstractionsFileStop } from "../../../../../plugins/laminar/skills/review/scripts/abstractions/AbstractionsFileStop.mjs";
import { RunFileStop } from "../../../../../plugins/laminar/skills/review/scripts/files/runFile.mjs";
import { readRunFacts } from "../../../../../plugins/laminar/skills/review/scripts/run-files/RunFactsFile.mjs";

const createTargetKey = ids => JSON.stringify([...ids].sort());

function listFaultsOfTheJudgeCalls(abstractionsFile, runFacts) {
  const indexedFile = new AbstractionsFile(abstractionsFile);
  const isListed = id => indexedFile.findAbstractionOrDecision(id) !== undefined;
  const enrichmentKeys = new Set(abstractionsFile.enrichments.convertToJson().enrichments.map(({ name, target }) => `${name} ${createTargetKey(target?.ids ?? [])}`));
  const callFaults = runFacts.judgeCalls.flatMap(({ id, target, enrichment }) => [
    ...target.ids.filter(targetId => !isListed(targetId)).map(targetId => `the call ${id} is about ${targetId}, which the file does not list`),
    ...(enrichment === undefined || enrichmentKeys.has(`${enrichment} ${createTargetKey(target.ids)}`) ? [] : [`the call ${id} reads the enrichment ${enrichment}, which its target does not have`]),
  ]);
  return [...callFaults, ...runFacts.judgedOrder.filter(({ id }) => !isListed(id)).map(({ id }) => `the judged order names ${id}, which the file does not list`)];
}

// The form checks of the plugin read the 3 files of a run of the sample.
export function listFaultsOfTheRun(runFolder) {
  try {
    return listFaultsOfTheJudgeCalls(readAbstractionsWithTheirEnrichments(runFolder), readRunFacts(runFolder));
  } catch (error) {
    if (!(error instanceof AbstractionsFileStop) && !(error instanceof RunFileStop) && error.constructor.name !== "EnrichmentStop") throw error;
    return [error.message];
  }
}
