import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { CHANGE_MODES } from "../../code/index.mjs";
import { writeCoverageOfTheCode } from "../../review/prepare/CoverageOfTheCode.mjs";
import { liesInsideTheFolder } from "../../files/paths.mjs";
import { chooseJudgeCalls } from "../../review/judges/ChoiceOfTheJudgeCalls.mjs";
import { writeCostPlanOfTheReview } from "../../review/judges/CostOfTheReview.mjs";
import { numberTheJudgeCalls } from "../../review/judges/JudgeCalls.mjs";
import { buildFilesOfThePlan, writeFilesOfThePlan } from "../../review/prepare/FilesOfThePlan.mjs";
import { formatSummaryOfThePlan } from "../../review/render/sections/SummaryOfThePlan.mjs";
import { stopOnARunFolderOfAnEarlierVersion } from "../../run-files/FormerRunFolder.mjs";
import { asksByFailure, readRunFacts, writeRunFactsOfThePlan } from "../../run-files/RunFactsFile.mjs";
import { runPlanCommand } from "../LaterCommands.mjs";
import { stopOnAMovedRunFolder } from "../MovedRunFolder.mjs";
import { createResult } from "../ResultLine.mjs";
import { readRunFolderOfALaterCommand, stopOnARunFolderThatIsAFile } from "../RunFolders.mjs";
import { RUN_PLAN_FILE } from "../RunPlan.mjs";
import { UsageStop } from "../UsageStop.mjs";
import { stopOnOptionsOfTheOtherReview } from "./CommandOptions.mjs";

const SHAPE_RUN_FOLDER_PREFIX = "laminar-shape-run-";

function chooseRunFolderOfTheShape({ run, repository }, workingFolder) {
  const runFolder = run === undefined ? fs.mkdtempSync(path.join(os.tmpdir(), SHAPE_RUN_FOLDER_PREFIX)) : path.resolve(workingFolder, run);
  if (liesInsideTheFolder(runFolder, path.resolve(workingFolder, repository))) throw new UsageStop("a shape run writes nothing into the repository, so --run must name a folder outside --repo");
  stopOnARunFolderThatIsAFile(runFolder);
  fs.mkdirSync(runFolder, { recursive: true });
  return runFolder;
}

const formatFailedSpan = ({ abstractionId, field, reason }) => `left out: ${abstractionId} ${field}: ${reason}`.replace(/\s+/g, " ").trim();

async function planTheReviewByFailure(runFolder, options, workingFolder) {
  stopOnOptionsOfTheOtherReview(options, true);
  stopOnAMovedRunFolder(runFolder);
  const { mode } = readRunFacts(runFolder);
  if (mode === CHANGE_MODES.DOCUMENT && options.paths !== undefined) throw new UsageStop("--paths chooses among the files of a code run; of a document --under chooses the abstractions");

  if (mode === CHANGE_MODES.DOCUMENT) {
    writeRunFactsOfThePlan(runFolder, { filter: { paths: [], scales: [], judges: [] } });
    return runPlanCommand(runFolder, options, workingFolder);
  }

  const linesOfTheFiles = writeFilesOfThePlan(runFolder, buildFilesOfThePlan(runFolder, { options, workingFolder }));
  const failedSpans = writeCoverageOfTheCode(runFolder);
  const { lines, result } = await runPlanCommand(runFolder, options, workingFolder);
  return { lines: [...linesOfTheFiles, ...failedSpans.map(formatFailedSpan), ...lines], result: { ...result, failedSpans: failedSpans.length } };
}

async function planTheReview(runFolder, options, workingFolder) {
  stopOnOptionsOfTheOtherReview(options, false);
  stopOnAMovedRunFolder(runFolder);
  const built = buildFilesOfThePlan(runFolder, { options, workingFolder });
  const { abstractionsFile, enrichments, runFacts } = built;
  const { judgeCalls, ...choice } = chooseJudgeCalls({ abstractionsFile, enrichments, runFacts });
  const files = { ...built, runFacts: { ...runFacts, ...choice, judgeCalls: numberTheJudgeCalls(judgeCalls, runFacts.judgedOrder) } };
  const linesOfTheFiles = writeFilesOfThePlan(runFolder, files);

  const { result: { notAsked, approved }, callsLeft } = await runPlanCommand(runFolder, {}, workingFolder);
  const cost = writeCostPlanOfTheReview(runFolder, files, callsLeft);
  return { lines: [`run folder: ${runFolder}`, ...linesOfTheFiles, ...cost.lines, ...formatSummaryOfThePlan(files.runFacts)], result: createResult("plan", runFolder, [RUN_PLAN_FILE], { notAsked, approved, costPlan: cost.costPlan }) };
}

export async function runPlanOfTheReviewCommand(options, workingFolder) {
  if (options.shape !== undefined) return planTheReview(chooseRunFolderOfTheShape(options, workingFolder), options, workingFolder);

  const runFolder = readRunFolderOfALaterCommand(options.run);
  stopOnARunFolderOfAnEarlierVersion(runFolder);
  return asksByFailure(readRunFacts(runFolder)) ? planTheReviewByFailure(runFolder, options, workingFolder) : planTheReview(runFolder, options, workingFolder);
}
