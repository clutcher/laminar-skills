import path from "node:path";
import { writeReportOfTheReview } from "../../review/render/ReportOfTheReview.mjs";
import { RESULTS_FILE } from "../../results/CheckResults.mjs";
import { stopOnAnExtractOfNoPlan } from "../../run-files/CodeGraphHash.mjs";
import { stopOnARunFolderOfAnEarlierVersion } from "../../run-files/FormerRunFolder.mjs";
import { asksByFailure, readRunFacts } from "../../run-files/RunFactsFile.mjs";
import { runResultsCommand, writeResultsOfTheAskedPlan } from "../LaterCommands.mjs";
import { createResult } from "../ResultLine.mjs";
import { readRunFolderOfALaterCommand } from "../RunFolders.mjs";
import { holdsAPlan } from "../RunPlan.mjs";
import { stopOnOptionsOfTheOtherReview } from "./CommandOptions.mjs";

function readReviewedRevisions({ decidedReview, repository, revisions }, workingFolder) {
  const areGiven = decidedReview !== undefined && repository !== undefined && revisions !== undefined;
  return areGiven ? { repository: path.resolve(workingFolder, repository), revisions } : undefined;
}

export async function runResultsOfTheReviewCommand(options, workingFolder) {
  const runFolder = readRunFolderOfALaterCommand(options.run);
  stopOnARunFolderOfAnEarlierVersion(runFolder);
  const runFacts = readRunFacts(runFolder);
  const isAskedByFailure = asksByFailure(runFacts);
  stopOnOptionsOfTheOtherReview(options, isAskedByFailure);
  if (isAskedByFailure) return runResultsCommand(runFolder, options, workingFolder);

  if (holdsAPlan(runFolder)) stopOnAnExtractOfNoPlan(runFolder, runFacts);
  const results = await writeResultsOfTheAskedPlan(runFolder, {}, workingFolder);
  const { lines, files, ...report } = writeReportOfTheReview(runFolder, {
    results,
    decidedReviewFile: options.decidedReview === undefined ? undefined : path.resolve(workingFolder, options.decidedReview),
    reviewedRevisions: readReviewedRevisions(options, workingFolder),
  });
  return { lines, result: createResult("results", runFolder, [RESULTS_FILE, ...files], report) };
}
