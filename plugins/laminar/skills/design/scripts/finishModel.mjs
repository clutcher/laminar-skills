import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { listConsiderations, listShapeQuestions } from "./check/AutonomousReasons.mjs";
import { DEFECT_CODES } from "./check/DesignDefect.mjs";
import { holdsAnItemThatDoesNotClose, listItemsThatDoNotClose } from "./check/ItemsThatDoNotClose.mjs";
import { readNamedReviewItems } from "./check/ReviewItems.mjs";
import { isAText, readDesignModel, readList } from "./model/DesignModel.mjs";
import { readDesignModelOrExit, readOptionsOrExit, readTreeCommit, runOrExitOnRunFileStop, runOrExitOnTreeStop } from "./command/CommandLine.mjs";
import { ANSWER_CHECK_STOP, checkTheAnswers } from "./answer/AnswerCheckStop.mjs";
import { carryTheFixedFindings, listUnfinishedGroupsOfThePlanBefore } from "./plan/FixedFindings.mjs";
import { DecidedListStop, checkDecidedListForm, findReachDefects, formatDecidedKeyNotRaisedLine, formatDecidedThroughInterfaceMethodLine, resolveDecidedList, resolveDecidedListOnShapeRuns } from "./plan/DecidedList.mjs";
import { listFindingEntries } from "./plan/FindingList.mjs";
import { findDecidedListNotTheInputDefects } from "./plan/InputDecidedList.mjs";
import { buildDecidedReview, readCommitOfThePlan } from "./plan/DecidedReview.mjs";
import { LinesFingerprintsOfTheRun } from "../../review/scripts/review/render/verdicts/LinesFingerprint.mjs";
import { formatStaysDecidedLine, staysDecidedWhenTheCodeChanges } from "../../review/scripts/review/render/verdicts/DecidedResults.mjs";
import { BASE_COMMIT_FILE, DECIDED_REVIEW_FILE, DISPOSITIONS_FILE, FINDINGS_FILE, MODEL_FILE, PLAN_COMMIT_FILE, PLAN_OUTCOMES, copyFileIfPresent, findLastPlan, SHAPE_RUN_CUT, SHAPE_RUN_NOT_JUDGED, createShapeRunReader, describeTheShapeRunCut, describeTheShapeRunNotJudged, formatPlanLine, getPlanFolder, holdsAModelOfAPlanBefore, isAReplanOfThePlanBefore, listFindingsThatStopThePlan, listQuestionsThatStopThePlan, listShapeQuestionsThatStopThePlan, listShapeRunsCut, listShapeRunsNotJudged, writeJson, writeOutcome } from "./plan/PlanFolder.mjs";
import { listRoundDispositions } from "./plan/RoundDispositions.mjs";
import { RoundStop, createFinderOfTheRunHoldingTheKey, findTheRoundOfTheRun, readJsonOrStop, readRunFolder, readShapeRunFolders } from "./round/RunFolder.mjs";
import { listDefectLinesOfTheRun, removeFinishStop, writeFinishStop } from "./plan/FinishStop.mjs";

const USAGE = "usage: node finishModel.mjs --model <design-model.json> --results <results folder> [--repo <repository root> [--tree <commit>] [--base <commit>]] [--review <review.md>] [--decided <decided list>] [--shape-review <results>/shape-runs/<n>/review.md]... [--classes <display names>] [--rounds <results>/rounds] [--ceiling <shape runs>] [--autonomous]";

const SHAPE_REVIEW_OPTION = "shape-review";

const AUTONOMOUS_SWITCH = "autonomous";

const MIGRATION_WORKFLOW_FILE = "migration.workflow.js";

const SCRIPTS_FOLDER = path.dirname(fileURLToPath(import.meta.url));

const RESULT_PREFIX = "RESULT ";

const DEFECT_PREFIX = "defect\t";

const NO_STEP_PREFIX = "no step\t";

// A question line of the design check does not stop the finish, and the plan ends with the outcome question, so the finish prints each one.
const QUESTION_PREFIX = "question\t";

const DEFECT_EXIT_CODE = 1;

const STOP_EXIT_CODE = 2;

const listOptionArguments = (options, names) => names.filter(name => options[name]).flatMap(name => [`--${name}`, options[name]]);

const listShapeReviewArguments = options => options[SHAPE_REVIEW_OPTION].flatMap(reviewPath => [`--${SHAPE_REVIEW_OPTION}`, reviewPath]);

