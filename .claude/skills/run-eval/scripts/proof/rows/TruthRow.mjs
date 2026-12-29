import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readRunFacts } from "../../../../../../plugins/laminar/skills/review/scripts/run-files/RunFactsFile.mjs";
import { STORED_REVIEW_RUNS } from "../sources/StoredReviewRuns.mjs";

const SCRIPTS = fileURLToPath(new URL("../../", import.meta.url));

const LINES_THAT_ARE_NO_UNTRUTH = /known exception|no copy of a source was found|source\(s\) with no line count|^truth check/;

// A check that stops tells its reason, which is a fault too.
function listUntruths(script, given) {
  const { stdout, stderr } = spawnSync(process.execPath, [path.join(SCRIPTS, script), ...given], { encoding: "utf8", maxBuffer: 1 << 28 });
  return [...stdout.split("\n"), ...stderr.split("\n")].filter(line => line !== "" && !LINES_THAT_ARE_NO_UNTRUTH.test(line));
}

export const TRUTHS = {
  name: "truths",
  title: "the truth checks of the abstractions and of the enrichments",
  source: STORED_REVIEW_RUNS,
  listComparisons: ({ runFolder, plantedUntruths = [] }) => [
    { what: "abstractions.json", expected: [], actual: [...listUntruths("truth-check.mjs", [path.join(runFolder, "abstractions.json")]), ...plantedUntruths] },
    { what: "enrichments.json", expected: [], mode: readRunFacts(runFolder).mode, actual: listUntruths("enrichment-truths.mjs", [runFolder]) },
  ],
  plantAFault: evidence => ({ ...evidence, plantedUntruths: ["planted"] }),
};
