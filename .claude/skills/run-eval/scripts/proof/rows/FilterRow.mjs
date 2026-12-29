import fs from "node:fs";
import path from "node:path";
import { PresentReview } from "../../pass-sample/PresentReview.mjs";
import { StoredReviewRuns } from "../sources/StoredReviewRuns.mjs";
import { MESSAGES } from "./StoredReviewRows.mjs";

const FILTERED_RUNS = Object.freeze([
  { of: "every-judge-with-no-filter", scales: "class,method", judges: "simplicity-class,performance-abstraction,correctness-prevention" },
  { of: "named-files", scales: "method", judges: "simplicity-method,correctness-prevention" },
  { of: "test-plan-and-values", scales: "variable,class", judges: "simplicity-variable,simplicity-class" },
]);

const FILES_OF_THE_EXTRACT = Object.freeze(["code-graph.json", "review-abstractions.json"]);

const readJson = file => JSON.parse(fs.readFileSync(file, "utf8"));

function findFolderWithTheMostCalls(storedFolder) {
  const folders = readJson(path.join(storedFolder, "prepare.json")).codeUnderReview.filter(({ path: file }) => file).map(({ path: file }) => path.dirname(file));
  return [...Map.groupBy(folders, folder => folder)].sort(([, left], [, right]) => right.length - left.length)[0][0];
}

// The review of today prepares a run of the sample again with a filter by path, scale and judge, and its messages are the expected side.
class RunsWithAFilter extends StoredReviewRuns {
  constructor() {
    super();
    this.name = "runs-with-a-filter";
    this.folderNames = ["sample", "present"];
    this.folderNamesOfTheSample = this.folderNames;
  }

  listRuns() {
    return FILTERED_RUNS.map(filter => ({ name: `filtered/${filter.of}`, filter }));
  }

  prepare() {}

  async replay({ name, filter }, context, needs) {
    const storedFolder = path.join(context.folders.sample, filter.of, "today");
    const preparedFolder = path.join(context.out, "runs-of-today", name);
    fs.mkdirSync(preparedFolder, { recursive: true });
    for (const file of FILES_OF_THE_EXTRACT) fs.copyFileSync(path.join(storedFolder, file), path.join(preparedFolder, file));
    new PresentReview(context.folders.present, path.join(preparedFolder, "_cache")).run("prepare", preparedFolder, ["--paths", findFolderWithTheMostCalls(storedFolder), "--scales", filter.scales, "--judges", filter.judges]);
    return super.replay({ name, storedFolder: preparedFolder }, context, needs);
  }
}

export const FILTERS = {
  name: "filters",
  title: "--paths, --scales and --judges together",
  source: new RunsWithAFilter(),
  listComparisons: evidence => MESSAGES.listComparisons(evidence),
  plantAFault: evidence => MESSAGES.plantAFault(evidence),
};
