import crypto from "node:crypto";
import { listCallsToAsk, saveAnswers } from "../ask/AnswerFolder.mjs";
import { MAXIMUM_CALLS_OF_A_STAGE } from "../ask/CostPlan.mjs";
import { createSendings } from "../ask/Sendings.mjs";
import { createWorkflowCall, readWorkflowReturn, writeStageFile } from "../ask/StageFiles.mjs";
import { findTheOpenCalls } from "./OpenCalls.mjs";
import { isApproved, writeRunPlan } from "./RunPlan.mjs";
import { RunStop } from "./RunStop.mjs";

const NO_ANSWERS_SAVED = Object.freeze({ saved: 0, refused: 0, withNoAnswer: 0 });

export function findFirstStageToAsk(runFolder, plannedRun, stages, askRound) {
  for (const stage of stages) {
    const calls = listCallsToAsk(runFolder, plannedRun.createCallsWithNoAnswer(stage), askRound);
    if (calls.length > 0) return { stage, calls };
  }
  return undefined;
}

function openTheStage(runFolder, plan, stageToOpen) {
  if (stageToOpen === undefined) {
    writeRunPlan(runFolder, { ...plan, openStage: undefined });
    return undefined;
  }

  const { stage } = stageToOpen;
  const sendings = createSendings(stageToOpen.calls).slice(0, MAXIMUM_CALLS_OF_A_STAGE);
  const calls = sendings.flatMap(sending => sending.calls);
  const workflowCall = writeStageFile(runFolder, stage, sendings);
  const sendingCount = sendings.length === calls.length ? {} : { sendingCount: sendings.length };
  writeRunPlan(runFolder, { ...plan, openStage: { stage, askId: crypto.randomUUID(), callHashes: calls.map(call => call.callHash), ...sendingCount } });
  return { stage, callCount: sendings.length, workflowCall };
}

export function listTheOpenCalls(runFolder, plan, plannedRun) {
  const { stage } = plan.openStage;
  const { calls, openCalls } = findTheOpenCalls(runFolder, plannedRun, plan.openStage);
  if (openCalls !== undefined) return openCalls;
  throw new RunStop(`the open stage ${stage} no longer holds the calls that were sent, because a check, a helper that a check imports or a file that a message names changed; the stage now makes the call(s) ${calls.map(call => call.label).join(", ")}; run plan again, which drops the open stage and keeps each saved answer of an unchanged call, and ask the user again`);
}

export function readOpenStage(runFolder, plan) {
  if (!isApproved(plan)) throw new RunStop("the user has not approved this plan; show the cost of the plan to the user, and run next --approved only after a yes");
  if (plan.openStage === undefined) return undefined;

  const { stage, callHashes, sendingCount = callHashes.length } = plan.openStage;
  return { stage, callCount: sendingCount, workflowCall: createWorkflowCall(runFolder, stage) };
}

export function approveThePlan(runFolder, plan, plannedRun) {
  if (isApproved(plan)) return readOpenStage(runFolder, plan);
  return openTheStage(runFolder, { ...plan, approvedPlanHash: plan.planHash }, findFirstStageToAsk(runFolder, plannedRun, plannedRun.listStages(), plan.askRound));
}

// Where the plan was made again, a call of an earlier stage may have died in the round before, and it is asked once the stages after the open one are done.
function findStageAfterTheReturn(runFolder, { askRound }, plannedRun, stage) {
  const calls = listCallsToAsk(runFolder, plannedRun.createCallsWithNoAnswer(stage), askRound);
  if (calls.length > 0) return { stage, calls };
  const findAmong = stages => findFirstStageToAsk(runFolder, plannedRun, stages, askRound);
  return findAmong(plannedRun.listStagesAfter(stage)) ?? (askRound > 1 ? findAmong(plannedRun.listStages()) : undefined);
}

export function saveReturnOfTheOpenStage(runFolder, plan, plannedRun, returnFile) {
  if (readOpenStage(runFolder, plan) === undefined) throw new RunStop("no stage is open, so no workflow return belongs to this run now; every stage has run");

  const { stage, askId } = plan.openStage;
  const openCalls = listTheOpenCalls(runFolder, plan, plannedRun);
  const { savedCallHashes, refusedCallHashes } = saveAnswers(runFolder, openCalls, readWorkflowReturn(returnFile), askId, plan.askRound);

  const saved = savedCallHashes.length;
  const refused = refusedCallHashes.length;
  return {
    openStage: openTheStage(runFolder, plan, findStageAfterTheReturn(runFolder, plan, plannedRun, stage)),
    answerCounts: { saved, refused, withNoAnswer: openCalls.length - saved - refused },
  };
}

export const createProgressWithNoReturn = openStage => ({ openStage, answerCounts: NO_ANSWERS_SAVED });
