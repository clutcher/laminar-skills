import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const PREPARE_SCRIPT = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts/prepareAnswerCheck.mjs");
const MODEL_FILE = "design-model.json";

const readJson = filePath => JSON.parse(fs.readFileSync(filePath, "utf8"));

const isAnAnswer = item => item.id.startsWith("answer-");

const writeTheRequest = () => {
  const requestPath = path.join(createTemporaryFolder("answer-check-request-"), "request.txt");
  fs.writeFileSync(requestPath, "Change the structure and keep every behavior.\n");
  return requestPath;
};

export const getAnswerCheckFile = (resultsFolder, run, fileName) => path.join(resultsFolder, "answer-checks", String(run), fileName);

export const readAnswerCheckItems = (resultsFolder, run) => readJson(getAnswerCheckFile(resultsFolder, run, "items.json")).items;

export const runPrepareAnswerCheck = (resultsFolder, repositoryRoot, words = ["--request", writeTheRequest()]) => spawnSync(process.execPath, [PREPARE_SCRIPT, "--model", path.join(resultsFolder, MODEL_FILE), "--results", resultsFolder, "--repo", repositoryRoot, ...words], { encoding: "utf8" });

export const writeAnswerCheckReturn = (resultsFolder, run, verdicts) => fs.writeFileSync(getAnswerCheckFile(resultsFolder, run, "return.json"), JSON.stringify({ verdicts }));

export const createAcceptingVerdict = (item, resultsFolder) => (isAnAnswer(item)
  ? { id: item.id, verdict: "holds", at: `${path.join(resultsFolder, MODEL_FILE)}:1`, quote: "\"decisions\"", says: "the model shows it" }
  : { id: item.id, verdict: "kept" });

export const acceptEveryItemOfTheAnswerCheck = (resultsFolder, repositoryRoot) => {
  const prepared = runPrepareAnswerCheck(resultsFolder, repositoryRoot);
  const { run } = prepared.status === 0 ? JSON.parse(prepared.stdout.trim().replace(/^RESULT /, "")) : { run: null };
  if (run) writeAnswerCheckReturn(resultsFolder, run, readAnswerCheckItems(resultsFolder, run).map(item => createAcceptingVerdict(item, resultsFolder)));
};
