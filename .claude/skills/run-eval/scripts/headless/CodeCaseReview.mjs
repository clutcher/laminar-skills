import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { RUN_PLAN_FILE } from "../../../../../plugins/laminar/skills/review/scripts/cli/RunPlan.mjs";
import { setAsideTheFailedPreparation } from "./FailedPreparation.mjs";
import { PLANNED_MARKER } from "./HeadlessRun.mjs";
import { runNode, RunFailure, runReviewCommand } from "./ReviewCommands.mjs";
import { writeJsonToTheFile } from "./Round.mjs";

const CASE_BUILDER = fileURLToPath(new URL("../../../../../plugins/laminar/evals/grade.mjs", import.meta.url));

const PATCH_ENDING = ".diff";

async function buildTheChange(caseFolder, folder) {
  const repository = path.join(folder, "repo");
  const built = (await runNode(CASE_BUILDER, ["--build", repository, caseFolder], folder)).trim().split("\n").at(-1);
  return built.endsWith(PATCH_ENDING) ? ["--diff", built] : ["--repo", repository, "--range", built];
}

const listJudgeOptions = async (caseFolder, folder) => (await runNode(CASE_BUILDER, ["--judges", caseFolder], folder)).trim().split(/\s+/).filter(Boolean);

async function planTheChange(caseFolder, { folder, script, startFolder, reviewFolder }) {
  fs.mkdirSync(startFolder, { recursive: true });
  await runReviewCommand(script, ["extract", "--run", reviewFolder, ...await buildTheChange(caseFolder, folder)], startFolder);
  await runReviewCommand(script, ["plan", "--run", reviewFolder, ...await listJudgeOptions(caseFolder, folder)], startFolder);
  writeJsonToTheFile(path.join(folder, PLANNED_MARKER), {});
}

// Plans the review of a code case by its judges into the folder of a headless run, which then has only to ask and to write the results.
export async function planTheReviewOfTheCase(caseFolder, headlessRun) {
  if (fs.existsSync(path.join(headlessRun.reviewFolder, RUN_PLAN_FILE))) return;

  if (fs.existsSync(headlessRun.reviewFolder)) setAsideTheFailedPreparation(headlessRun.folder, "an earlier preparation did not end");
  try {
    await planTheChange(caseFolder, headlessRun);
  } catch (error) {
    if (!(error instanceof RunFailure)) throw error;
    throw new Error(setAsideTheFailedPreparation(headlessRun.folder, error.message));
  }
}
