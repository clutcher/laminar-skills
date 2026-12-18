import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { readDesignModelOrExit, readOptionsOrExit, readWholeNumberOrExit, runOrExitOnTreeStop } from "./command/CommandLine.mjs";
import { readCurrentTree } from "./migration/CurrentTree.mjs";
import { carryTheModel } from "./plan/CarriedModel.mjs";
import { listUnfinishedGroupsOfThePlan } from "./plan/FixedFindings.mjs";
import { readTheInputDecidedList } from "./plan/InputDecidedList.mjs";
import { readList } from "./model/DesignModel.mjs";
import { MODEL_FILE, PLAN_OUTCOMES, SelfCheckStop, formatPlanLine, hasAWriterRunOfThePlan, isAReplanOfThePlanBefore, readSelfCheckOfThePlan, writeOutcome } from "./plan/PlanFolder.mjs";
import { choosePlan, isReadyOnAnotherBase, keepTheModelAsPlan1, writeTheStartOfThePlan } from "./plan/PlanState.mjs";
import { MOST_CONSECUTIVE_PLANS, REPLAN_CAP_REASON, StopListStop, carryTheAnswersIntoTheStops, checkStopListForm, countConsecutivePlans, findFirstPlanOfTheChain, formatThePossibleDuplicate, formatTheStop, holdsAStoppedGroup, isAPlanThatCommittedAStoppedGroup, isAStopNotTriedAgain, isAnAnswerOfACommittedGroup, leaveOutTheRecordedStops, listAnswersOfTheStoppedGroups, listItemsOfTheSelfCheck, listSecondStops, listWaitingItems, readPlanOfTheStop, recordTheStops } from "./plan/StopList.mjs";

const USAGE = "usage: node startPlan.mjs --results <results folder> --repo <repository root> [--base <commit>] [--run <run folder>] [--stop <stop list>] [--decided <decided list>] [--plan-cap <plans in a row>] [--last] [--autonomous]";

const FAILED_EXIT_CODE = 2;

const ENDED_EXIT_CODE = 1;

const WAITING_EXIT_CODE = 3;

const BASE_MISSING = "base-missing";

const OLDER_FOLDER_LINE = `older results folder: the folder held ${MODEL_FILE} and no plans/ folder, so its model is plan 1 and this start is plan 2; a new design starts in an empty results folder, and the model is written after the start command`;

const failWith = message => {
  console.error(message);
  process.exit(FAILED_EXIT_CODE);
};

const resolveCommit = (repositoryRoot, name) => {
  const result = spawnSync("git", ["rev-parse", "--verify", "--quiet", `${name}^{commit}`], { cwd: repositoryRoot, encoding: "utf8" });
  return result.status === 0 ? result.stdout.trim() : null;
};

const readHeadCommitOrExit = repositoryRoot => resolveCommit(repositoryRoot, "HEAD") ?? failWith(`repo: git cannot read the head of ${repositoryRoot}`);

const readStopListOrExit = stopPath => {
  if (!stopPath) return [];
  try {
    return checkStopListForm(JSON.parse(fs.readFileSync(path.resolve(stopPath), "utf8")));
  } catch (error) {
    return failWith(error instanceof StopListStop ? error.message : `stop: cannot read ${stopPath}: ${error.message}`);
  }
};

const readInputDecidedListOrExit = decidedPath => {
  try {
    return readTheInputDecidedList(decidedPath);
  } catch (error) {
    return failWith(`decided: cannot read ${decidedPath}: ${error.message}`);
  }
};

const readInputOrExit = () => {
  const options = readOptionsOrExit(USAGE, ["results", "repo", "base", "run", "stop", "decided", "plan-cap"], ["results", "repo"], [], ["autonomous", "last"]);
  const planCap = readWholeNumberOrExit(USAGE, options["plan-cap"], "plan-cap") ?? MOST_CONSECUTIVE_PLANS;
  const resultsFolder = path.resolve(options.results);
  const repositoryRoot = path.resolve(options.repo);
  const headCommit = readHeadCommitOrExit(repositoryRoot);
  const modelPath = path.join(resultsFolder, MODEL_FILE);
  const hasModel = fs.existsSync(modelPath);
  if (options.stop && !hasModel) failWith(`stop: ${modelPath} holds no model, so no writer of an earlier plan can have stopped`);
  return {
    options,
    planCap,
    resultsFolder,
    repositoryRoot,
    headCommit,
    model: hasModel ? readDesignModelOrExit(modelPath) : null,
    givenModel: hasModel ? JSON.parse(fs.readFileSync(modelPath, "utf8")) : null,
    givenStopList: readStopListOrExit(options.stop),
    inputDecidedList: readInputDecidedListOrExit(options.decided),
    asksForAnswers: Boolean(options.stop) || options.last,
  };
};