// A later plan is cut, also where the designer changed no class, so it plans only the groups of its changes, its findings, its stopped writers and the groups that waited for them. A plan after plans that left no model, such as a plan 1 that ended at base-missing, and a re-plan plan the whole model, as plan 1 does, because no writer had a migration of them, or no group of the plan before was written.
const listCutArguments = (options, plan, paths) => {
  if (plan === 1 || !holdsAModelOfAPlanBefore(paths.results, plan) || paths.isAReplan) return ["--plan", String(plan)];

  const modelBeforePath = path.join(getPlanFolder(paths.results, plan - 1), MODEL_FILE);
  const unfinished = paths.unfinishedGroups.length ? ["--unfinished", paths.unfinishedGroups.join(",")] : [];
  return ["--classes", options.classes || "", "--plan", String(plan), ...unfinished, ...(fs.existsSync(modelBeforePath) ? ["--before", modelBeforePath] : [])];
};

// The 3 scripts of the finish command, in that order, each with the options it takes.
const listFinishSteps = (options, paths, plan) => [
  { name: "check", script: "checkDesign.mjs", arguments: [...listOptionArguments(options, ["model", "repo", "tree", "base", "review", "decided", "ceiling"]), ...(paths.findings ? ["--findings", paths.findings] : []), ...listShapeReviewArguments(options), ...(options[AUTONOMOUS_SWITCH] ? [`--${AUTONOMOUS_SWITCH}`] : [])] },
  { name: "render", script: "renderDesign.mjs", arguments: [...listOptionArguments(options, ["model", "rounds", "review", "repo", "tree"]), ...listShapeReviewArguments(options), "--out", paths.design] },
  { name: "migration", script: "planMigration.mjs", arguments: [...listOptionArguments(options, ["model", "repo", "tree"]), ...(paths.findings ? ["--findings", paths.findings, ...listOptionArguments(options, ["review"])] : []), ...listCutArguments(options, plan, paths), "--out", paths.migration] },
];

// The scripts exit inside their own code, so each runs as its own process, and its output is read whole.
const runFinishStep = step => {
  const run = spawnSync(process.execPath, [path.join(SCRIPTS_FOLDER, step.script), ...step.arguments], { encoding: "utf8" });
  const lines = run.stdout.split("\n");
  const hasDefect = lines.some(line => line.startsWith(DEFECT_PREFIX));
  const exitCode = run.status ?? DEFECT_EXIT_CODE;
  return { ...run, lines, exitCode: exitCode || (hasDefect ? DEFECT_EXIT_CODE : 0), resultLine: lines.find(line => line.startsWith(RESULT_PREFIX)) };
};

// The finish stop keeps what the step said in the plan folder, so a calling session tells a design defect from a crash.
const stopAtTheStep = (step, run, plan, planFolder) => {
  const says = `${step.script} exited ${run.exitCode}`;
  writeFinishStop(planFolder, { plan, at: step.name, says, exit: run.exitCode, lines: listDefectLinesOfTheRun(run) });
  process.stdout.write(run.stdout);
  process.stderr.write(run.stderr);
  console.log(`stopped\t${step.name}\t${says}`);
  console.log(`${RESULT_PREFIX}${JSON.stringify({ stopped: step.name, exit: run.exitCode })}`);
  process.exit(run.exitCode);
};

const exitWith = message => {
  console.error(message);
  process.exit(STOP_EXIT_CODE);
};

const NO_DECIDED_LIST = Object.freeze({ round: null, decided: [] });

const ROUNDS_FOLDER = "rounds";

// A decided list that is not the list of the input, that names a key no finding of the run holds, a round that is not the round of the run, or a reach key the run cannot guard, was written for another run or cannot be applied, so the finish stops before it writes findings.json or a plan folder; a list whose form is refused stops with exit 2.
const stopOnTheDecidedDefects = (defects, exitCode = DEFECT_EXIT_CODE) => {
  for (const defect of defects) console.log(`${DEFECT_PREFIX}${defect.code}\t${defect.name}\t${defect.sentence}`);
  console.log(`stopped\tdecided\tthe decided list holds ${defects.length} defect(s)`);
  console.log(`${RESULT_PREFIX}${JSON.stringify({ stopped: "decided", exit: exitCode })}`);
  process.exit(exitCode);
};

