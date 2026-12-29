import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { CODE_GRAPH_FILE } from "../code/index.mjs";
import { isARunOnCode } from "./RunFactsForm.mjs";
import { RunFactsStop } from "./RunFactsStop.mjs";

const NO_CODE_GRAPH = "";

// plan writes it into the facts of the run as codeGraphHash.
export function hashTheCodeGraph(runFolder) {
  const codeGraphFile = path.join(runFolder, CODE_GRAPH_FILE);
  return fs.existsSync(codeGraphFile) ? crypto.createHash("sha256").update(fs.readFileSync(codeGraphFile)).digest("hex") : NO_CODE_GRAPH;
}

// Only a plan writes which judges are asked, and a review of a document by failure makes its abstractions in extract, before any plan.
const isAnExtractOfAPlan = (runFolder, runFacts) => (isARunOnCode(runFacts) ? hashTheCodeGraph(runFolder) === runFacts.codeGraphHash : runFacts.isAskedByFailure === true || runFacts.judgeCalls !== undefined);

// The report takes the names of the lines from the code graph, and the calls ask about the copies of the sources, so an extract that no plan has read is about another source than the plan.
export function stopOnAnExtractOfNoPlan(runFolder, runFacts) {
  if (isAnExtractOfAPlan(runFolder, runFacts)) return;
  throw new RunFactsStop(`extract read the source of the run folder ${runFolder} again after the last plan; run plan, and then next for the calls it opens`);
}