const listStoppedGroupsOfThePlan = (recordedStops, plan, stopList) => new Set([
  ...recordedStops.filter(stop => readPlanOfTheStop(stop) === plan && !isAnAnswerOfACommittedGroup(stop)).map(stop => stop.group),
  ...stopList.filter(stopped => !isAnAnswerOfACommittedGroup(stopped)).map(stopped => stopped.group),
]);

const listWaitingItemsOfThePlanChain = (resultsFolder, plan, recordedStops, givenStopList) => {
  const lists = [];
  for (let planOfTheItems = findFirstPlanOfTheChain(recordedStops, plan); planOfTheItems < plan; planOfTheItems++) {
    const stoppedGroups = listStoppedGroupsOfThePlan(recordedStops, planOfTheItems, planOfTheItems === plan - 1 ? givenStopList : []);
    const items = listItemsOfTheSelfCheck(readSelfCheckOfThePlan(resultsFolder, planOfTheItems), stoppedGroups, planOfTheItems);
    lists.push(listWaitingItems(items, recordedStops.filter(stop => readPlanOfTheStop(stop) >= planOfTheItems), givenStopList));
  }
  return { waitingItems: leaveOutTheRecordedStops(lists.flatMap(list => list.waitingItems), []), possibleDuplicates: lists.flatMap(list => list.possibleDuplicates) };
};

const collectTheStops = ({ resultsFolder, model, givenModel, givenStopList, asksForAnswers }, { plan }) => {
  const recordedStops = readList(givenModel?.decisions?.stops);
  const stopsOfThePlanBefore = recordedStops.filter(stop => readPlanOfTheStop(stop) === plan - 1);
  const { waitingItems, possibleDuplicates } = model ? listWaitingItemsOfThePlanChain(resultsFolder, plan, recordedStops, givenStopList) : { waitingItems: [], possibleDuplicates: [] };
  const answersOfTheStoppedGroups = givenStopList.length ? listAnswersOfTheStoppedGroups(readSelfCheckOfThePlan(resultsFolder, plan - 1), givenStopList, plan - 1) : [];
  const carried = carryTheAnswersIntoTheStops(givenStopList, answersOfTheStoppedGroups);
  const stopList = asksForAnswers ? [...carried.stopList, ...waitingItems] : [];
  return {
    recordedStops,
    waitingItems,
    possibleDuplicates,
    addedAnswers: carried.added,
    stopList,
    newStops: leaveOutTheRecordedStops(stopList, stopsOfThePlanBefore),
    isAnsweringAlready: stopsOfThePlanBefore.length > 0,
  };
};

const printTheStops = (label, stops) => {
  console.log(`${label}: ${stops.length}`);
  for (const stopped of stops) console.log(formatTheStop(stopped));
};

const printThePossibleDuplicates = possibleDuplicates => {
  for (const possible of possibleDuplicates) console.log(formatThePossibleDuplicate(possible));
};

const exitWithTheWaitingItems = (says, { stopList, possibleDuplicates }) => {
  console.log(`held: ${says}`);
  printThePossibleDuplicates(possibleDuplicates);
  printTheStops("held items of committed groups", stopList);
  process.exit(WAITING_EXIT_CODE);
};

const holdTheItemsOrGoOn = ({ options, asksForAnswers }, stops) => {
  if (!asksForAnswers || stops.isAnsweringAlready || holdsAStoppedGroup(stops.stopList)) return;
  if (options.last && !stops.stopList.length) exitWithTheWaitingItems("no item is held, so no last plan is needed and no plan starts", stops);
  if (!options.last && stops.stopList.length) exitWithTheWaitingItems("no group stopped, so these items start no plan alone; they join the next plan that a stopped group needs, or the last plan of the plan chain with --last, and every start lists them until then", stops);
};