const createDecidedThroughEntry = shapeItem => ({ run: shapeItem.shapeRun, number: shapeItem.number, displayName: shapeItem.displayName, check: shapeItem.check, decidedThrough: shapeItem.decidedThrough });

// With no --review, the decided list decides items of the shape runs by their finding key, and the design check checks that the model carries each decision; the finish reads the keys that no shape run raised and the items decided through their interface method, which it prints and lists in outcome.json.
const readTheShapeDecisionsOrExit = (options, model) => {
  try {
    const { decidedShapeItems, decidedKeysNotRaised, defects } = resolveDecidedListOnShapeRuns(checkDecidedListForm(readJsonOrStop(path.resolve(options.decided), "decided")), readShapeRunFolders(options[SHAPE_REVIEW_OPTION]), model);
    if (defects.length) stopOnTheDecidedDefects(defects);
    return { decidedKeysNotRaised, decidedThroughInterfaceMethod: decidedShapeItems.filter(shapeItem => shapeItem.decidedThrough).map(createDecidedThroughEntry) };
  } catch (error) {
    if (error instanceof DecidedListStop) return stopOnTheDecidedDefects(error.defects, STOP_EXIT_CODE);
    if (!(error instanceof RoundStop)) throw error;
    return exitWith(error.message);
  }
};

// The run folder of --review with the decisions of the decided list, read once before the 3 scripts, because findings.json and the dispositions of the round both rest on them.
const readTheRunOrExit = (options, model) => {
  if (!options.review) return null;
  try {
    const runFolder = path.dirname(path.resolve(options.review));
    const run = readRunFolder(runFolder, false);
    const decidedList = options.decided ? checkDecidedListForm(readJsonOrStop(path.resolve(options.decided), "decided")) : NO_DECIDED_LIST;
    const roundOfTheRun = findTheRoundOfTheRun(path.join(path.resolve(options.results), ROUNDS_FOLDER), runFolder);
    const { decisionOfFindingMap, decisionOfFindingCheckMap, refreshed, notRefreshedLines, defects } = resolveDecidedList(decidedList, run, createFinderOfTheRunHoldingTheKey(runFolder), roundOfTheRun, readShapeRunFolders(options[SHAPE_REVIEW_OPTION]));
    const reachDefects = findReachDefects(decidedList, LinesFingerprintsOfTheRun.readFrom(runFolder), { run, decisionOfFindingCheckMap, model });
    const allDefects = [...defects, ...reachDefects];
    if (allDefects.length) stopOnTheDecidedDefects(allDefects);
    return { run, decisionOfFindingMap, decisionOfFindingCheckMap, refreshed, notRefreshedLines };
  } catch (error) {
    if (error instanceof DecidedListStop) return stopOnTheDecidedDefects(error.defects, STOP_EXIT_CODE);
    if (!(error instanceof RoundStop)) throw error;
    return exitWith(error.message);
  }
};

// The first finding of the run on 1 item, and on its check where the object names one.
const findFindingOfTheItem = (runInput, number, check) => {
  const item = runInput ? runInput.run.items.find(other => other.number === number) : null;
  if (!item) return null;
  return item.findings.find(finding => !check || finding.check === check) || null;
};

// An entry of findings.json on an item to consider at the method or variable scale gets no step and no object of decisions.findings, so the plan passes it on with the summary of its item in review.md.
const listConsiderationsOfTheEntries = (entries, reviewText) => {
  const summaryOfItemMap = new Map((reviewText === null ? [] : readNamedReviewItems(reviewText)).map(item => [item.number, item.summary || ""]));
  const considerationOfKeyMap = new Map(entries
    .filter(entry => entry.toConsider && !isAText(entry.reason))
    .map(entry => [`${entry.number}\t${entry.check}`, { number: entry.number, displayName: entry.displayName, check: entry.check, says: summaryOfItemMap.get(entry.number) || "" }]));
  return [...considerationOfKeyMap.values()];
};

const readTextIfGiven = textPath => (textPath ? fs.readFileSync(path.resolve(textPath), "utf8") : null);

// The shape runs of --shape-review, each by the number of its folder, as the design check reads them.
const readShapeReviews = options => options[SHAPE_REVIEW_OPTION].map(reviewPath => ({ run: Number(path.basename(path.dirname(path.resolve(reviewPath)))), text: readTextIfGiven(reviewPath) }));

const readNoStepKeys = migrationLines => new Set(migrationLines
  .filter(line => line.startsWith(NO_STEP_PREFIX))
  .map(line => line.split("\t"))
  .map(columns => `${columns[1]}\t${columns[2]}`));

