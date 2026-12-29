import fs from "node:fs";
import path from "node:path";
import { findNextAskRound } from "../ask/AnswerFolder.mjs";
import { readJsonFile, writeJsonFile } from "../files/jsonFile.mjs";
import { stopOnAMovedRunFolder } from "./MovedRunFolder.mjs";
import { findTheOpenCalls } from "./OpenCalls.mjs";
import { PlannedRun } from "./PlannedRun.mjs";
import { RunStop } from "./RunStop.mjs";

export const RUN_PLAN_FILE = "plan.json";

export const RUN_PLAN_VERSION = 2;

export const holdsAPlan = runFolder => fs.existsSync(path.join(runFolder, RUN_PLAN_FILE));

export function writeRunPlan(runFolder, plan) {
  writeJsonFile(path.join(runFolder, RUN_PLAN_FILE), plan);
}

const formatListFlag = (flag, values) => (values.length === 0 ? "" : ` ${flag} ${values.join(",")}`);

function formatOptionsOfThePlan({ only, filter: { checkIds, idPrefixes }, checksFolder }) {
  const chosenChecks = only === undefined ? formatListFlag("--checks", checkIds) : ` --only ${only.checkId}/${only.stepName}`;
  const chosenFolder = checksFolder === undefined ? "" : ` --checks-folder ${checksFolder}`;
  return `${chosenChecks}${formatListFlag("--under", idPrefixes)}${chosenFolder}`;
}

const formatTheWayOfAFormerStepAlone = plan => `its answers cannot be taken over; start a new run folder, and run extract --by-failure and plan${formatOptionsOfThePlan(plan)} there`;

export function findTheWayOfAFormerStepAlone(runFolder) {
  const planPath = path.join(runFolder, RUN_PLAN_FILE);
  if (!fs.existsSync(planPath)) return undefined;

  const plan = readJsonFile(planPath);
  if (plan.version === RUN_PLAN_VERSION || plan.only === undefined) return undefined;
  return formatTheWayOfAFormerStepAlone(plan);
}

export function readRunPlan(runFolder) {
  const planPath = path.join(runFolder, RUN_PLAN_FILE);
  if (!fs.existsSync(planPath)) throw new RunStop(`${planPath} is missing; run plan first`);

  const plan = readJsonFile(planPath);
  if (plan.version === RUN_PLAN_VERSION) return plan;

  const options = formatOptionsOfThePlan(plan);
  const planAgain = options === "" ? "run plan again" : `run plan again with${options}`;
  const way = plan.only === undefined ? planAgain : formatTheWayOfAFormerStepAlone(plan);
  throw new RunStop(`${planPath} has the version ${JSON.stringify(plan.version)}, and this command reads only the version ${RUN_PLAN_VERSION}; ${way}`);
}

// An open stage whose calls changed cannot take a return, so the plan drops it with its approval, and the user is asked again. The same holds where no stage is open and calls have no answer, because asking them costs more than the user agreed to.
function findProgressOfTheSamePlan(runFolder, planHash, plannedRun) {
  if (!fs.existsSync(path.join(runFolder, RUN_PLAN_FILE))) return {};

  const { version, planHash: earlierPlanHash, approvedPlanHash, openStage } = readJsonFile(path.join(runFolder, RUN_PLAN_FILE));
  if (version !== RUN_PLAN_VERSION || earlierPlanHash !== planHash) return {};
  if (openStage === undefined && plannedRun.listStages().some(stage => plannedRun.createCallsWithNoAnswer(stage).length > 0)) return {};
  if (openStage !== undefined && findTheOpenCalls(runFolder, plannedRun, openStage).openCalls === undefined) return {};
  return { approvedPlanHash, openStage };
}

export function createRunPlan(runFolder, choices, plannedRun, stageCosts) {
  const planHash = plannedRun.createPlanHash();
  return {
    version: RUN_PLAN_VERSION,
    planHash,
    askRound: findNextAskRound(runFolder),
    ...choices,
    pairs: plannedRun.pairs.map(pair => ({ checkId: pair.check.id, target: pair.target })),
    unsent: plannedRun.unsent,
    stageCosts,
    ...findProgressOfTheSamePlan(runFolder, planHash, plannedRun),
  };
}

export const isApproved = plan => plan.approvedPlanHash === plan.planHash;

export async function readPlannedRunOfThePlan(runFolder, plan) {
  stopOnAMovedRunFolder(runFolder);
  const plannedRun = await PlannedRun.readFromTheChoices(runFolder, plan);
  if (plannedRun.createPlanHash() === plan.planHash) return plannedRun;
  throw new RunStop("the abstractions, a check, a question, a narrowing, a helper of a check or the run folder changed after the plan, so the calls are other calls; run plan again and ask the user again");
}
