import fs from "node:fs";
import path from "node:path";
import { readCommitOfThePlan } from "./DecidedReview.mjs";
import { INPUT_DECIDED_LIST_FILE } from "./InputDecidedList.mjs";
import { BASE_COMMIT_FILE, MODEL_FILE, OUTCOME_FILE, PLAN_COMMIT_FILE, PLAN_OUTCOMES, findLastPlan, getPlanFolder, getPlansFolder, writeJson } from "./PlanFolder.mjs";

const readOutcomeOrNull = planFolder => {
  const outcomePath = path.join(planFolder, OUTCOME_FILE);
  if (!fs.existsSync(outcomePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(outcomePath, "utf8"));
  } catch (error) {
    throw new Error(`cannot read ${outcomePath}: ${error.message}`);
  }
};

const isEndedAtTheStart = (planFolder, outcome) => outcome.outcome === PLAN_OUTCOMES.STOP && !fs.existsSync(path.join(planFolder, PLAN_COMMIT_FILE)) && !fs.existsSync(path.join(planFolder, MODEL_FILE));

export const choosePlan = resultsFolder => {
  const lastPlan = findLastPlan(resultsFolder);
  const takesTheModelAsPlan1 = lastPlan === 0 && fs.existsSync(path.join(resultsFolder, MODEL_FILE));
  if (takesTheModelAsPlan1) return { plan: 2, isInProgress: false, takesTheModelAsPlan1 };
  if (lastPlan === 0) return { plan: 1, isInProgress: false, takesTheModelAsPlan1 };

  const lastPlanFolder = getPlanFolder(resultsFolder, lastPlan);
  const outcome = readOutcomeOrNull(lastPlanFolder);
  if (!outcome) return { plan: lastPlan, isInProgress: true, takesTheModelAsPlan1 };
  return { plan: isEndedAtTheStart(lastPlanFolder, outcome) ? lastPlan : lastPlan + 1, isInProgress: false, takesTheModelAsPlan1 };
};

export const isReadyOnAnotherBase = (resultsFolder, { plan, takesTheModelAsPlan1 }, baseCommit) => {
  const folderBefore = takesTheModelAsPlan1 ? resultsFolder : getPlanFolder(resultsFolder, plan - 1);
  const baseCommitBefore = readCommitOfThePlan(folderBefore, BASE_COMMIT_FILE);
  const isReady = takesTheModelAsPlan1 || readOutcomeOrNull(folderBefore)?.outcome === PLAN_OUTCOMES.READY;
  return isReady && Boolean(baseCommitBefore) && baseCommitBefore !== baseCommit;
};

export const keepTheModelAsPlan1 = resultsFolder => {
  const firstPlanFolder = getPlanFolder(resultsFolder, 1);
  fs.mkdirSync(firstPlanFolder, { recursive: true });
  for (const fileName of [MODEL_FILE, BASE_COMMIT_FILE]) {
    const filePath = path.join(resultsFolder, fileName);
    if (fs.existsSync(filePath)) fs.copyFileSync(filePath, path.join(firstPlanFolder, fileName));
  }
  writeJson(path.join(firstPlanFolder, OUTCOME_FILE), { plan: 1, outcome: PLAN_OUTCOMES.READY, questions: [], stop: null });
};

const readTextOrNull = filePath => (fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf8") : null);

const putTheTextBack = ({ filePath, text }) => {
  if (text === null) fs.rmSync(filePath, { force: true });
  else if (readTextOrNull(filePath) !== text) fs.writeFileSync(filePath, text);
};

const removeTheCreatedFolder = folder => {
  if (fs.existsSync(folder)) fs.rmdirSync(folder);
};

const writeOrPutBack = (folders, filePaths, write) => {
  const createdFolders = folders.filter(folder => !fs.existsSync(folder));
  const textsBefore = filePaths.map(filePath => ({ filePath, text: readTextOrNull(filePath) }));
  try {
    write();
  } catch (error) {
    textsBefore.forEach(putTheTextBack);
    [...createdFolders].reverse().forEach(removeTheCreatedFolder);
    throw error;
  }
};

const replaceTheModel = (modelPath, model) => {
  const newModelPath = `${modelPath}.new`;
  writeJson(newModelPath, model);
  fs.renameSync(newModelPath, modelPath);
};

const writeCommits = (folder, baseCommit, headCommit) => {
  fs.writeFileSync(path.join(folder, BASE_COMMIT_FILE), `${baseCommit}\n`);
  fs.writeFileSync(path.join(folder, PLAN_COMMIT_FILE), `${headCommit}\n`);
};

export const writeTheStartOfThePlan = (resultsFolder, { plan, takesTheModelAsPlan1 }, { baseCommit, headCommit, inputDecidedList, model }) => {
  const modelPath = path.join(resultsFolder, MODEL_FILE);
  const planFolder = getPlanFolder(resultsFolder, plan);
  const firstPlanFolder = getPlanFolder(resultsFolder, 1);
  const commitFiles = [BASE_COMMIT_FILE, PLAN_COMMIT_FILE];
  const filePaths = [
    ...[MODEL_FILE, `${MODEL_FILE}.new`, ...commitFiles].map(name => path.join(resultsFolder, name)),
    ...[OUTCOME_FILE, INPUT_DECIDED_LIST_FILE, ...commitFiles].map(name => path.join(planFolder, name)),
    ...(takesTheModelAsPlan1 ? [MODEL_FILE, BASE_COMMIT_FILE, OUTCOME_FILE].map(name => path.join(firstPlanFolder, name)) : []),
  ];
  writeOrPutBack([resultsFolder, getPlansFolder(resultsFolder), firstPlanFolder, planFolder], filePaths, () => {
    fs.mkdirSync(resultsFolder, { recursive: true });
    if (takesTheModelAsPlan1) keepTheModelAsPlan1(resultsFolder);
    if (model) replaceTheModel(modelPath, model);
    fs.mkdirSync(planFolder, { recursive: true });
    writeJson(path.join(planFolder, INPUT_DECIDED_LIST_FILE), inputDecidedList);
    fs.rmSync(path.join(planFolder, OUTCOME_FILE), { force: true });
    writeCommits(resultsFolder, baseCommit, headCommit);
    writeCommits(planFolder, baseCommit, headCommit);
  });
};