const readModelOfThePlanIfPresent = (resultsFolder, plan) => {
  const modelPath = path.join(getPlanFolder(resultsFolder, plan), MODEL_FILE);
  return plan >= 1 && fs.existsSync(modelPath) ? readDesignModel(modelPath) : null;
};

// The export is cumulative, so the latest earlier ready plan with a decided review file holds every earlier decision.
const findTheEarlierExport = (resultsFolder, plan) => {
  for (let earlierPlan = plan - 1; earlierPlan >= 1; earlierPlan -= 1) {
    const exportPath = path.join(getPlanFolder(resultsFolder, earlierPlan), DECIDED_REVIEW_FILE);
    if (fs.existsSync(exportPath)) return { model: readModelOfThePlanIfPresent(resultsFolder, earlierPlan), decided: readJsonOrStop(exportPath, "decided review").decided || [] };
  }
  return null;
};

const writeTheDecidedReview = (resultsFolder, plan, model, roundInput) => {
  const planFolder = getPlanFolder(resultsFolder, plan);
  const { decidedReview, droppedLines } = buildDecidedReview({
    model,
    modelBefore: readModelOfThePlanIfPresent(resultsFolder, plan - 1),
    plan,
    inputRun: roundInput ? roundInput.run : null,
    entries: roundInput ? roundInput.entries : [],
    readShapeRun: createShapeRunReader(resultsFolder, "not exported"),
    baseCommit: readCommitOfThePlan(planFolder, BASE_COMMIT_FILE),
    planCommit: readCommitOfThePlan(planFolder, PLAN_COMMIT_FILE),
    earlier: findTheEarlierExport(resultsFolder, plan),
    linesFingerprints: roundInput ? LinesFingerprintsOfTheRun.readFrom(roundInput.run.runFolder) : null,
    refreshed: roundInput ? roundInput.refreshed : [],
    decisionOfFindingCheckMap: roundInput ? roundInput.decisionOfFindingCheckMap : new Map(),
  });
  writeJson(path.join(planFolder, DECIDED_REVIEW_FILE), decidedReview);
  for (const line of [...droppedLines, ...decidedReview.decided.filter(staysDecidedWhenTheCodeChanges).map(formatStaysDecidedLine)]) console.log(line);
};

// The items that 2 changes of the tree did not close, read from the shape runs only where the model holds one; the design check already refused each one without its proof.
const listItemsThatDoNotCloseOfTheModel = (model, options) => (holdsAnItemThatDoesNotClose(model) ? listItemsThatDoNotClose(model, readShapeRunFolders(options[SHAPE_REVIEW_OPTION])) : []);

// An item that does not close ends autonomous mode with the outcome stop, whose reason is the code of its question line, because no change of the tree is left to try, and is a question for the user in the mode with a user.
const decideTheOutcome = (questions, openAfterCeiling, itemsThatDoNotClose, isAutonomous) => {
  if (itemsThatDoNotClose.length && isAutonomous) return { word: PLAN_OUTCOMES.STOP, stop: { reason: DEFECT_CODES.ITEM_DOES_NOT_CLOSE, at: itemsThatDoNotClose[0].displayName, says: itemsThatDoNotClose[0].says } };
  if (questions.length || openAfterCeiling.length || itemsThatDoNotClose.length) return { word: PLAN_OUTCOMES.QUESTION, stop: null };
  return { word: PLAN_OUTCOMES.READY, stop: null };
};

// The outcome of the plan with the questions, the shape findings open after the ceiling and the items that do not close that decide it; the shape questions of autonomous mode follow the question ids of the model.
const findTheOutcomeOfThePlan = (model, resultsFolder, shapeQuestions, options) => {
  const questions = [...listQuestionsThatStopThePlan(model), ...listShapeQuestionsThatStopThePlan(shapeQuestions, resultsFolder)];
  const openAfterCeiling = listFindingsThatStopThePlan(model, resultsFolder);
  const doesNotClose = listItemsThatDoNotCloseOfTheModel(model, options);
  return { ...decideTheOutcome(questions, openAfterCeiling, doesNotClose, options[AUTONOMOUS_SWITCH]), questions, openAfterCeiling, doesNotClose };
};

const SHAPE_RUNS_STOP = "shape runs";

