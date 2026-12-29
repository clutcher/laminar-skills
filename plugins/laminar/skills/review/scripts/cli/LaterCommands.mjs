import fs from "node:fs";
import path from "node:path";
import { readJsonFile } from "../files/jsonFile.mjs";
import { ABSTRACTIONS_FILE } from "../abstractions/Abstraction.mjs";
import { readAbstractionsFileOfTheRun } from "../enrichments/file/AbstractionsFileReading.mjs";
import { holdsAnswersOfAModel, holdsFrozenAnswers, listSavedAnswers } from "../ask/AnswerFolder.mjs";
import { addUpStageCosts, formatCostLine } from "../ask/CostPlan.mjs";
import { estimateExtractionCost } from "../document/abstractions/text/ExtractionCostEstimation.mjs";
import { stopOnAChangedSource } from "../run-files/sources/SourceHashes.mjs";
import { stopWhereTheCoverageReportIsMissing } from "../document/abstractions/DocumentAbstractionsStep.mjs";
import { OUTLINE_FILE } from "../document/extract/DocumentOutline.mjs";
import { FOUND_FILE } from "../document/abstractions/found/FoundText.mjs";
import { countCallsOfTheTextStages } from "../document/abstractions/text/TextStageStep.mjs";
import { findGitWorkingTree } from "../document/files/GitWorkingTree.mjs";
import { holdsAFoundFile } from "../report/FoundFileCounts.mjs";
import { FINDINGS_FILE, REPORT_FILE } from "../report/ReviewResult.mjs";
import { asksByFailure, readRunFactsIfPresent } from "../run-files/RunFactsFile.mjs";
import { RESULTS_FILE } from "../results/CheckResults.mjs";
import { listCheckResultsAsRuled } from "../results/StandingFindings.mjs";
import { CheckState } from "../checks/check-result/CheckState.mjs";
import { approveThePlan, createProgressWithNoReturn, listTheOpenCalls, readOpenStage, saveReturnOfTheOpenStage } from "./OpenStage.mjs";
import { freezeAnswersOfTheEarlierSteps, PlannedRun } from "./PlannedRun.mjs";
import { CallsLeftToAsk } from "./CallsLeftToAsk.mjs";
import { createResult } from "./ResultLine.mjs";
import { writeResultsOfTheRun } from "./ResultsWriting.mjs";
import { createRunPlan, findTheWayOfAFormerStepAlone, isApproved, readPlannedRunOfThePlan, readRunPlan, RUN_PLAN_FILE, writeRunPlan } from "./RunPlan.mjs";
import { RunStop } from "./RunStop.mjs";

function stopWhereTheAbstractionsFileIsMissing(runFolder) {
  const abstractionsPath = path.join(runFolder, ABSTRACTIONS_FILE);
  if (!fs.existsSync(abstractionsPath)) throw new RunStop(`${abstractionsPath} is missing; run extract first`);
}

function findProjectRoot(runFolder, workingFolder) {
  const { sourceRoot } = readAbstractionsFileOfTheRun(path.join(runFolder, ABSTRACTIONS_FILE));
  return findGitWorkingTree(path.resolve(runFolder, sourceRoot)) ?? workingFolder;
}

function createPlanChoices(runFolder, options, workingFolder) {
  return {
    projectRoot: findProjectRoot(runFolder, workingFolder),
    checksFolder: options.checksFolder === undefined ? undefined : path.resolve(workingFolder, options.checksFolder),
    sessionAgentsFolder: path.join(workingFolder, ".claude", "agents"),
    filter: { checkIds: options.only === undefined ? (options.checks ?? []) : [options.only.checkId], idPrefixes: options.under ?? [] },
    only: options.only,
  };
}

function listCostsOfTheExtraction(runFolder) {
  const outlinePath = path.join(runFolder, OUTLINE_FILE);
  if (!fs.existsSync(outlinePath)) return [];
  return estimateExtractionCost(countCallsOfTheTextStages(readJsonFile(outlinePath)));
}

function stopOnAStepAloneAmongAnswersOfAModel(runFolder, { only }) {
  if (only === undefined || !holdsAnswersOfAModel(runFolder)) return;
  const way = findTheWayOfAFormerStepAlone(runFolder) ?? "start a new run folder for it";
  throw new RunStop(`the run folder ${runFolder} holds answers of a model, and the step ${only.checkId}/${only.stepName} alone never writes into such a folder; ${way}`);
}

function stopOnAFullPlanAmongFrozenAnswers(runFolder, { only }) {
  if (only !== undefined || !holdsFrozenAnswers(runFolder)) return;
  throw new RunStop(`the run folder ${runFolder} holds frozen answers of a step alone, and a full plan would take them for answers of a model; start a new run folder for it`);
}

function stopOnAStepThatNoPairAsks({ only }, plannedRun) {
  if (only === undefined || plannedRun.pairs.length > 0) return;
  const causes = listCausesOfTheLeftOutTargets(plannedRun.unsent, only.checkId);
  const leftOut = causes.length === 0 ? "" : `; targets of the check are left out as ${causes.join(", ")}`;
  throw new RunStop(`no abstraction of the run is asked the step ${only.checkId}/${only.stepName}; where the step reads earlier answers, give them with --answers${leftOut}`);
}

