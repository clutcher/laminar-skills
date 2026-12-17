import fs from "node:fs";
import path from "node:path";
import { readDesignModelOrExit, readOptionsOrExit, readTreeCommit, runOrExitOnTreeStop } from "./command/CommandLine.mjs";
import { isAnAnswer, readAnswerCheckItems } from "./answer/AnswerCheckItems.mjs";
import { writeAnswerCheckInput } from "./answer/AnswerCheckInput.mjs";
import { ANSWER_CHECK_INPUT_FILE, ANSWER_CHECK_ITEMS_FILE, ANSWER_CHECK_RETURN_FILE, chooseAnswerCheckRun, countAllowedRunsOfThePlan, countReturnedRunsOfThePlan, createReaderOfTheProofs, getAnswerCheckFolder, readAnswerCheckRuns, sortItemsByVerdict } from "./answer/AnswerCheckRuns.mjs";
import { NamedSources } from "./answer/NamedSources.mjs";
import { findLastPlan, writeJson } from "./plan/PlanFolder.mjs";

const USAGE = "usage: node prepareAnswerCheck.mjs --model <design-model.json> --results <results folder> --repo <repository root> [--tree <commit>] [--review <review.md>] [--request <file with the text of the request>]";

const STOP_EXIT_CODE = 2;

const resolveIfGiven = filePath => (filePath ? path.resolve(filePath) : null);

const exitWith = message => {
  console.error(message);
  process.exit(STOP_EXIT_CODE);
};

const exitWhenNoTextSaysWhatIsAsked = options => {
  if (!options.review && !options.request) exitWith("answer check: give --review or --request, because only a finding or the request says which behavior the change may drop");
  for (const name of ["review", "request"]) {
    if (options[name] && !fs.existsSync(path.resolve(options[name]))) exitWith(`answer check: --${name} names no file: ${options[name]}`);
  }
};

function prepareAnswerCheck() {
  const options = readOptionsOrExit(USAGE, ["model", "results", "repo", "tree", "review", "request"], ["model", "results", "repo"]);
  exitWhenNoTextSaysWhatIsAsked(options);
  const resultsFolder = path.resolve(options.results);
  const model = readDesignModelOrExit(options.model);
  const plan = Math.max(findLastPlan(resultsFolder), 1);
  const treeCommit = readTreeCommit(options);
  const { items, newCode, currentTree } = runOrExitOnTreeStop(() => readAnswerCheckItems({ model, resultsFolder, reviewPath: resolveIfGiven(options.review), repositoryRoot: options.repo, treeCommit }));
  const runs = readAnswerCheckRuns(resultsFolder);
  const { unchecked, against } = sortItemsByVerdict({ items, runs, model, readText: createReaderOfTheProofs(currentTree) });
  if (!unchecked.length) {
    console.log(`RESULT ${JSON.stringify({ run: null, answers: 0, behaviors: 0, against: against.length })}`);
    return;
  }
  const allowedRuns = countAllowedRunsOfThePlan(runs, plan, model);
  if (countReturnedRunsOfThePlan(runs, plan) >= allowedRuns) exitWith(`answer check: plan ${plan} has used its ${allowedRuns} runs, so run the finish command, which names each item that a person decides now`);

  const run = chooseAnswerCheckRun(runs);
  const runFolder = getAnswerCheckFolder(resultsFolder, run);
  const inputPath = path.join(runFolder, ANSWER_CHECK_INPUT_FILE);
  const returnFile = path.join(runFolder, ANSWER_CHECK_RETURN_FILE);
  const reviewPath = resolveIfGiven(options.review);
  const paths = { repository: path.resolve(options.repo), treeCommit, design: path.join(resultsFolder, "design.md"), model: path.resolve(options.model), request: resolveIfGiven(options.request), review: reviewPath, returnFile };
  fs.mkdirSync(runFolder, { recursive: true });
  writeJson(path.join(runFolder, ANSWER_CHECK_ITEMS_FILE), { plan, items: unchecked });
  fs.writeFileSync(inputPath, writeAnswerCheckInput({ items: unchecked, newCode, model, namedSources: new NamedSources(model, currentTree), reviewText: reviewPath ? fs.readFileSync(reviewPath, "utf8") : null, paths }));
  const answerCount = unchecked.filter(isAnAnswer).length;
  console.log(`RESULT ${JSON.stringify({ run, input: inputPath, return: returnFile, answers: answerCount, behaviors: unchecked.length - answerCount, against: against.length })}`);
}

prepareAnswerCheck();