const stopTheReadyPlan = (resultsFolder, plan, { at, says, lines }) => {
  writeFinishStop(getPlanFolder(resultsFolder, plan), { plan, at, says, exit: DEFECT_EXIT_CODE, lines });
  for (const line of lines) console.log(line);
  console.log(`stopped\t${at}\t${says}`);
  console.log(`${RESULT_PREFIX}${JSON.stringify({ stopped: at, exit: DEFECT_EXIT_CODE })}`);
  process.exit(DEFECT_EXIT_CODE);
};

// A ready plan goes to the writers, so the finish refuses it, after its 3 steps and before it writes the outcome, while a shape run of the results folder was planned and never judged or was cut, with checks that no answer judged; a plan that ends with a question or a stop goes to no writer and passes.
const stopOnTheShapeRunsNotJudgedOrCut = (resultsFolder, plan) => {
  const notJudged = listShapeRunsNotJudged(resultsFolder);
  const cut = listShapeRunsCut(resultsFolder);
  if (!notJudged.length && !cut.length) return;
  const lines = [
    ...notJudged.map(run => `${DEFECT_PREFIX}${SHAPE_RUN_NOT_JUDGED}\tshape run ${run}\t${describeTheShapeRunNotJudged(resultsFolder, run)}`),
    ...cut.map(run => `${DEFECT_PREFIX}${SHAPE_RUN_CUT}\tshape run ${run}\t${describeTheShapeRunCut(resultsFolder, run)}`),
  ];
  const says = [notJudged.length ? `${notJudged.length} shape run(s) not judged` : null, cut.length ? `${cut.length} shape run(s) cut` : null].filter(Boolean).join(", ");
  stopTheReadyPlan(resultsFolder, plan, { at: SHAPE_RUNS_STOP, says, lines });
};

const stopOnTheAnswerCheck = (model, resultsFolder, plan, options) => {
  const { counts, lines } = runOrExitOnTreeStop(() => checkTheAnswers({
    model, resultsFolder, plan, reviewPath: options.review, repositoryRoot: options.repo, treeCommit: readTreeCommit(options),
    isAStartedPlan: fs.existsSync(path.join(resultsFolder, PLAN_COMMIT_FILE)),
  }));
  if (lines.length) stopTheReadyPlan(resultsFolder, plan, { at: ANSWER_CHECK_STOP, says: `${counts.unchecked} item(s) with no verdict, ${counts.against} item(s) shown wrong${counts.ordered ? `, ${counts.ordered} order(s) of a person not in the model` : ""}`, lines });
  console.log(`${ANSWER_CHECK_STOP}\t${RESULT_PREFIX}${JSON.stringify(counts)}`);
};

// The plan folder keeps the model, the findings and the commits of the plan, the dispositions of the round of its run folder and its outcome, so 2 plans compare by their files.
const writeThePlanFolder = (resultsFolder, plan, model, paths, roundInput, outcome) => {
  const planFolder = getPlanFolder(resultsFolder, plan);
  fs.mkdirSync(planFolder, { recursive: true });
  copyFileIfPresent(path.resolve(paths.model), planFolder);
  if (paths.findings) copyFileIfPresent(paths.findings, planFolder);
  for (const commitFile of [BASE_COMMIT_FILE, PLAN_COMMIT_FILE]) copyFileIfPresent(path.join(path.dirname(path.resolve(paths.model)), commitFile), planFolder);
  copyFileIfPresent(path.join(paths.results, MIGRATION_WORKFLOW_FILE), planFolder);
  if (roundInput) writeJson(path.join(planFolder, DISPOSITIONS_FILE), listRoundDispositions(model, roundInput.run, roundInput));
  writeOutcome(resultsFolder, plan, { word: outcome.word, stop: outcome.stop, questions: outcome.questions, considerations: paths.considerations, openAfterCeiling: outcome.openAfterCeiling, doesNotClose: outcome.doesNotClose, referencesRead: readList(model.decisions.referencesRead), decidedKeysNotRaised: paths.shapeDecisions?.decidedKeysNotRaised, decidedThroughInterfaceMethod: paths.shapeDecisions?.decidedThroughInterfaceMethod });
  if (outcome.word === PLAN_OUTCOMES.READY) writeTheDecidedReview(resultsFolder, plan, model, roundInput);
};

