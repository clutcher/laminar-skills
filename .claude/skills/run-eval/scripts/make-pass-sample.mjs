#!/usr/bin/env node
// Makes the sample of the packages of the move of the code review: stored and planted runs in the final form of their 3 files, each beside the stored run that it is made from. It asks no model.
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { writeJsonFile } from "../../../../plugins/laminar/skills/review/scripts/files/jsonFile.mjs";
import { FinalForm } from "./pass-sample/FinalForm.mjs";
import { createAnswerOfTheStoredReturn, createPlantedAnswer, createStoredAnswer, isAScreenOfThePresence } from "./pass-sample/PlantedAnswers.mjs";
import { PresentReview } from "./pass-sample/PresentReview.mjs";
import { listFaultsOfTheRun } from "./pass-sample/SampleCheck.mjs";
import { DECIDED_RUN, REPREPARED_RUNS, STORED_RUNS, StoredRoot } from "./pass-sample/SampleRuns.mjs";
import { readCallsByCaseMap } from "./pass-sample/StoredCalls.mjs";
import { readTrialForms } from "./pass-sample/TrialForms.mjs";

const USAGE = "usage: make-pass-sample.mjs --evidence <folder of the stored evidence> --present <copy of this repository from before the move of the code review onto the new engine> --trials <folder of the trial scripts> --planted <folder of the planted runs> --shape-runs <folder of the shape runs of 1 design> --out <new folder>";

const OPTION_NAMES = ["evidence", "present", "trials", "planted", "shape-runs", "out"];

const RETIRED_INNER_ABSTRACTIONS_KEY = "children";

const TODAY = "today";
const RUN = "run";
const SUITE_RUNS = "suite-r811/run/runs/rep-1";
const NAME_OF_THE_SUITE_FOLDER = "eval-r811/runs/rep-1";

function readOptions() {
  const { values } = parseArgs({ options: Object.fromEntries(OPTION_NAMES.map(name => [name, { type: "string" }])) });
  if (OPTION_NAMES.some(name => values[name] === undefined) || fs.existsSync(values.out)) {
    console.error(`${USAGE}\nEach option is needed, and --out must not exist.`);
    process.exit(2);
  }
  return Object.fromEntries(OPTION_NAMES.map(name => [name, path.resolve(values[name])]));
}

const options = readOptions();
const forms = await readTrialForms(options.trials);
const present = new PresentReview(options.present, path.join(options.out, "cache"));
const callsByCaseMap = readCallsByCaseMap(path.join(options.evidence, "suite-r811/transcripts"), NAME_OF_THE_SUITE_FOLDER);

const FOLDER_BY_ROOT_MAP = new Map([
  [StoredRoot.SUITE, path.join(options.evidence, SUITE_RUNS)],
  [StoredRoot.DOCUMENTS, path.join(options.evidence, "baseline/document-review")],
  [StoredRoot.SHAPES, path.join(options.evidence, "baseline/shape-review")],
  [StoredRoot.PLANTED, options.planted],
]);

const readJson = file => JSON.parse(fs.readFileSync(file, "utf8"));

function copyTheStoredRun(storedFolder, todayFolder) {
  const nested = path.join(storedFolder, TODAY);
  fs.cpSync(fs.existsSync(path.join(storedFolder, "review-abstractions.json")) ? storedFolder : nested, todayFolder, { recursive: true });
}

// The code graph names the repository by the path that it had, so this copy is for reading where that folder is gone.
function copyTheRepository(todayFolder, folder) {
  const { target } = readJson(path.join(todayFolder, "review-abstractions.json"));
  if (!target || !path.isAbsolute(target) || !fs.existsSync(target) || !fs.statSync(target).isDirectory()) return;
  fs.cpSync(target, path.join(folder, "repository"), { recursive: true, filter: source => path.basename(source) !== ".git" });
}

// prepare.json of the present review is read for the stated texts, and the short one of the final form then takes its place.
const FILES_THAT_BUILD_THE_FINAL_FORM = ["prepare.json", "review-abstractions.json", "code-graph.json", "shape-model.json", "documents.json"];

