import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { readDesignModelOrExit, readOptionsOrExit, runOrExitOnTreeStop } from "./command/CommandLine.mjs";
import { readCurrentTree } from "./migration/CurrentTree.mjs";
import { carryTheModel } from "./plan/CarriedModel.mjs";
import { listUnfinishedGroups, readPlannedGroups } from "./plan/FixedFindings.mjs";
import { readList } from "./model/DesignModel.mjs";
import { BASE_COMMIT_FILE, MODEL_FILE, OUTCOME_FILE, PLAN_COMMIT_FILE, PLAN_OUTCOMES, findLastPlan, formatPlanLine, getPlanFolder, isAReplanOfThePlanBefore, writeJson, writeOutcome } from "./plan/PlanFolder.mjs";
import { StopListStop, checkStopListForm, recordTheStops } from "./plan/StopList.mjs";
import { writeTheInputDecidedList } from "./plan/InputDecidedList.mjs";

const USAGE = "usage: node startPlan.mjs --results <results folder> --repo <repository root> [--base <commit>] [--run <run folder>] [--stop <stop list>] [--decided <decided list>] [--autonomous]";

const STOP_EXIT_CODE = 2;

const ENDED_EXIT_CODE = 1;

// The reason of the outcome of a plan that ends before it starts, because a run folder came with no base commit.
const BASE_MISSING = "base-missing";

const exitWith = message => {
  console.error(message);
  process.exit(STOP_EXIT_CODE);
};

const resolveCommit = (repositoryRoot, name) => {
  const result = spawnSync("git", ["rev-parse", "--verify", "--quiet", `${name}^{commit}`], { cwd: repositoryRoot, encoding: "utf8" });
  return result.status === 0 ? result.stdout.trim() : null;
};

const readModelTextOrExit = modelPath => {
  try {
    return JSON.parse(fs.readFileSync(modelPath, "utf8"));
  } catch (error) {
    return exitWith(`model: cannot read ${modelPath}: ${error.message}`);
  }
};

const readStopListOrExit = stopPath => {
  try {
    return checkStopListForm(JSON.parse(fs.readFileSync(path.resolve(stopPath), "utf8")));
  } catch (error) {
    if (error instanceof StopListStop) return exitWith(error.message);
    return exitWith(`stop: cannot read ${stopPath}: ${error.message}`);
  }
};

// A results folder of 0.72.0 holds a model and no plans/ folder: its model is plan 1, which this call copies before it starts plan 2.
const keepTheFirstPlan = (resultsFolder, modelPath) => {
  if (!fs.existsSync(modelPath) || findLastPlan(resultsFolder) > 0) return;
  const firstPlanFolder = getPlanFolder(resultsFolder, 1);
  fs.mkdirSync(firstPlanFolder, { recursive: true });
  fs.copyFileSync(modelPath, path.join(firstPlanFolder, MODEL_FILE));
  const baseCommitPath = path.join(resultsFolder, BASE_COMMIT_FILE);
  if (fs.existsSync(baseCommitPath)) fs.copyFileSync(baseCommitPath, path.join(firstPlanFolder, BASE_COMMIT_FILE));
  writeJson(path.join(firstPlanFolder, OUTCOME_FILE), { plan: 1, outcome: PLAN_OUTCOMES.READY, questions: [], stop: null });
  console.log(`older results folder: the folder held ${MODEL_FILE} and no plans/ folder, so its model is plan 1 and this start is plan 2; a new design starts in an empty results folder, and the model is written after the start command`);
};

// A plan folder with no outcome is the plan in progress, so a second start of the same plan keeps its number and carries nothing again.
const choosePlan = resultsFolder => {
  const lastPlan = findLastPlan(resultsFolder);
  const isInProgress = lastPlan > 0 && !fs.existsSync(path.join(getPlanFolder(resultsFolder, lastPlan), OUTCOME_FILE));
  return isInProgress ? { plan: lastPlan, isNew: false } : { plan: lastPlan + 1, isNew: true };
};

