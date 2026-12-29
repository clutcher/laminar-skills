import path from "node:path";
import { COST_PLAN_FILE } from "../../../../../plugins/laminar/skills/review/scripts/review/judges/cost/CostPlan.mjs";
import { readJsonOfTheFile } from "./Round.mjs";

// The cost plan counts the second look by the findings that a judge call gives on average. The stages of plan.json count it for each pair of a check and an abstraction, which is many times more.
export function readPlannedCostOfTheReview(runFolder) {
  const { judgeCalls, screenCalls, refuterCalls, verifierCalls, finderCalls = 0, dollars } = readJsonOfTheFile(path.join(runFolder, COST_PLAN_FILE)).upTo;
  return { calls: judgeCalls + screenCalls + refuterCalls + verifierCalls + finderCalls, dollars };
}