async function writeTheFinalForm(folder) {
  const todayFolder = path.join(folder, TODAY);
  const runFolder = path.join(folder, RUN);
  fs.mkdirSync(runFolder);
  for (const file of FILES_THAT_BUILD_THE_FINAL_FORM) if (fs.existsSync(path.join(todayFolder, file))) fs.copyFileSync(path.join(todayFolder, file), path.join(runFolder, file));
  await present.convertTheStoredFile(runFolder);
  copyTheSourcesOfADocument(todayFolder, runFolder);
  const faults = await new FinalForm({ todayFolder, runFolder, forms, present }).write();
  fs.renameSync(path.join(runFolder, "review-abstractions.json"), path.join(folder, "review-abstractions-of-the-present-writer.json"));
  return [...faults, ...listFaultsOfTheRun(runFolder)];
}

function copyTheSourcesOfADocument(todayFolder, runFolder) {
  const copies = path.join(todayFolder, "source");
  if (!fs.existsSync(path.join(runFolder, "source")) && fs.existsSync(copies)) fs.cpSync(copies, path.join(runFolder, "source"), { recursive: true });
}

async function makeAStoredRun({ name, root, case: caseName }) {
  const folder = path.join(options.out, name);
  copyTheStoredRun(path.join(FOLDER_BY_ROOT_MAP.get(root), caseName), path.join(folder, TODAY));
  copyTheRepository(path.join(folder, TODAY), folder);
  if (root === StoredRoot.SUITE) writeJsonFile(path.join(folder, "calls.json"), callsByCaseMap.get(caseName) ?? []);
  else await askWithPlantedAnswers(folder);
  return writeTheFinalForm(folder);
}

async function askTheJudges(todayFolder, answerTheCall) {
  const { returned, calls } = await present.askTheJudges(todayFolder, answerTheCall);
  present.takeTheReturn(todayFolder, "possible-findings", returned);
  return calls;
}

async function askTheAgents(folder, { answerTheJudges, answerTheSecondLook, optionsOfTheReport }) {
  const todayFolder = path.join(folder, TODAY);
  const judgeCalls = await askTheJudges(todayFolder, answerTheJudges);
  const { returned, calls } = await present.askTheSecondLook(todayFolder, answerTheSecondLook);
  present.takeTheReturn(todayFolder, "verdicts", returned, optionsOfTheReport);
  writeJsonFile(path.join(folder, "calls.json"), [...judgeCalls, ...calls]);
}

// A stored run that no model was asked about gets its messages and its report from planted answers.
async function askWithPlantedAnswers(folder) {
  const todayFolder = path.join(folder, TODAY);
  const storedFile = path.join(todayFolder, "review-abstractions.json");
  const storedText = fs.readFileSync(storedFile, "utf8");
  const heldCopies = fs.existsSync(path.join(todayFolder, "source"));
  await present.convertTheStoredFile(todayFolder);
  await askTheAgents(folder, { answerTheJudges: createPlantedAnswer, answerTheSecondLook: createPlantedAnswer });
  fs.writeFileSync(storedFile, storedText);
  if (!heldCopies) fs.rmSync(path.join(todayFolder, "source"), { recursive: true, force: true });
}

function chooseTheAnswer({ answers }, caseName) {
  if (answers === "planted") return createPlantedAnswer;
  const answerAsStored = createStoredAnswer(callsByCaseMap.get(caseName) ?? []);
  return answers === "no screen" ? (message, agentType, runFolder) => (isAScreenOfThePresence(agentType) ? null : answerAsStored(message) ?? createPlantedAnswer(message, agentType, runFolder)) : answerAsStored;
}

