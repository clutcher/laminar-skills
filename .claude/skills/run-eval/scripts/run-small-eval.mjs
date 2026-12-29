#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { RUN_PLAN_FILE } from "../../../../plugins/laminar/skills/review/scripts/cli/RunPlan.mjs";
import { REPORT_FILE } from "../../../../plugins/laminar/skills/review/scripts/report/ReviewResult.mjs";
import { findGitTreeAround } from "./headless/GitTreePlaces.mjs";
import { HeadlessRun } from "./headless/HeadlessRun.mjs";
import { RunFailure } from "./headless/ReviewCommands.mjs";
import { finishAtOnce } from "./headless/SharedStage.mjs";
import { listSessionLogsOfTheRun, readCostOfTheSession } from "./headless/SessionLogs.mjs";
import { DEFAULT_SESSION_MINUTES, RoundStopReached, SpendingGuard } from "./headless/WorkflowSession.mjs";
import { RoundStop } from "./headless/Round.mjs";
import { lockTheRunRoot } from "./headless/RunRootLock.mjs";
import { listCallsWithNoAnswer } from "./headless/CallsWithNoAnswer.mjs";
import { planTheReviewOfTheCase } from "./headless/CodeCaseReview.mjs";
import { readPlannedCostOfTheReview } from "./headless/PlannedCostOfTheReview.mjs";

const USAGE = [
  "usage: node run-small-eval.mjs --run-root <folder outside every git tree> (--case <code case folder> | --abstractions <abstractions file> | --document <markdown file>)... [--estimate-only]",
  "  [--session-dollars <$>] [--round-dollars <$>] [--at-once <n>] [--model <name>] [--session-minutes <n>] [--claude <command>]",
  "a case of the code review is reviewed by its judges; an abstractions file and a document, such as a SKILL.md, are reviewed by failure",
  "--estimate-only is the dry run: it prepares and plans each input at $0 and starts no session; every other call needs --session-dollars and --round-dollars",
  "a document is only outlined before its run, so its estimate holds the text stages; its questions are planned after their answers",
  "a second call on the same run root goes on with each input that has no report",
  "it runs the plugin of this working tree, so change no file of the plugin while it runs",
].join("\n");

const REPOSITORY_FOLDER = fileURLToPath(new URL("../../../../", import.meta.url));

const OPTIONS = {
  "run-root": { type: "string" },
  case: { type: "string", multiple: true, default: [] },
  abstractions: { type: "string", multiple: true, default: [] },
  document: { type: "string", multiple: true, default: [] },
  "estimate-only": { type: "boolean" },
  "session-dollars": { type: "string" },
  "round-dollars": { type: "string" },
  "at-once": { type: "string", default: "2" },
  model: { type: "string", default: "haiku" },
  "session-minutes": { type: "string", default: DEFAULT_SESSION_MINUTES },
  claude: { type: "string", default: "claude" },
};

const formatDollars = dollars => `$${dollars.toFixed(3)}`;

// Files of 1 name, such as SKILL.md, are told apart by their folder.
const createNameOfTheFile = file => `${path.basename(path.dirname(path.resolve(file)))}-${path.basename(file, path.extname(file))}`;

function listInputs(values) {
  const inputs = [
    ...values.case.map(folder => ({ name: path.basename(path.resolve(folder)), caseFolder: path.resolve(folder) })),
    ...values.abstractions.map(file => ({ name: createNameOfTheFile(file), abstractionsFile: path.resolve(file) })),
    ...values.document.map(file => ({ name: createNameOfTheFile(file), document: path.resolve(file) })),
  ];
  const takenTwice = inputs.find((input, index) => inputs.findIndex(other => other.name === input.name) !== index);
  if (takenTwice !== undefined) throw new Error(`2 inputs share the name ${takenTwice.name}; run them in 2 run roots`);
  return inputs;
}

