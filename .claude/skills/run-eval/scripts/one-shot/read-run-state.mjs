#!/usr/bin/env node
// Reads a stored design run folder and prints the last finished step and the next step; usage: node read-run-state.mjs <design results folder> [<repository>].
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const USAGE = "Usage: node read-run-state.mjs <design results folder> [<repository>]";
const SETTINGS_FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../maintainer-settings.json");
const FOLDER_NUMBER = /^[1-9]\d*$/;

const readJsonOrNull = filePath => {
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
};

const listNumberedFolders = folder => (fs.existsSync(folder) ? fs.readdirSync(folder).filter(name => FOLDER_NUMBER.test(name)).map(Number).sort((first, second) => first - second) : []);

// The checks that no answer judged, and the findings that the second look did not reach.
const countWhatIsNotJudged = runFolder => {
  const { checkResults = [], missingLooks = [] } = readJsonOrNull(path.join(runFolder, "results.json")) ?? {};
  return { failed: checkResults.filter(({ state }) => state === "not judged").length, notVerified: new Set(missingLooks.map(({ resultId }) => resultId)).size };
};

const STATES = Object.freeze({ FINISHED: "finished", CUT: "cut", PLANNED: "planned", NOT_STARTED: "not started" });

const readStateOfAReviewRun = runFolder => {
  if (!fs.existsSync(path.join(runFolder, "plan.json"))) return { state: STATES.NOT_STARTED };
  if (!fs.existsSync(path.join(runFolder, "review.md"))) return { state: STATES.PLANNED };
  const { failed, notVerified } = countWhatIsNotJudged(runFolder);
  if (failed || notVerified) return { state: STATES.CUT, failed, notVerified };
  return { state: STATES.FINISHED };
};

const describeTheStateOfAReviewRun = ({ state, failed, notVerified }) => {
  if (state === STATES.PLANNED) return "planned and not judged: run next until no stage is open, and then results";
  if (state === STATES.CUT) return `cut, ${failed} check(s) not judged and ${notVerified} finding(s) not verified: run plan, next and results again, which keep each saved answer`;
  return state;
};

const readGitSubcommandsAllowed = () => {
  const forms = readJsonOrNull(SETTINGS_FILE)?.hooks?.git?.subagentReadingForms || {};
  return new Set(Object.entries(forms).filter(([, form]) => form.anyArguments).map(([subcommand]) => subcommand));
};

const readGit = (repository, gitArguments) => {
  if (!readGitSubcommandsAllowed().has(gitArguments[0])) throw new Error(`git ${gitArguments[0]} is no reading form of hooks.git.subagentReadingForms`);
  const result = spawnSync("git", ["-C", repository, ...gitArguments], { encoding: "utf8" });
  return result.status === 0 ? result.stdout.split("\n").filter(Boolean) : null;
};

const readTheGroupsOfThePlan = planFolder => {
  const text = fs.existsSync(path.join(planFolder, "migration.workflow.js")) ? fs.readFileSync(path.join(planFolder, "migration.workflow.js"), "utf8") : "";
  const start = text.search(/^return /m);
  if (start < 0) return null;
  try {
    return JSON.parse(text.slice(start + "return ".length));
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
};

const readStateOfAGroup = (group, repository, planCommit) => {
  const uncommitted = readGit(repository, ["status", "--porcelain", "--", ...group.files]);
  if (uncommitted === null) return { state: "unknown", files: [] };
  if (uncommitted.length) return { state: STATES.CUT, files: uncommitted.map(line => line.slice(3)) };
  const committed = planCommit ? readGit(repository, ["diff", "--name-only", planCommit, "HEAD", "--", ...group.files]) : null;
  return { state: committed?.length ? STATES.FINISHED : STATES.NOT_STARTED, files: [] };
};

const describeTheStateOfAGroup = ({ state, files }) => {
  if (state === STATES.CUT) return `cut: call again with its uncommitted files: ${files.join(", ")}`;
  if (state === "unknown") return "unknown: git could not read the repository";
  return state;
};

const readStepsOfThePlan = (resultsFolder, plan, repositoryGiven) => {
  const planFolder = path.join(resultsFolder, "plans", String(plan));
  const steps = [];
  for (const run of listNumberedFolders(path.join(resultsFolder, "shape-runs"))) {
    const state = readStateOfAReviewRun(path.join(resultsFolder, "shape-runs", String(run)));
    steps.push({ name: `shape run ${run}`, finished: state.state === STATES.FINISHED, text: describeTheStateOfAReviewRun(state) });
  }
  const outcome = readJsonOrNull(path.join(planFolder, "outcome.json"));
  steps.push({ name: `plan ${plan}`, finished: Boolean(outcome), text: outcome ? `ended ${outcome.outcome ?? outcome.word}` : "in progress: change the model, run the shape check again or run the finish command" });
  if (!outcome || (outcome.outcome ?? outcome.word) !== "ready") return steps;
  const migration = readTheGroupsOfThePlan(planFolder);
  const repository = repositoryGiven || migration?.repository;
  const planCommit = fs.existsSync(path.join(planFolder, "plan-commit.txt")) ? fs.readFileSync(path.join(planFolder, "plan-commit.txt"), "utf8").trim() : null;
  for (const group of migration?.groups || []) {
    const writer = readStateOfAGroup(group, repository, planCommit);
    steps.push({ name: `writer group ${group.group}`, finished: writer.state === STATES.FINISHED, text: describeTheStateOfAGroup(writer) });
    const selfCheck = readStateOfAReviewRun(path.join(planFolder, "self-check", `group-${group.group}`));
    steps.push({ name: `self-check group ${group.group}`, finished: selfCheck.state === STATES.FINISHED, text: describeTheStateOfAReviewRun(selfCheck) });
  }
  return steps;
};

const printTheState = (resultsFolder, repositoryGiven) => {
  const plan = Math.max(...listNumberedFolders(path.join(resultsFolder, "plans")), 1);
  const steps = readStepsOfThePlan(resultsFolder, plan, repositoryGiven);
  for (const step of steps) console.log(`${step.name}\t${step.text}`);
  const lastFinished = steps.filter(step => step.finished).at(-1);
  const next = steps.find(step => !step.finished);
  console.log(`last finished\t${lastFinished ? lastFinished.name : "none"}`);
  console.log(`next\t${next ? `${next.name}\t${next.text}` : "none"}`);
};

if (process.argv.length < 3 || process.argv.length > 4) {
  console.error(USAGE);
  process.exit(2);
}
printTheState(path.resolve(process.argv[2]), process.argv[3] ? path.resolve(process.argv[3]) : null);
