import fs from "node:fs";
import path from "node:path";
import { AbstractionsFile } from "../../abstractions/file/AbstractionsFile.mjs";
import { MAXIMUM_CALLS_OF_A_STAGE } from "../../ask/CostPlan.mjs";
import { createKeyOfTheQuestion } from "../../abstractions/TargetAbstractionIds.mjs";
import { SlotName, SlotStage } from "../../checks/Slots.mjs";
import { CHANGE_MODES } from "../../code/index.mjs";
import { writeJsonFile } from "../../files/jsonFile.mjs";
import { createFilterOfTheRun } from "./choice/FilterOfTheRun.mjs";
import { getAgentOfTheReview } from "./AgentsOfTheReview.mjs";
import { createGivenOfAnotherFilter } from "./ChoiceOfTheJudgeCalls.mjs";
import {
  buildCostPlan, COST_PLAN_FILE, estimateCostTotals, estimateFilesJudgedWholeCost, estimateVariableJudgeCost, formatCostPlanLine, FULL_COST_PLAN_FILE, SCALES_OF_THE_SCALES_RUN,
} from "./cost/CostPlan.mjs";
import { listPlannedCalls } from "./cost/PlannedCalls.mjs";
import { asksForTheIoRules, writeTextOfTheIoSummary } from "./IoRuleScreen.mjs";
import { listTextsOfTheScreenBatches } from "./PresenceScreen.mjs";

const SCREEN_OF_THE_PRESENCE = "screen-presence";

const countBytes = text => Buffer.byteLength(text, "utf8");

const measureScreens = given => ({
  presence: listTextsOfTheScreenBatches(given).map(countBytes),
  ioRules: asksForTheIoRules(given) ? [countBytes(writeTextOfTheIoSummary(given))] : [],
});

const estimateTotals = given => estimateCostTotals(listPlannedCalls(given), measureScreens(given));

// What the review of the larger scales alone would cost. A document has no method, so it has no such choice.
function estimateScalesRun(given) {
  const filter = createFilterOfTheRun(given);
  if (given.runFacts.mode === CHANGE_MODES.DOCUMENT || filter.keepsOnlyScalesAmong(SCALES_OF_THE_SCALES_RUN)) return null;
  return { scales: SCALES_OF_THE_SCALES_RUN, ...estimateTotals(createGivenOfAnotherFilter(given, filter.copyWithScales(SCALES_OF_THE_SCALES_RUN))) };
}

const estimateVariableJudge = (plannedCalls, { mode }) => (mode === CHANGE_MODES.SHAPE ? estimateVariableJudgeCost(plannedCalls) : null);

function estimateFilesJudgedWhole(plannedCalls, { wholeFiles }) {
  if (wholeFiles === undefined) return null;
  return estimateFilesJudgedWholeCost(wholeFiles, plannedCalls.filter(call => call.isAboutAFileJudgedWhole || wholeFiles.renamed.includes(call.path)));
}

function createCostPlan(given) {
  const plannedCalls = listPlannedCalls(given);
  return buildCostPlan({
    plannedCalls,
    screens: measureScreens(given),
    filter: createFilterOfTheRun(given).convertToFields(),
    scalesRun: estimateScalesRun(given),
    waves: Math.max(1, Math.ceil(plannedCalls.length / MAXIMUM_CALLS_OF_A_STAGE)),
    variableJudge: estimateVariableJudge(plannedCalls, given.runFacts),
    wholeFiles: estimateFilesJudgedWhole(plannedCalls, given.runFacts),
  });
}

const createFullCostPlan = given => createCostPlan(createGivenOfAnotherFilter(given, createFilterOfTheRun(given).createForTheWholeRun()));

// A run that is planned again with no filter keeps no full plan of the run before.
function writeOrRemoveTheFullPlan(filePath, costPlan, given) {
  if (costPlan.filter === null) fs.rmSync(filePath, { force: true });
  else writeJsonFile(filePath, createFullCostPlan(given));
}

const createStepKey = (agent, target) => JSON.stringify([agent, createKeyOfTheQuestion(target)]);

const withJudgeCalls = (given, judgeCalls) => ({ ...given, runFacts: { ...given.runFacts, judgeCalls } });

// The cost of what a run started before has not asked yet.
function createCostPlanOfTheRest(given, callsLeft) {
  const openStepKeys = new Set(callsLeft.listOpenSteps().map(({ agent, target }) => createStepKey(agent, target)));
  const selectOpen = readRole => given.runFacts.judgeCalls.filter(judgeCall => openStepKeys.has(createStepKey(getAgentOfTheReview(readRole(judgeCall)).agent, judgeCall.target)));
  const plannedCalls = listPlannedCalls(withJudgeCalls(given, selectOpen(({ judgeType }) => judgeType)));
  return buildCostPlan({
    plannedCalls,
    screens: {
      presence: listTextsOfTheScreenBatches(withJudgeCalls(given, selectOpen(() => SCREEN_OF_THE_PRESENCE))).map(countBytes),
      ioRules: callsLeft.waitsForThePreparation() ? [countBytes(writeTextOfTheIoSummary(given))] : [],
    },
    filter: createFilterOfTheRun(given).convertToFields(),
    waves: Math.max(1, Math.ceil(plannedCalls.length / MAXIMUM_CALLS_OF_A_STAGE)),
    openCalls: {
      refuterCalls: callsLeft.countOpenSendings(SlotName.REFUTE),
      verifierCalls: callsLeft.countOpenSendings(SlotName.VERIFY),
      finderCalls: callsLeft.countOpenSendings(SlotStage.ANSWER_QUESTIONS) + callsLeft.countOpenSendings(SlotStage.ANSWER_LOWERED_FINDINGS),
    },
  });
}

// Writes cost-plan.json, and cost-plan-full.json where the run has a filter, and gives { lines, costPlan }: the lines for the user and what the RESULT line holds. The files hold the cost of the whole run. The line names what callsLeft holds, where the run folder has answers from before.
export function writeCostPlanOfTheReview(runFolder, { abstractionsFile, enrichments, runFacts }, callsLeft) {
  const given = { abstractionsFile: new AbstractionsFile(abstractionsFile), enrichments, runFacts };
  const costPlan = createCostPlan(given);
  writeJsonFile(path.join(runFolder, COST_PLAN_FILE), costPlan);
  writeOrRemoveTheFullPlan(path.join(runFolder, FULL_COST_PLAN_FILE), costPlan, given);

  const line = callsLeft === undefined ? formatCostPlanLine(costPlan) : formatCostPlanLine(createCostPlanOfTheRest(given, callsLeft), callsLeft.answeredCount);
  return { lines: [line], costPlan: line };
}
