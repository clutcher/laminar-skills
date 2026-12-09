// Writes the returns of the batch workflows of 1 stage into the run folders of a suite, then merges or renders each run.
// Give every batch of the stage in 1 call, because each call writes the failed list and the verify items again.
// The failed lists and the error lines name the case of each run folder, read from case-map.json of the suite.
// usage: node suite-collect.mjs --suite <folder> --stage judge|verify --workflow-result <workflows/<runId>.json>[,<more>] [--jobs 8] [--batches 1] [--suites-folder <folder>]
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { RUN_REVIEW, SUITES_FOLDER_OPTION, getCacheFolder, getRunsRoot, readCaseNamesMap, readSuitesFolder } from "./suite-layout.mjs";
import { writeBatchFiles } from "./batch-items.mjs";
import { getOutputTail, runNode, runWithJobLimit } from "./child-processes.mjs";

const USAGE = "usage: node suite-collect.mjs --suite <folder> --stage judge|verify --workflow-result <workflows/<runId>.json>[,<more>] [--jobs 8] [--batches 1] [--suites-folder <folder>]";
const Stage = Object.freeze({ JUDGE: "judge", VERIFY: "verify" });
const NOTHING_TO_VERIFY = { verdicts: [], refutations: [], notVerified: [] };
const RETURN_FILE_STEM_BY_STAGE_MAP = { [Stage.JUDGE]: "possible-findings", [Stage.VERIFY]: "verdicts" };

function readOptions() {
  const { values } = parseArgs({ options: { suite: { type: "string" }, stage: { type: "string" }, "workflow-result": { type: "string" }, jobs: { type: "string", default: "8" }, batches: { type: "string", default: "1" }, ...SUITES_FOLDER_OPTION } });
  const jobs = Number(values.jobs);
  const batchCount = Number(values.batches);
  const isCountValid = count => Number.isInteger(count) && count >= 1;
  if (!values.suite || !Object.values(Stage).includes(values.stage) || !values["workflow-result"] || !isCountValid(jobs) || !isCountValid(batchCount)) {
    console.error(USAGE);
    process.exit(2);
  }

  const workflowResultFiles = values["workflow-result"].split(",").filter(Boolean).map(file => path.resolve(file));
  return { suite: path.resolve(values.suite), stage: values.stage, workflowResultFiles, jobs, batchCount, suitesFolder: readSuitesFolder(values) };
}

function readBatchRuns(workflowResultFile) {
  const taskOutput = JSON.parse(fs.readFileSync(workflowResultFile, "utf8"));
  const result = typeof taskOutput.result === "string" ? JSON.parse(taskOutput.result) : taskOutput.result;
  if (!result || !Array.isArray(result.runs)) throw new Error(`${workflowResultFile} holds no result with a runs list`);

  return result.runs;
}

function readBatchRunsOrStop(workflowResultFile) {
  try {
    return readBatchRuns(workflowResultFile);
  } catch (error) {
    console.error(`suite-collect: ${error.message}`);
    return process.exit(2);
  }
}

const resolveRealPath = file => (fs.existsSync(file) ? fs.realpathSync(file) : path.resolve(file));

const isInsideSuite = (suite, runFolder) => {
  const relative = path.relative(resolveRealPath(getRunsRoot(suite, suitesFolder)), resolveRealPath(String(runFolder || "")));
  return relative !== "" && !relative.startsWith("..") && !path.isAbsolute(relative);
};

function writeReturnFiles(stage, run) {
  const returnsFolder = path.join(run.runFolder, "returns");
  const stem = RETURN_FILE_STEM_BY_STAGE_MAP[stage];
  const files = run.results.length === 1
    ? [path.join(returnsFolder, `${stem}.json`)]
    : run.results.map((_, index) => path.join(returnsFolder, `${stem}-${index + 1}.json`));
  fs.mkdirSync(returnsFolder, { recursive: true });
  run.results.forEach((result, index) => fs.writeFileSync(files[index], `${JSON.stringify(result, null, 2)}\n`));
  return files;
}

async function renderRun(suite, runFolder, verdictsFiles) {
  const rendered = await runNode([RUN_REVIEW, "render", "--run", runFolder, "--verdicts", verdictsFiles.join(",")], getCacheFolder(suite));
  return rendered.status === 0 ? { outcome: "rendered" } : { outcome: "failed", error: `render: ${getOutputTail(rendered.stderr)}` };
}