const listCausesOfTheLeftOutTargets = (unsent, checkId) => [...new Set(unsent
  .filter(left => left.checkId === checkId)
  .flatMap(({ notCheckedReason, differingReasons = [notCheckedReason] }) => differingReasons.map(reason => reason.cause)))];

const formatNarrowingThatMatchesNothing = ({ conventionsFile, abstractionIdPrefix }) => `plan: ${conventionsFile} names the prefix \`${abstractionIdPrefix}\`, which matched nothing in this run`;

const SECOND_LOOK_COST_LINE = "plan: the second look asks about the findings and the covered paths, whose number is known only after the answers; the cost line counts 1 call for each pair at each of its stages, which is an upper bound where no pair gives more than 1 finding or covered path";

// Nothing where the run folder holds no answer of this plan, because the whole plan is then left.
function findCallsLeftToAsk(runFolder, plannedRun, { only }) {
  if (only !== undefined || listSavedAnswers(runFolder).length === 0) return undefined;
  const callsLeft = new CallsLeftToAsk(plannedRun);
  return callsLeft.answeredCount === 0 ? undefined : callsLeft;
}

function createPlanResult(runFolder, plan, { stageCosts, questionCosts, answeredCount, narrowingsThatMatchNothing, hasASecondLook }) {
  const costOfTheQuestions = addUpStageCosts(questionCosts);
  return {
    lines: [
      `plan: ${costOfTheQuestions.calls} question call(s) for ${plan.pairs.length} pair(s) of a check and an abstraction, ${plan.unsent.length} pair(s) not asked`,
      `plan: at most ${costOfTheQuestions.mostCalls} question call(s), because a call with no answer or with an answer of a wrong form is asked again`,
      ...(answeredCount === 0 ? [] : [`plan: ${answeredCount} call(s) of this run folder have their answer and are not asked again`]),
      ...narrowingsThatMatchNothing.map(formatNarrowingThatMatchesNothing),
      formatCostLine(stageCosts, plan.filter),
      ...(hasASecondLook ? [SECOND_LOOK_COST_LINE] : []),
    ],
    result: createResult("plan", runFolder, [RUN_PLAN_FILE], {
      ...costOfTheQuestions,
      stageCosts,
      notAsked: plan.unsent.length,
      approved: isApproved(plan),
    }),
  };
}

export async function runPlanCommand(runFolder, options, workingFolder) {
  stopWhereTheAbstractionsFileIsMissing(runFolder);
  if (asksByFailure(readRunFactsIfPresent(runFolder))) stopWhereTheCoverageReportIsMissing(runFolder);
  stopOnAChangedSource(runFolder);
  stopOnAStepAloneAmongAnswersOfAModel(runFolder, options);
  stopOnAFullPlanAmongFrozenAnswers(runFolder, options);

  const choices = createPlanChoices(runFolder, options, workingFolder);
  if (options.answersFile !== undefined) await freezeAnswersOfTheEarlierSteps(runFolder, choices, path.resolve(workingFolder, options.answersFile));
  const plannedRun = await PlannedRun.readFromTheChoices(runFolder, choices);
  stopOnAStepThatNoPairAsks(choices, plannedRun);

  const questionCosts = plannedRun.estimateCosts();
  const plan = createRunPlan(runFolder, choices, plannedRun, [...listCostsOfTheExtraction(runFolder), ...questionCosts]);
  writeRunPlan(runFolder, plan);

  const callsLeft = findCallsLeftToAsk(runFolder, plannedRun, choices);
  const costsOfTheRest = callsLeft?.estimateCosts();
  const costsOfThePlan = costsOfTheRest === undefined
    ? { stageCosts: plan.stageCosts, questionCosts, answeredCount: 0 }
    : { stageCosts: costsOfTheRest, questionCosts: costsOfTheRest, answeredCount: callsLeft.answeredCount };
  const { narrowingsThatMatchNothing } = plannedRun;
  return { ...createPlanResult(runFolder, plan, { ...costsOfThePlan, narrowingsThatMatchNothing, hasASecondLook: plannedRun.hasASecondLook() }), callsLeft };
}

function runTheChosenMove(runFolder, options, plan, plannedRun, workingFolder) {
  if (options.approved) return createProgressWithNoReturn(approveThePlan(runFolder, plan, plannedRun));
  if (options.returnFile === undefined) return createProgressWithNoReturn(readOpenStage(runFolder, plan));
  return saveReturnOfTheOpenStage(runFolder, plan, plannedRun, path.resolve(workingFolder, options.returnFile));
}

