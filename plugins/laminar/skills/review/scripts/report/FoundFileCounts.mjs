import fs from "node:fs";
import path from "node:path";
import { formatDollars } from "../ask/CostPlan.mjs";
import { FOUND_FILE } from "../document/abstractions/found/FoundText.mjs";

const COVERAGE_TITLE = "COVERAGE";

const STAGE_COSTS_TITLE = "STAGE COSTS";

const NOTHING = "nothing";

const COUNTS_OF_AN_EARLIER_RESULTS_STEP = new RegExp(`\\n${COVERAGE_TITLE}\\n[^]*?\\n${STAGE_COSTS_TITLE}\\n(?:stage .*\\n|${NOTHING}\\n)*`);

function formatCoverage(coverage) {
  return [
    `entered: ${coverage.entered}`,
    `read, and nothing found: ${coverage.readAndNothingFound}`,
    `not read: ${coverage.notRead}`,
    `dropped by the quoted-name check: ${coverage.droppedBySpanCheck}`,
    `left out by the script: ${coverage.leftOutByTheScript}`,
  ];
}

function formatStageCosts(stageCosts) {
  if (stageCosts.length === 0) return [NOTHING];
  return stageCosts.map(cost => `stage ${cost.stage}, planned: ${cost.calls} call(s), ${cost.model}, estimated ${formatDollars(cost.dollars)}`);
}

export const holdsAFoundFile = runFolder => fs.existsSync(path.join(runFolder, FOUND_FILE));

export function writeCountsIntoTheFoundFile(runFolder, { coverage, stageCosts }) {
  const foundPath = path.join(runFolder, FOUND_FILE);
  const foundText = fs.readFileSync(foundPath, "utf8").replace(COUNTS_OF_AN_EARLIER_RESULTS_STEP, "");
  const countLines = ["", COVERAGE_TITLE, ...formatCoverage(coverage), "", STAGE_COSTS_TITLE, ...formatStageCosts(stageCosts), ""];
  fs.writeFileSync(foundPath, `${foundText}${countLines.join("\n")}`);
}