async function mergeRun(suite, runFolder, findingsFiles) {
  const merged = await runNode([RUN_REVIEW, "merge", "--run", runFolder, "--findings", findingsFiles.join(",")], getCacheFolder(suite));
  if (merged.status !== 0) return { outcome: "failed", error: `merge: ${getOutputTail(merged.stderr)}` };

  const mergeReturn = JSON.parse(fs.readFileSync(path.join(runFolder, "merge-return.json"), "utf8"));
  const verifyWaves = mergeReturn.verify && Array.isArray(mergeReturn.verify.waves) ? mergeReturn.verify.waves.length : 0;
  const refuterCalls = mergeReturn.counts.refuterCalls;
  if (refuterCalls > 0) return { outcome: "needs verify", waves: Math.max(verifyWaves, 1), refuterCalls };

  const verdictsFile = path.join(runFolder, "returns", "verdicts.json");
  fs.writeFileSync(verdictsFile, `${JSON.stringify(NOTHING_TO_VERIFY)}\n`);
  return renderRun(suite, runFolder, [verdictsFile]);
}

async function collectRun(suite, stage, run) {
  if (!isInsideSuite(suite, run.runFolder)) return { outcome: "failed", error: `the run folder ${run.runFolder} is not under ${getRunsRoot(suite, suitesFolder)}` };
  if (run.error) return { outcome: "failed", error: run.error };
  if (!Array.isArray(run.results) || !run.results.length) return { outcome: "failed", error: "no result" };

  const files = writeReturnFiles(stage, run);
  try {
    const finished = stage === Stage.JUDGE ? await mergeRun(suite, run.runFolder, files) : await renderRun(suite, run.runFolder, files);
    return { ...finished, written: true };
  } catch (error) {
    return { outcome: "failed", error: error.message, written: true };
  }
}

function findCaseName(caseNamesMap, runFolder) {
  return caseNamesMap.get(path.basename(String(runFolder || ""))) || "";
}

function writeStageLists(suite, stage, collected, batchCount) {
  const failedRuns = collected.filter(run => run.outcome === "failed").map(({ runFolder, caseName, error }) => ({ runFolder, caseName, error }));
  fs.writeFileSync(path.join(suite, `${stage}-failed.json`), `${JSON.stringify(failedRuns, null, 2)}\n`);
  if (stage !== Stage.JUDGE) return;

  const weightedVerifyItems = collected.filter(run => run.outcome === "needs verify").map(({ runFolder, waves, refuterCalls }) => ({ item: { runFolder, waves }, weight: refuterCalls }));
  const batchSizes = writeBatchFiles(suite, "verify", weightedVerifyItems, batchCount);
  console.log(`suite-collect: verify-items-1.json to verify-items-${batchCount}.json hold ${batchSizes.join(", ")} run(s)`);
}

function printSummary(stage, collected) {
  const countOf = outcome => collected.filter(run => run.outcome === outcome).length;
  const failedCount = countOf("failed");
  const doneWords = stage === Stage.JUDGE ? `${countOf("needs verify") + countOf("rendered")} merged, ${countOf("rendered")} rendered at once` : `${countOf("rendered")} rendered`;
  for (const run of collected.filter(run => run.outcome === "failed")) console.error(`suite-collect: ${run.caseName || run.runFolder}: ${run.error}`);
  console.log(`suite-collect ${stage}: ${collected.filter(run => run.written).length} written, ${doneWords}, ${failedCount} failed, ${countOf("needs verify")} need verify`);
}

const { suite, stage, workflowResultFiles, jobs, batchCount, suitesFolder } = readOptions();
const batchRuns = workflowResultFiles.flatMap(readBatchRunsOrStop);
const caseNamesMap = readCaseNamesMap(suite);
const collected = await runWithJobLimit(batchRuns.map(run => async () => ({ runFolder: run.runFolder, caseName: findCaseName(caseNamesMap, run.runFolder), ...(await collectRun(suite, stage, run)) })), jobs);
writeStageLists(suite, stage, collected, batchCount);
printSummary(stage, collected);