function createSession(values, runRoot) {
  const temporaryFolder = path.join(runRoot, "tmp");
  fs.mkdirSync(temporaryFolder, { recursive: true });
  return {
    claude: values.claude,
    model: values.model,
    minutes: Number(values["session-minutes"]),
    environment: { ...process.env, TMPDIR: temporaryFolder, CLAUDE_CODE_TMPDIR: temporaryFolder },
    extraArguments: [],
  };
}

const REPORT_OF_THE_CODE_REVIEW = "review.md";

const findReport = ({ caseFolder }, headlessRun) => path.join(headlessRun.reviewFolder, caseFolder === undefined ? REPORT_FILE : REPORT_OF_THE_CODE_REVIEW);

async function createHeadlessRun(input, { runRoot, session, guard }) {
  const headlessRun = new HeadlessRun({
    run: { folder: input.name, document: input.document, abstractionsFile: input.abstractionsFile, caseFolder: input.abstractionsFile && path.dirname(input.abstractionsFile), repeat: 1 },
    runRoot,
    versionFolder: REPOSITORY_FOLDER,
    readableFolder: input.caseFolder === undefined ? undefined : path.join(runRoot, input.name),
    session,
    guard,
  });
  if (input.caseFolder !== undefined) await planTheReviewOfTheCase(input.caseFolder, headlessRun);
  return headlessRun;
}

const addUp = numbers => numbers.reduce((sum, number) => sum + number, 0);

const readPlan = runFolder => JSON.parse(fs.readFileSync(path.join(runFolder, RUN_PLAN_FILE), "utf8"));

function estimateTheCallsOfThePlan(runFolder) {
  const { stageCosts } = readPlan(runFolder);
  return { calls: addUp(stageCosts.map(({ calls }) => calls)), dollars: addUp(stageCosts.map(({ dollars }) => dollars)) };
}

async function estimateTheInput({ caseFolder, document }, headlessRun) {
  if (caseFolder !== undefined) return { ...readPlannedCostOfTheReview(headlessRun.reviewFolder), isByAverages: true };

  if (document !== undefined) {
    const { calls, dollars } = await headlessRun.outline();
    return { calls, dollars, isOfTheTextStagesOnly: true };
  }
  await headlessRun.plan();
  return estimateTheCallsOfThePlan(headlessRun.reviewFolder);
}

// The calls of a document after its text stages are not known, and the second look of a review by judges is estimated by averages, so neither is an upper bound.
const formatTheBound = estimates => (estimates.some(({ isOfTheTextStagesOnly, isByAverages }) => isOfTheTextStagesOnly || isByAverages) ? "about" : "at most");

function formatTheEstimateOfTheInput(name, estimate) {
  if (estimate.isOfTheTextStagesOnly) return `${name}: about ${estimate.calls} call(s), ${formatDollars(estimate.dollars)} for the text stages; its questions are planned after their answers`;

  return `${name}: ${formatTheBound([estimate])} ${estimate.calls} call(s), ${formatDollars(estimate.dollars)}`;
}

const listCostsOfTheSessions = folder => listSessionLogsOfTheRun(folder).map(readCostOfTheSession);

// A session with no cost in its log counts as its limit.
const costOfTheSessions = (folder, dollarsOfALogWithNoCost) => addUp(listCostsOfTheSessions(folder).map(cost => cost ?? dollarsOfALogWithNoCost));

function formatTheSum(folders, sessionDollars) {
  const costs = folders.flatMap(listCostsOfTheSessions);
  const unmeasured = costs.filter(cost => cost === undefined).length;
  const assumed = unmeasured === 0 ? "" : `, ${formatDollars(unmeasured * sessionDollars)} of it assumed for ${unmeasured} session(s) with no cost in the log`;
  return `${formatDollars(addUp(costs.map(cost => cost ?? sessionDollars)))}${assumed}`;
}

