import { ENTRY_BOUNDARY_JUDGE } from "../../../checks/JudgeType.mjs";
import { listEntryBoundaries } from "../../findings/EntryBoundaries.mjs";
import { createFilterOfTheRun } from "../../judges/choice/FilterOfTheRun.mjs";

const hasACaller = ({ callers }) => callers.length > 0;

const countTheJudged = ({ runFacts }) => new Set(runFacts.judgeCalls.filter(({ judgeType }) => judgeType === ENTRY_BOUNDARY_JUDGE).flatMap(({ target }) => target.ids)).size;

// How many entry boundaries the run holds and what became of them, or null where it holds none.
export function countEntryBoundaries(given) {
  const filter = createFilterOfTheRun(given);
  const boundaries = listEntryBoundaries(given).filter(({ path }) => filter.keepsPath(path));
  if (!boundaries.length) return null;

  const judged = countTheJudged(given);
  return {
    boundaries: boundaries.length,
    applications: new Set(boundaries.flatMap(({ application, callers }) => [application, ...callers.map(caller => caller.application)])).size,
    judged,
    noCaller: boundaries.filter(boundary => !hasACaller(boundary)).length,
    notJudged: boundaries.filter(hasACaller).length - judged,
  };
}