async function makeAPreparedRun(planted) {
  const { name, case: caseName, options: optionsOfThePrepare, isPreparedTwice, asksTheAnswerFinder } = planted;
  const folder = path.join(options.out, name);
  const todayFolder = path.join(folder, TODAY);
  const storedFolder = path.join(FOLDER_BY_ROOT_MAP.get(StoredRoot.SUITE), caseName);
  fs.mkdirSync(todayFolder, { recursive: true });
  fs.copyFileSync(path.join(storedFolder, "code-graph.json"), path.join(todayFolder, "code-graph.json"));
  present.run("prepare", todayFolder, optionsOfThePrepare);

  const answerTheCall = chooseTheAnswer(planted, caseName);
  if (isPreparedTwice) {
    await askTheJudges(todayFolder, answerTheCall);
    present.run("prepare", todayFolder, optionsOfThePrepare);
  }
  await askTheAgents(folder, { answerTheJudges: answerTheCall, answerTheSecondLook: asksTheAnswerFinder ? createPlantedAnswer : answerTheCall });

  fs.copyFileSync(path.join(storedFolder, "review-abstractions.json"), path.join(todayFolder, "review-abstractions.json"));
  copyTheRepository(todayFolder, folder);
  return writeTheFinalForm(folder);
}

const renameTheRetiredKey = tree => tree.map(({ [RETIRED_INNER_ABSTRACTIONS_KEY]: innerAbstractions, ...item }) => ({ ...item, ...(innerAbstractions === undefined ? {} : { innerAbstractions: renameTheRetiredKey(innerAbstractions) }) }));

async function makeTheDecidedRun({ name, case: caseName, decidedCase }) {
  const folder = path.join(options.out, name);
  const todayFolder = path.join(folder, TODAY);
  const storedFolder = path.join(options["shape-runs"], caseName);
  const decidedFolder = path.join(folder, "decided-run");
  fs.cpSync(path.join(options["shape-runs"], decidedCase), decidedFolder, { recursive: true });
  fs.mkdirSync(todayFolder, { recursive: true });
  const model = readJson(path.join(storedFolder, "shape-model.json"));
  writeJsonFile(path.join(todayFolder, "shape-model.json"), { ...model, folders: renameTheRetiredKey(model.folders) });

  const { target } = readJson(path.join(storedFolder, "prepare.json"));
  present.run("prepare", todayFolder, ["--repo", target, "--shape", path.join(todayFolder, "shape-model.json")]);
  await askTheAgents(folder, { answerTheJudges: createAnswerOfTheStoredReturn(storedFolder, readJson(path.join(decidedFolder, "decided-review.json")).decided), answerTheSecondLook: createPlantedAnswer, optionsOfTheReport: ["--decided-review", path.join(decidedFolder, "decided-review.json")] });
  const stored = readJson(path.join(storedFolder, "review-abstractions.json"));
  writeJsonFile(path.join(todayFolder, "review-abstractions.json"), { ...stored, abstractions: renameTheRetiredKey(stored.abstractions), methodsWithNoBody: renameTheRetiredKey(stored.methodsWithNoBody ?? []) });
  copyTheRepository(todayFolder, folder);
  return writeTheFinalForm(folder);
}

fs.mkdirSync(options.out, { recursive: true });
const made = [];
for (const [runs, make] of [[STORED_RUNS, makeAStoredRun], [REPREPARED_RUNS, makeAPreparedRun], [[DECIDED_RUN], makeTheDecidedRun]]) {
  for (const run of runs) {
    const faults = await make(run);
    const { judgeCalls } = readJson(path.join(options.out, run.name, RUN, "run-facts.json"));
    made.push({ name: run.name, shows: run.shows, case: run.case, judges: [...new Set(judgeCalls.map(({ judgeType }) => judgeType))], judgeCalls: judgeCalls.length, faults });
    console.log(`${run.name}: ${judgeCalls.length} judge call(s), ${faults.length} fault(s)${faults.map(fault => `\n  ${fault.slice(0, 300)}`).join("")}`);
  }
}
writeJsonFile(path.join(options.out, "sample.json"), made);
const judged = new Set(made.flatMap(({ judges }) => judges));
console.log(`${made.length} runs, ${judged.size} of 20 judges, ${made.reduce((total, { faults }) => total + faults.length, 0)} fault(s), written to ${options.out}`);