const endAtTheStartOrExit = ({ options, resultsFolder }, { plan, isInProgress, takesTheModelAsPlan1 }, stop, message) => {
  if (isInProgress) failWith(`${message}; plan ${plan} stays in progress as it was`);
  if (!options.autonomous) failWith(message);
  if (takesTheModelAsPlan1) keepTheModelAsPlan1(resultsFolder);
  writeOutcome(resultsFolder, plan, { word: PLAN_OUTCOMES.STOP, stop });
  console.log(formatPlanLine(plan, PLAN_OUTCOMES.STOP, resultsFolder));
  process.exit(ENDED_EXIT_CODE);
};

const refuseAtTheCapIfReached = (input, chosen, stops) => {
  const { plan } = chosen;
  const { planCap } = input;
  const hasCommittedAStoppedGroup = planInTheChain => isAPlanThatCommittedAStoppedGroup(stops.recordedStops, planInTheChain, readSelfCheckOfThePlan(input.resultsFolder, planInTheChain).map(group => group.group));
  const consecutivePlanCount = countConsecutivePlans(stops.recordedStops, plan, countedPlan => hasAWriterRunOfThePlan(input.resultsFolder, countedPlan), hasCommittedAStoppedGroup);
  if (stops.isAnsweringAlready || !stops.newStops.length || consecutivePlanCount <= planCap) return;

  const says = `plan ${plan} would be plan ${consecutivePlanCount} in a row that answers stops, and ${planCap} are allowed; pass --plan-cap <number> above ${planCap} to start it`;
  if (!holdsAStoppedGroup(stops.stopList)) exitWithTheWaitingItems(`plan cap reached, ${says}; the items stay open`, stops);
  printTheStops("open stops", stops.stopList);
  printThePossibleDuplicates(stops.possibleDuplicates);
  endAtTheStartOrExit(input, chosen, { reason: REPLAN_CAP_REASON, at: `plan ${plan}`, says }, `${REPLAN_CAP_REASON}: ${says}`);
};

const resolveTheBaseOrEnd = (input, chosen) => {
  const { options, repositoryRoot, headCommit } = input;
  if (!options.base && !options.run) return headCommit;

  const baseCommit = options.base ? resolveCommit(repositoryRoot, options.base) : null;
  if (baseCommit) return baseCommit;
  const says = options.base ? `git cannot resolve the base ${options.base} in ${repositoryRoot}` : "a run folder needs the base commit, and the input gives no base";
  return endAtTheStartOrExit(input, chosen, { reason: BASE_MISSING, at: "base", says }, `base: ${says}`);
};

const printTheSecondStops = secondStops => {
  for (const stop of secondStops) console.log(["second stop", stop.at, `plans ${stop.earlierPlan} and ${stop.plan}`, stop.says].join("\t"));
};

const printTheStopsNotTriedAgain = stops => {
  for (const stop of stops) console.log(["not tried again", stop.at, `no writer of plan ${stop.plan} ran, so this is no second stop`].join("\t"));
};

const endAtANewSecondStop = (input, chosen, newSecondStops) => {
  if (!input.options.autonomous || !newSecondStops.length) return;
  const [{ reason, at, says }] = newSecondStops;
  printTheSecondStops(newSecondStops);
  endAtTheStartOrExit(input, chosen, { reason, at, says }, `second stop: ${at}`);
};

const carryIntoThePlan = (input, chosen, stops, baseCommit) => {
  const { options, resultsFolder, repositoryRoot, headCommit, model, givenModel } = input;
  const { plan, isInProgress } = chosen;
  const answersStops = Boolean(options.stop) || stops.stopList.length > 0;
  const isAReplan = !answersStops && isAReplanOfThePlanBefore(resultsFolder, plan, stops.recordedStops, headCommit);
  if (isInProgress || isAReplan) return { carriedModel: givenModel, counts: null, isAReplan, answersStops };

  const unfinishedGroups = listUnfinishedGroupsOfThePlan(model, resultsFolder, plan - 1, recordTheStops([], stops.stopList, plan - 1), stops.recordedStops);
  const isANewChange = !options.run && !answersStops && isReadyOnAnotherBase(resultsFolder, chosen, baseCommit);
  const { model: carriedModel, counts } = runOrExitOnTreeStop(() => carryTheModel(givenModel, readCurrentTree(repositoryRoot, headCommit), unfinishedGroups, isANewChange));
  return { carriedModel, counts, isAReplan, answersStops };
};

