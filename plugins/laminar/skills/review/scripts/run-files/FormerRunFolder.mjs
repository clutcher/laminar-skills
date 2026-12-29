import fs from "node:fs";
import path from "node:path";
import { RUN_FACTS_FILE } from "./RunFactsFile.mjs";
import { RunFactsStop } from "./RunFactsStop.mjs";

const FILES_OF_AN_EARLIER_VERSION = Object.freeze(["review-abstractions.json", "prepare-return.json", "merge.json", "outline.json", "plan.json"]);

const holdsTheFile = (runFolder, file) => fs.existsSync(path.join(runFolder, file));

// The answers of an unfinished review of an earlier version are not taken over.
export function stopOnARunFolderOfAnEarlierVersion(runFolder) {
  if (holdsTheFile(runFolder, RUN_FACTS_FILE) || !FILES_OF_AN_EARLIER_VERSION.some(file => holdsTheFile(runFolder, file))) return;
  throw new RunFactsStop(`the run folder ${runFolder} holds a review that an earlier version of the plugin laminar started, which this version cannot go on with; start the review again with a new run folder`);
}
