import fs from "node:fs";
import path from "node:path";
import { PlannedRun } from "../../../../../plugins/laminar/skills/review/scripts/cli/PlannedRun.mjs";
import { writeJsonFile } from "../../../../../plugins/laminar/skills/review/scripts/files/jsonFile.mjs";
import { readAbstractionsWithTheirEnrichments } from "../../../../../plugins/laminar/skills/review/scripts/run-files/abstractions/AbstractionsWithTheirEnrichments.mjs";
import { createAnswerSchema } from "../../../../../plugins/laminar/skills/review/scripts/checks/AnswerForm.mjs";
import { writeSourceHashes } from "../../../../../plugins/laminar/skills/review/scripts/run-files/sources/SourceHashes.mjs";
import { writeResultsOfTheRun } from "../../../../../plugins/laminar/skills/review/scripts/cli/ResultsWriting.mjs";
import { convertStoredRun } from "../version-5/convert-stored-run.mjs";
import { convertResultsToVersion4 } from "../version-5/convert-stored-results.mjs";
import { addNamedFiles, listFiles, readOriginalRunFolder, readTexts, replaceRunFolders } from "./RunComparison.mjs";

const ABSTRACTIONS_FILE = "abstractions.json";
const ENRICHMENTS_FILE = "enrichments.json";
const PLAN_FILE = "plan.json";
const ANSWER_FOLDER = "answers";
const CALL_FOLDER = "calls";
const RESULTS_FILE = "results.json";
const FORMER_RESULTS_FILE = "results-version-4.json";
const FORMER_RESULTS_FILE_VERSION = 4;
const REPORT_FILES = ["report.md", "findings.json", RESULTS_FILE];
const INPUTS_OF_THE_RUN = new Set([ABSTRACTIONS_FILE, ENRICHMENTS_FILE, PLAN_FILE, "folders.txt"]);
const INPUT_FOLDERS_OF_THE_RUN = [`${ANSWER_FOLDER}/`, "source/"];
const START_FOLDER = "start";

const readJson = file => JSON.parse(fs.readFileSync(file, "utf8"));

const isComparedFile = file => file.startsWith(`${CALL_FOLDER}/`) || REPORT_FILES.includes(file);

const readSourceRoot = runFolder => path.resolve(runFolder, readJson(path.join(runFolder, ABSTRACTIONS_FILE)).sourceRoot);

function copyInputs(storedRun, runFolder) {
  const inputs = listFiles(storedRun).filter(file => INPUTS_OF_THE_RUN.has(file) || INPUT_FOLDERS_OF_THE_RUN.some(folder => file.startsWith(folder)));
  for (const file of inputs) fs.cpSync(path.join(storedRun, file), path.join(runFolder, file), { recursive: true });
}

function copyTheFolderBesideTheRun(storedRun, runFolder, folderName) {
  const storedFolder = path.join(storedRun, "..", folderName);
  if (!fs.existsSync(storedFolder)) return false;
  fs.cpSync(storedFolder, path.join(runFolder, "..", folderName), { recursive: true });
  return true;
}

function copySourcesBesideTheRun(storedRun, runFolder) {
  const abstractionsFile = readJson(path.join(storedRun, ABSTRACTIONS_FILE));
  if (!path.isAbsolute(abstractionsFile.sourceRoot)) return;

  const folderName = path.basename(abstractionsFile.sourceRoot);
  if (!copyTheFolderBesideTheRun(storedRun, runFolder, folderName)) return;
  fs.writeFileSync(path.join(runFolder, ABSTRACTIONS_FILE), `${JSON.stringify({ ...abstractionsFile, sourceRoot: path.join("..", folderName) }, null, 1)}\n`);
}

function chooseFoldersOfTheProject(storedRun, runFolder) {
  const holdsAStartFolder = copyTheFolderBesideTheRun(storedRun, runFolder, START_FOLDER);
  const projectRoot = path.resolve(runFolder, "..", holdsAStartFolder ? START_FOLDER : ".");
  return { projectRoot, sessionAgentsFolder: path.join(projectRoot, ".claude", "agents") };
}

