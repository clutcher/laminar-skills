import { Scale } from "../../../abstractions/Abstraction.mjs";
import { ReviewFilter } from "../../prepare/ReviewFilter.mjs";

// The filter that the plan wrote into the facts of the run.
export function createFilterOfTheRun({ abstractionsFile, runFacts }) {
  const holdsFolders = runFacts.judgedOrder.some(({ id }) => abstractionsFile.findAbstractionOrDecision(id).scale === Scale.MODULE);
  return ReviewFilter.createForThePlannedRun(runFacts, { holdsFolders });
}