const addTheStops = (model, stops, stoppedPlan) => {
  const recorded = recordTheStops(stops.recordedStops, stops.newStops, stoppedPlan);
  return recorded.length ? { ...model, decisions: { ...model.decisions, stops: recorded } } : model;
};

const printTheStart = (input, { plan, takesTheModelAsPlan1 }, baseCommit) => {
  console.log(`plan: ${plan}`);
  console.log(`base commit: ${baseCommit}`);
  console.log(`plan commit: ${input.headCommit}`);
  if (takesTheModelAsPlan1) console.log(OLDER_FOLDER_LINE);
};

const printTheCarriedWork = (input, { plan }, stops, { counts, isAReplan }) => {
  printThePossibleDuplicates(stops.possibleDuplicates);
  for (const item of stops.addedAnswers) console.log(`self-check answer of the stopped group ${item.group} added to its stop: ${item.stop.at}`);
  if (input.asksForAnswers && stops.waitingItems.length) console.log(`collected: ${stops.waitingItems.length} answers of committed groups from self-check.json of the plans of the plan chain join the stop list`);
  if (!input.asksForAnswers && stops.waitingItems.length) printTheStops("held items of committed groups", stops.waitingItems);
  if (isAReplan) console.log(`re-plan: plan ${plan - 1} wrote no group on the plan commit ${input.headCommit}, so this plan carries nothing and plans the whole model`);
  if (counts) console.log(`carried: ${Object.entries(counts).map(([key, count]) => `${key} ${count}`).join(" · ")}`);
};

const startTheFirstPlan = (input, chosen) => {
  const { resultsFolder, headCommit, inputDecidedList } = input;
  const baseCommit = resolveTheBaseOrEnd(input, chosen);
  writeTheStartOfThePlan(resultsFolder, chosen, { baseCommit, headCommit, inputDecidedList, model: null });
  printTheStart(input, chosen, baseCommit);
  console.log(`RESULT ${JSON.stringify({ plan: chosen.plan, later: false, replan: false })}`);
};

const startALaterPlan = (input, chosen, stops) => {
  const { resultsFolder, headCommit, inputDecidedList } = input;
  const stoppedPlan = chosen.plan - 1;
  const hasAWriterRun = hasAWriterRunOfThePlan(resultsFolder, stoppedPlan);
  const baseCommit = resolveTheBaseOrEnd(input, chosen);
  endAtANewSecondStop(input, chosen, listSecondStops(stops.recordedStops, stops.newStops, stoppedPlan, hasAWriterRun));
  const carried = carryIntoThePlan(input, chosen, stops, baseCommit);
  const startedModel = addTheStops(carried.carriedModel, stops, stoppedPlan);
  const secondStops = listSecondStops(stops.recordedStops, stops.stopList, stoppedPlan, hasAWriterRun);

  writeTheStartOfThePlan(resultsFolder, chosen, { baseCommit, headCommit, inputDecidedList, model: startedModel });
  printTheStart(input, chosen, baseCommit);
  printTheCarriedWork(input, chosen, stops, carried);
  printTheSecondStops(secondStops);
  printTheStopsNotTriedAgain(recordTheStops([], stops.stopList, stoppedPlan).filter(stop => !isAnAnswerOfACommittedGroup(stop) && isAStopNotTriedAgain(stop, stops.recordedStops, hasAWriterRun)));
  console.log(`RESULT ${JSON.stringify({ plan: chosen.plan, later: !carried.isAReplan, replan: carried.isAReplan, carried: carried.counts, stops: carried.answersStops ? startedModel.decisions?.stops?.length ?? 0 : null, secondStops: secondStops.length })}`);
};

const startPlan = () => {
  const input = readInputOrExit();
  const chosen = choosePlan(input.resultsFolder);
  const stops = collectTheStops(input, chosen);
  holdTheItemsOrGoOn(input, stops);
  refuseAtTheCapIfReached(input, chosen, stops);
  if (input.model) startALaterPlan(input, chosen, stops);
  else startTheFirstPlan(input, chosen);
};

try {
  startPlan();
} catch (error) {
  failWith(error instanceof SelfCheckStop ? error.message : `start: ${error.message}`);
}