function formatCall({ label, agentType, model, effort, answerForm, answerSchema, schema = answerSchema ?? createAnswerSchema(answerForm), message }, runFolder) {
  const head = [label, `agent: ${agentType}`, `model: ${model}`, `effort: ${effort}`, `schema: ${JSON.stringify(schema)}`].join("\n");
  return `${head}\n\n${addNamedFiles(message, runFolder)}`;
}

const formatCallFileName = callHash => `${CALL_FOLDER}/${callHash}.txt`;

function writeCalls(runFolder, plannedRun) {
  const calls = plannedRun.listStages().flatMap(stage => plannedRun.createCalls(stage));
  fs.mkdirSync(path.join(runFolder, CALL_FOLDER), { recursive: true });
  for (const call of calls) fs.writeFileSync(path.join(runFolder, formatCallFileName(call.callHash)), formatCall(call, runFolder));
}

export async function replayEngineRun(storedRun, runFolder) {
  fs.mkdirSync(runFolder, { recursive: true });
  copyInputs(storedRun, runFolder);
  copySourcesBesideTheRun(storedRun, runFolder);
  convertStoredRun(runFolder);
  const plan = readJson(path.join(storedRun, PLAN_FILE));
  const plannedRun = await PlannedRun.readFromTheChoices(runFolder, { ...plan, ...chooseFoldersOfTheProject(storedRun, runFolder) });
  writeCalls(runFolder, plannedRun);
  writeSourceHashes(runFolder);
  const { checks, pairs, unsent, runSlots, narrowedRecords, enrichmentDeclarations } = plannedRun;
  writeResultsOfTheRun(runFolder, { checks, pairs, unsent, runSlots, narrowedRecords, enrichmentDeclarations, stageCosts: plan.stageCosts });
}

export const readReplayedTexts = runFolder => readTexts(runFolder, isComparedFile);

const holdsTheFormerResults = texts => texts.has(RESULTS_FILE) && JSON.parse(texts.get(RESULTS_FILE)).version === FORMER_RESULTS_FILE_VERSION;

// The results of a replay are compared in the form of the expected ones, so a stored run of the former form is converted by the converter and not read apart.
export function readReplayedTextsInTheFormOf(expected, runFolder) {
  const replayed = readReplayedTexts(runFolder);
  if (!holdsTheFormerResults(expected) || holdsTheFormerResults(replayed)) return replayed;

  const formerFile = path.join(runFolder, FORMER_RESULTS_FILE);
  writeJsonFile(formerFile, convertResultsToVersion4(readJson(path.join(runFolder, RESULTS_FILE)), readAbstractionsWithTheirEnrichments(runFolder)));
  const formerText = replaceRunFolders(fs.readFileSync(formerFile, "utf8"), [readOriginalRunFolder(runFolder), runFolder]);
  return new Map([...replayed, [RESULTS_FILE, formerText]]);
}

function listStoredCalls(storedRun) {
  const answerFolder = path.join(storedRun, ANSWER_FOLDER);
  const answerFiles = listFiles(answerFolder).filter(file => !file.includes("/") && file.endsWith(".json"));
  return answerFiles.map(file => readJson(path.join(answerFolder, file)).call);
}

export function readStoredEngineTexts(storedRun) {
  const sourceRoot = readSourceRoot(storedRun);
  const runFolders = [sourceRoot, storedRun];
  const calls = listStoredCalls(storedRun).map(call => [formatCallFileName(call.callHash), replaceRunFolders(formatCall(call, storedRun), runFolders)]);
  return new Map([...calls, ...readTexts(storedRun, file => REPORT_FILES.includes(file))]);
}

export const isStoredAsACall = (storedTexts, file) => !file.startsWith(`${CALL_FOLDER}/`) || storedTexts.has(file);