function createNextResult(runFolder, { openStage, answerCounts }) {
  const savedLine = `next: ${answerCounts.saved} answer(s) saved, ${answerCounts.refused} refused for a wrong form, ${answerCounts.withNoAnswer} call(s) with no answer`;
  if (openStage === undefined) {
    return {
      lines: [savedLine, "next: all stages are done; run results"],
      result: createResult("next", runFolder, [RUN_PLAN_FILE], { done: true, answers: answerCounts }),
    };
  }

  const { stage, callCount, workflowCall } = openStage;
  return {
    lines: [savedLine, `next: stage ${stage} is open with ${callCount} call(s) in ${workflowCall.files.join(", ")}`],
    result: createResult("next", runFolder, [RUN_PLAN_FILE, ...workflowCall.files], {
      done: false,
      answers: answerCounts,
      stage,
      calls: callCount,
      workflow: workflowCall.workflow,
      workflowArgs: workflowCall.args,
    }),
  };
}

export async function runNextCommand(runFolder, options, workingFolder) {
  const plan = readRunPlan(runFolder);
  stopOnAChangedSource(runFolder);
  const plannedRun = await readPlannedRunOfThePlan(runFolder, plan);
  if (plan.openStage !== undefined) listTheOpenCalls(runFolder, plan, plannedRun);
  return createNextResult(runFolder, runTheChosenMove(runFolder, options, plan, plannedRun, workingFolder));
}

async function readRunToDecide(runFolder) {
  const plan = readRunPlan(runFolder);
  const plannedRun = await readPlannedRunOfThePlan(runFolder, plan);
  if (plan.openStage !== undefined) listTheOpenCalls(runFolder, plan, plannedRun);
  return { plan, plannedRun };
}

// Writes results.json from the answers that the run folder holds, and in a review by failure also the report from it, which counts each check with no answer as not judged.
export async function writeResultsOfThePlan(runFolder, options, workingFolder) {
  return writeResults(runFolder, options, workingFolder, await readRunToDecide(runFolder));
}

// Writes results.json of a code review. A call that died in each of its attempts is asked and has no answer, and its checks count as failed.
export async function writeResultsOfTheAskedPlan(runFolder, options, workingFolder) {
  const run = await readRunToDecide(runFolder);
  stopWhereCallsAreNotAskedYet(run);
  return writeResults(runFolder, options, workingFolder, run);
}

function stopWhereCallsAreNotAskedYet({ plan, plannedRun }) {
  if (plan.openStage !== undefined) {
    throw new RunStop(`the stage ${plan.openStage.stage} is open, so its calls are not answered yet and a report would leave their findings out; give the return of its workflow to next --return <file>, and run results once next says that all stages are done`);
  }
  if (isApproved(plan)) return;

  const callCount = plannedRun.listStages().reduce((count, stage) => count + plannedRun.createCallsWithNoAnswer(stage).length, 0);
  if (callCount > 0) throw new RunStop(`the plan is not approved, and ${callCount} call(s) of it have no answer, so a report would leave their findings out; show the cost of the plan to the user, and run next --approved after a yes`);
}

function writeResults(runFolder, options, workingFolder, { plan, plannedRun }) {
  const { checks, pairs, unsent, runSlots, runFacts, narrowedRecords, enrichmentDeclarations } = plannedRun;
  const decidedFindingsFile = options.decided === undefined ? undefined : path.resolve(workingFolder, options.decided);
  return writeResultsOfTheRun(runFolder, { checks, pairs, unsent, runSlots, runFacts, narrowedRecords, enrichmentDeclarations, stageCosts: plan.stageCosts, decidedFindingsFile });
}

export async function runResultsCommand(runFolder, options, workingFolder) {
  const content = await writeResultsOfThePlan(runFolder, options, workingFolder);

  const countResults = state => content.checkResults.filter(checkResult => checkResult.state === state).length;
  const { findings, decidedFindings, considerations, decidedConsiderations } = readJsonFile(path.join(runFolder, FINDINGS_FILE));
  const counts = {
    findings: findings.length + decidedFindings.length,
    decidedFindings: decidedFindings.length,
    considerations: considerations.length + decidedConsiderations.length,
    decidedConsiderations: decidedConsiderations.length,
    passes: countResults(CheckState.PASS),
    notJudged: listCheckResultsAsRuled(content).filter(({ state }) => state === CheckState.NOT_JUDGED).length,
    notAsked: countResults(CheckState.NOT_ASKED),
  };
  const notLookedAtAgain = new Set((content.missingLooks ?? []).map(({ resultId }) => resultId)).size;
  const notLookedAtText = notLookedAtAgain === 0 ? "" : ` ${notLookedAtAgain} not looked at again,`;
  return {
    lines: [`results: ${counts.findings} finding(s), ${counts.decidedFindings} of them decided, ${counts.considerations} to consider, ${counts.decidedConsiderations} of them decided, ${counts.passes} pass result(s),${counts.notJudged} not judged;${notLookedAtText} written to ${REPORT_FILE} and ${FINDINGS_FILE}`],
    result: createResult("results", runFolder, [RESULTS_FILE, FINDINGS_FILE, REPORT_FILE, ...(holdsAFoundFile(runFolder) ? [FOUND_FILE] : [])], counts),
  };
}