function finishModel() {
  const options = readOptionsOrExit(USAGE, ["model", "repo", "tree", "base", "review", "decided", "results", "rounds", "classes", "ceiling"], ["model", "results"], [SHAPE_REVIEW_OPTION], [AUTONOMOUS_SWITCH]);
  const resultsFolder = path.resolve(options.results);
  const model = readDesignModelOrExit(options.model);
  const plan = Math.max(findLastPlan(resultsFolder), 1);
  const listNotTheInputDefects = findDecidedListNotTheInputDefects(resultsFolder, options.decided, plan);
  if (listNotTheInputDefects.length) stopOnTheDecidedDefects(listNotTheInputDefects);
  const runInput = readTheRunOrExit(options, model);
  const shapeDecisions = !options.review && options.decided ? readTheShapeDecisionsOrExit(options, model) : null;
  // The groups that waited on a stopped group are planned again also with no run folder, because the writer workflow plans only the groups of the migration.
  const unfinishedGroups = listUnfinishedGroupsOfThePlanBefore(model, resultsFolder, plan);
  const entries = runInput ? carryTheFixedFindings(model, resultsFolder, plan, listFindingEntries(model, runInput.run, runInput.decisionOfFindingMap, runInput.decisionOfFindingCheckMap)) : [];
  // An item to consider left as a question to the author is passed on as a consideration, never as a question of the plan, because items to consider on existing code stand in most changes.
  const reviewText = readTextIfGiven(options.review);
  const shapeReviews = readShapeReviews(options);
  const considerations = [
    ...listConsiderations(model, reviewText, shapeReviews, (number, check) => findFindingOfTheItem(runInput, number, check)),
    ...listConsiderationsOfTheEntries(entries, reviewText),
  ];
  // A kept item of a shape run left as a question to the author is the answer of the user in the mode with a user, and a question of the plan in autonomous mode.
  const shapeQuestions = options[AUTONOMOUS_SWITCH] ? listShapeQuestions(model, reviewText, shapeReviews) : [];
  const paths = { model: options.model, results: resultsFolder, design: path.join(resultsFolder, "design.md"), migration: path.join(resultsFolder, "migration.md"), findings: runInput ? path.join(resultsFolder, FINDINGS_FILE) : null, unfinishedGroups, isAReplan: isAReplanOfThePlanBefore(resultsFolder, plan, readList(model.decisions.stops)), considerations, shapeQuestions, shapeDecisions };
  if (runInput) writeJson(paths.findings, entries);

  const steps = listFinishSteps(options, paths, plan);
  let migrationLines = [];
  for (const step of steps) {
    const run = runFinishStep(step);
    if (run.exitCode) stopAtTheStep(step, run, plan, getPlanFolder(resultsFolder, plan));
    for (const line of run.lines.filter(line => line.startsWith(QUESTION_PREFIX))) console.log(line);
    console.log(`${step.name}\t${run.resultLine}`);
    if (step.name === "migration") migrationLines = run.lines;
  }
  const outcome = findTheOutcomeOfThePlan(model, resultsFolder, paths.shapeQuestions, options);
  if (outcome.word === PLAN_OUTCOMES.READY) {
    stopOnTheShapeRunsNotJudgedOrCut(resultsFolder, plan);
    stopOnTheAnswerCheck(model, resultsFolder, plan, options);
  }
  const roundInput = runInput ? { ...runInput, entries, noStepKeys: readNoStepKeys(migrationLines) } : null;
  for (const line of runInput ? runInput.notRefreshedLines : []) console.log(line);
  for (const decidedKey of shapeDecisions ? shapeDecisions.decidedKeysNotRaised : []) console.log(formatDecidedKeyNotRaisedLine(decidedKey));
  for (const entry of shapeDecisions ? shapeDecisions.decidedThroughInterfaceMethod : []) console.log(formatDecidedThroughInterfaceMethodLine(entry));
  writeThePlanFolder(resultsFolder, plan, model, paths, roundInput, outcome);
  removeFinishStop(getPlanFolder(resultsFolder, plan));
  console.log(`${RESULT_PREFIX}${JSON.stringify({ steps: steps.length, design: paths.design, migration: paths.migration, plan, outcome: outcome.word, ...(paths.findings ? { findings: paths.findings } : {}), ...(shapeDecisions ? { decidedKeysNotRaised: shapeDecisions.decidedKeysNotRaised.length, decidedThroughInterfaceMethod: shapeDecisions.decidedThroughInterfaceMethod.length } : {}) })}`);
  console.log(formatPlanLine(plan, outcome.word, resultsFolder));
}

runOrExitOnRunFileStop(finishModel);