async function finishTheInput(input, headlessRun, sessionDollars) {
  const { name } = input;
  const report = findReport(input, headlessRun);
  if (fs.existsSync(report)) {
    console.log(`${name}: done before; report: ${report}`);
    return true;
  }
  try {
    await headlessRun.finish();
  } catch (error) {
    if (!(error instanceof RunFailure) && !(error instanceof RoundStopReached)) throw error;
    console.log(`${name}: failed: ${error.message}; sessions ${formatDollars(costOfTheSessions(headlessRun.folder, sessionDollars))}`);
    return false;
  }
  const unanswered = listCallsWithNoAnswer(headlessRun.reviewFolder);
  console.log([
    `${name}: done; sessions ${formatDollars(costOfTheSessions(headlessRun.folder, sessionDollars))}`,
    `  calls with no answer: ${unanswered.length}`,
    ...unanswered.map(({ label, reason }) => `    ${label}: ${reason}`),
    `  report: ${report}`,
  ].join("\n"));
  return true;
}

async function runTheSmallEval(argv) {
  const { values } = parseArgs({ args: argv, options: OPTIONS });
  const inputs = listInputs(values);
  const sessionDollars = Number(values["session-dollars"]);
  const roundDollars = Number(values["round-dollars"]);
  const isADryRun = values["estimate-only"] === true;
  const atOnce = Number(values["at-once"]);
  const holdsCounts = [atOnce, Number(values["session-minutes"])].every(count => Number.isInteger(count) && count > 0);
  const holdsDollars = sessionDollars > 0 && roundDollars > 0;
  if (values["run-root"] === undefined || inputs.length === 0 || !holdsCounts || (!isADryRun && !holdsDollars)) {
    console.error(USAGE);
    return 2;
  }
  const runRoot = path.resolve(values["run-root"]);
  const workingTree = findGitTreeAround(runRoot);
  if (workingTree !== undefined) throw new Error(`the run root ${runRoot} lies inside the git working tree ${workingTree}; give a folder outside every git tree`);
  fs.mkdirSync(runRoot, { recursive: true });
  lockTheRunRoot(runRoot);

  const spent = addUp(inputs.map(({ name }) => costOfTheSessions(path.join(runRoot, name), sessionDollars)));
  const guard = new SpendingGuard({ sessionDollars, roundDollars, spentDollars: spent });
  const session = isADryRun ? { claude: values.claude } : createSession(values, runRoot);
  const planned = [];
  const estimates = [];
  const failed = [];
  for (const input of inputs) {
    let headlessRun;
    let estimate;
    try {
      headlessRun = await createHeadlessRun(input, { runRoot, session, guard });
      estimate = await estimateTheInput(input, headlessRun);
    } catch (error) {
      console.log(`${input.name}: failed: ${error.message}`);
      failed.push(input.name);
      continue;
    }
    console.log(formatTheEstimateOfTheInput(input.name, estimate));
    estimates.push(estimate);
    planned.push({ input, headlessRun });
  }
  console.log(`estimate: ${estimates.length} input(s), ${formatTheBound(estimates)} ${addUp(estimates.map(({ calls }) => calls))} call(s), ${formatDollars(addUp(estimates.map(({ dollars }) => dollars)))} for the calls, without the sessions`);
  if (holdsDollars) console.log(SpendingGuard.formatBound({ sessionDollars, roundDollars, atOnce }));
  if (isADryRun) return failed.length === 0 ? 0 : 1;

  const finished = await finishAtOnce(planned, atOnce, ({ input, headlessRun }) => finishTheInput(input, headlessRun, sessionDollars));
  const total = formatTheSum(inputs.map(({ name }) => path.join(runRoot, name)), sessionDollars);
  console.log(`sum: ${total}; ${finished.filter(Boolean).length} of ${inputs.length} input(s) finished`);
  return failed.length === 0 && finished.every(Boolean) ? 0 : 1;
}

try {
  process.exitCode = await runTheSmallEval(process.argv.slice(2));
} catch (error) {
  if (!(error instanceof RoundStop)) throw error;
  console.error(error.message);
  process.exitCode = 1;
}