const readEarlierFileOrNull = filePath => (fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf8") : null);

// A plan with no run folder and no stop list, on another base than the ready plan before, starts a new change in a reused results folder.
const startsANewChange = (resultsFolder, plan, options, baseCommit) => {
  if (options.run || options.stop) return false;

  const earlierFolder = getPlanFolder(resultsFolder, plan - 1);
  const outcomeText = readEarlierFileOrNull(path.join(earlierFolder, OUTCOME_FILE));
  const earlierBaseText = readEarlierFileOrNull(path.join(earlierFolder, BASE_COMMIT_FILE));
  if (outcomeText === null || earlierBaseText === null) return false;
  return JSON.parse(outcomeText).outcome === PLAN_OUTCOMES.READY && earlierBaseText.trim() !== baseCommit;
};

// A stop list holds the stops of the writers of the plan before, so a start with one is never a re-plan.
const replansThePlanBefore = (resultsFolder, plan, options, given) => !options.stop && isAReplanOfThePlanBefore(resultsFolder, plan, readList((given.decisions || {}).stops));

const endThePlan = (resultsFolder, plan, stop) => {
  writeOutcome(resultsFolder, plan, { word: PLAN_OUTCOMES.STOP, stop });
  console.log(formatPlanLine(plan, PLAN_OUTCOMES.STOP, resultsFolder));
  process.exit(ENDED_EXIT_CODE);
};

const resolveTheBaseOrEnd = (options, repositoryRoot, headCommit, resultsFolder, plan) => {
  if (!options.base && !options.run) return headCommit;

  const baseCommit = options.base ? resolveCommit(repositoryRoot, options.base) : null;
  if (baseCommit) return baseCommit;
  const says = options.base ? `git cannot resolve the base ${options.base} in ${repositoryRoot}` : "a run folder needs the base commit, and the input gives no base";
  if (options.autonomous) endThePlan(resultsFolder, plan, { reason: BASE_MISSING, at: "base", says });
  return exitWith(`base: ${says}`);
};

const writeTheInputDecidedListOrExit = (planFolder, decidedPath) => {
  try {
    writeTheInputDecidedList(planFolder, decidedPath);
  } catch (error) {
    exitWith(`decided: cannot read ${decidedPath}: ${error.message}`);
  }
};

const writeTheCommits = (resultsFolder, planFolder, baseCommit, headCommit) => {
  for (const folder of [resultsFolder, planFolder]) {
    fs.writeFileSync(path.join(folder, BASE_COMMIT_FILE), `${baseCommit}\n`);
    fs.writeFileSync(path.join(folder, PLAN_COMMIT_FILE), `${headCommit}\n`);
  }
};

function startPlan() {
  const options = readOptionsOrExit(USAGE, ["results", "repo", "base", "run", "stop", "decided"], ["results", "repo"], [], ["autonomous"]);
  const resultsFolder = path.resolve(options.results);
  const repositoryRoot = path.resolve(options.repo);
  const modelPath = path.join(resultsFolder, MODEL_FILE);
  fs.mkdirSync(resultsFolder, { recursive: true });

  const headCommit = resolveCommit(repositoryRoot, "HEAD");
  if (!headCommit) exitWith(`repo: git cannot read the head of ${repositoryRoot}`);
  const hasModel = fs.existsSync(modelPath);
  const model = hasModel ? readDesignModelOrExit(modelPath) : null;
  // The stop list is checked before the plan folder is written, so a wrong stop leaves no plan folder of a plan that never starts.
  if (options.stop && !hasModel) exitWith(`stop: ${modelPath} holds no model, so no writer of an earlier plan can have stopped`);
  const stopList = options.stop ? readStopListOrExit(options.stop) : [];
  keepTheFirstPlan(resultsFolder, modelPath);
  const { plan, isNew } = choosePlan(resultsFolder);
  const baseCommit = resolveTheBaseOrEnd(options, repositoryRoot, headCommit, resultsFolder, plan);
  const planFolder = getPlanFolder(resultsFolder, plan);
  fs.mkdirSync(planFolder, { recursive: true });
  writeTheCommits(resultsFolder, planFolder, baseCommit, headCommit);
  writeTheInputDecidedListOrExit(planFolder, options.decided);
  console.log(`plan: ${plan}`);
  console.log(`base commit: ${baseCommit}`);
  console.log(`plan commit: ${headCommit}`);

  if (!hasModel) {
    console.log(`RESULT ${JSON.stringify({ plan, later: false, replan: false })}`);
    return;
  }

  let given = readModelTextOrExit(modelPath);
  let counts = null;
  const isAReplan = replansThePlanBefore(resultsFolder, plan, options, given);
  if (isAReplan) console.log(`re-plan: plan ${plan - 1} wrote no group on the plan commit ${headCommit}, so this plan carries nothing and plans the whole model`);
  if (isNew && !isAReplan) {
    const unfinishedGroups = listUnfinishedGroups(model, stopList.map(stopped => ({ group: stopped.group, committed: stopped.committed })), readPlannedGroups(getPlanFolder(resultsFolder, plan - 1)));
    const isANewChange = startsANewChange(resultsFolder, plan, options, baseCommit);
    ({ model: given, counts } = runOrExitOnTreeStop(() => carryTheModel(given, readCurrentTree(repositoryRoot, headCommit), unfinishedGroups, isANewChange)));
    console.log(`carried: ${Object.entries(counts).map(([key, count]) => `${key} ${count}`).join(" · ")}`);
  }
  const { stops, secondStops } = options.stop ? recordTheStops(given.decisions || {}, stopList, plan - 1) : { stops: (given.decisions || {}).stops, secondStops: [] };
  if (stops) given = { ...given, decisions: { ...given.decisions, stops } };
  writeJson(modelPath, given);
  for (const stop of secondStops) console.log(["second stop", stop.at, `plans ${stop.earlierPlan} and ${stop.plan}`, stop.says].join("\t"));
  console.log(`RESULT ${JSON.stringify({ plan, later: !isAReplan, replan: isAReplan, carried: counts, stops: options.stop ? stops.length : null, secondStops: secondStops.length })}`);
  if (secondStops.length && options.autonomous) endThePlan(resultsFolder, plan, { reason: secondStops[0].reason, at: secondStops[0].at, says: secondStops[0].says });
}

startPlan();
