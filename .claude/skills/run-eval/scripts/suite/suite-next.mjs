// Opens the next stage of 1 batch of a suite as 1 workflow call, and writes the results of every run of the batch once no call is open.
// Call it first with no --return, then once with the output file of each workflow, until its RESULT line holds "done": true.
// A second call with no --return prints the open stage again and loses nothing. Once the batch is done, it asks each call again that got no answer, such as after a usage limit.
// usage: node suite-next.mjs --suite <folder> --batch <number> [--return <output file of the workflow task>] [--suites-folder <folder>]
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { RESULTS_FILE } from "../../../../../plugins/laminar/skills/review/scripts/results/CheckResults.mjs";
import { createResult, formatResultLine } from "../../../../../plugins/laminar/skills/review/scripts/cli/ResultLine.mjs";
import { RunFailure, runReviewCommand } from "../headless/ReviewCommands.mjs";
import { listLabelsOfTheFailedCalls } from "../headless/CallsWithNoAnswer.mjs";
import { finishEachRun, SHARED_RUNS_FILE, SharedStage } from "../headless/SharedStage.mjs";
import { BATCHES_FILE, getBatchFolder, getCacheFolder, PREPARED_FILE, readSuitesFolder, RUN_REVIEW, SUITES_FOLDER_OPTION } from "./suite-layout.mjs";

const USAGE = "usage: node suite-next.mjs --suite <folder> --batch <number> [--return <output file of the workflow task>] [--suites-folder <folder>]";

const EXIT_CODE_OF_A_FAILED_RUN = 1;

const EXIT_CODE_OF_A_USAGE_ERROR = 2;

const readBatches = suite => {
  const batchesFile = path.join(suite, BATCHES_FILE);
  return fs.existsSync(batchesFile) ? JSON.parse(fs.readFileSync(batchesFile, "utf8")) : [];
};

function readOptions() {
  const { values } = parseArgs({ options: { suite: { type: "string" }, batch: { type: "string" }, return: { type: "string" }, ...SUITES_FOLDER_OPTION } });
  const suite = path.resolve(values.suite ?? "");
  const runFolders = values.suite === undefined ? undefined : readBatches(suite)[Number(values.batch) - 1];
  if (runFolders === undefined) {
    console.error(`${USAGE}\nsuite-prepare.mjs writes ${BATCHES_FILE} of the suite, which numbers its batches from 1`);
    process.exit(EXIT_CODE_OF_A_USAGE_ERROR);
  }

  return { suite, batchFolder: getBatchFolder(suite, values.batch, readSuitesFolder(values)), runFolders, returnFile: values.return && path.resolve(values.return) };
}

const finishTheRunsOf = (runFolders, finishRun) => finishEachRun(runFolders, runFolder => runFolder, finishRun);

async function openTheBatch(batchFolder, runFolders) {
  if (fs.existsSync(path.join(batchFolder, SHARED_RUNS_FILE))) return new SharedStage(batchFolder);

  await finishTheRunsOf(runFolders, runFolder => runReviewCommand(RUN_REVIEW, ["next", "--run", runFolder, "--approved"], batchFolder));
  return SharedStage.create(batchFolder, RUN_REVIEW, runFolders);
}

const isDone = runFolder => fs.existsSync(path.join(runFolder, RESULTS_FILE));

const listRunsWithFailedCalls = runFolders => runFolders.filter(runFolder => isDone(runFolder) && listLabelsOfTheFailedCalls(runFolder).length > 0);

function readJudgeOptionsByRunFolderMap(suite) {
  const preparedCases = Object.values(JSON.parse(fs.readFileSync(path.join(suite, PREPARED_FILE), "utf8")));
  return new Map(preparedCases.map(({ runFolder, judgeOptions }) => [runFolder, judgeOptions]));
}

// A new plan of a run asks only its calls with no answer.
async function openTheFailedCalls(suite, batchFolder, runFolders) {
  const judgeOptionsByRunFolderMap = readJudgeOptionsByRunFolderMap(suite);
  await finishTheRunsOf(listRunsWithFailedCalls(runFolders), async runFolder => {
    await runReviewCommand(RUN_REVIEW, ["plan", "--run", runFolder, ...judgeOptionsByRunFolderMap.get(runFolder)], batchFolder);
    await runReviewCommand(RUN_REVIEW, ["next", "--run", runFolder, "--approved"], batchFolder);
  });
}

async function openTheNextStage({ suite, batchFolder, runFolders, returnFile }) {
  fs.mkdirSync(batchFolder, { recursive: true });
  const batch = await openTheBatch(batchFolder, runFolders);
  if (returnFile === undefined) await openTheFailedCalls(suite, batchFolder, runFolders);
  else await batch.saveReturn(returnFile);

  const opened = batch.open();
  if (!opened.done) return opened;

  await finishTheRunsOf(runFolders, runFolder => runReviewCommand(RUN_REVIEW, ["results", "--run", runFolder], batchFolder));
  return { ...opened, runsWithFailedCalls: listRunsWithFailedCalls(runFolders) };
}

const options = readOptions();
process.env.XDG_CACHE_HOME = getCacheFolder(options.suite);
try {
  const opened = await openTheNextStage(options);
  console.log(formatResultLine(createResult("next", options.batchFolder, [], opened)));
} catch (error) {
  if (!(error instanceof RunFailure)) throw error;
  console.error(`suite-next: ${error.message}`);
  process.exitCode = EXIT_CODE_OF_A_FAILED_RUN;
}
