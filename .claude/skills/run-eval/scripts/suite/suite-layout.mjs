import fs from "node:fs";
import path from "node:path";
import { findRepositoryRoot, readMaintainerSettings } from "../../../run-checklist/scripts/settings/MaintainerSettings.mjs";

const HERE = path.dirname(new URL(import.meta.url).pathname);
export const REPOSITORY = findRepositoryRoot(HERE);
const CONFIG = readMaintainerSettings({ repositoryRoot: REPOSITORY });

export const RUN_REVIEW = CONFIG.reviewScripts.runner;
export const GRADER = path.join(REPOSITORY, "plugins/laminar/evals/grade.mjs");
export const REVIEW_CASES = path.join(REPOSITORY, "plugins/laminar/evals/review");

const CASES_FILE = "cases.txt";
const CASE_MAP_FILE = "case-map.json";
const FIRST_REPETITION = "rep-1";
const CASE_FOLDER_PREFIX = "case-";
const SHORTEST_CASE_NUMBER_DIGITS = 2;

// A test passes --suites-folder with a temporary folder, so it leaves no run folder under .workspace/ of this repository.
export const DEFAULT_SUITES_FOLDER = path.join(REPOSITORY, ".workspace/suites");
export const SUITES_FOLDER_OPTION = { "suites-folder": { type: "string" } };

export const readSuitesFolder = values => (values["suites-folder"] ? path.resolve(values["suites-folder"]) : DEFAULT_SUITES_FOLDER);

export const getCaseDir = caseName => path.join(REVIEW_CASES, caseName);

// The Workflow tool loads a scriptPath only from the working directory, so the run folders stand under .workspace/
// of this repository, and <suite>/runs is a link to them.
export const getRunsRoot = (suite, suitesFolder) => path.join(suitesFolder, path.basename(suite), "runs");

// The case folder is the neutral name, such as case-01, of a run folder and a fixture folder: the agents read these paths,
// and a case name in them moves a judge.
export const getRunFolder = (suite, caseFolder, suitesFolder) => path.join(getRunsRoot(suite, suitesFolder), FIRST_REPETITION, caseFolder);

// The Workflow tool loads the stage files of a batch from here, so a batch stands beside the run folders.
export const getBatchFolder = (suite, batch, suitesFolder) => path.join(suitesFolder, path.basename(suite), "batches", String(batch));

export const PREPARED_FILE = "prepared.json";

export const BATCHES_FILE = "batches.json";

export const getFixtureFolder = (suite, caseFolder) => path.join(suite, "fixtures", caseFolder);

export const getCacheFolder = suite => path.join(suite, "cache");

export const hasCaseNames = suite => fs.existsSync(path.join(suite, CASES_FILE));

export function writeCaseNames(suite, caseNames) {
  fs.writeFileSync(path.join(suite, CASES_FILE), `${caseNames.join("\n")}\n`);
}

export function readCaseNames(suite) {
  return fs.readFileSync(path.join(suite, CASES_FILE), "utf8").split("\n").map(line => line.trim()).filter(Boolean);
}

// A suite that holds cases.txt but no case-map.json was made before the neutral names, so its folders carry the case names.
function isSuiteWithCaseNamedFolders(suite) {
  return hasCaseNames(suite) && !fs.existsSync(path.join(suite, CASE_MAP_FILE));
}

function readCaseNamesByFolderMap(suite) {
  const mapFile = path.join(suite, CASE_MAP_FILE);
  return fs.existsSync(mapFile) ? JSON.parse(fs.readFileSync(mapFile, "utf8")) : {};
}

// Keeps every case folder an earlier call gave, and numbers the new cases after the highest number, in sorted order.
// A fresh suite numbers its cases in the sorted order of cases.txt, with 3 digits once it holds more than 99 cases.
function addCaseFolders(caseNamesByFolderMap, caseNames) {
  const mappedCaseNames = new Set(Object.values(caseNamesByFolderMap));
  const newCaseNames = [...new Set(caseNames)].filter(caseName => !mappedCaseNames.has(caseName)).sort();
  const caseCount = mappedCaseNames.size + newCaseNames.length;
  const digits = Math.max(SHORTEST_CASE_NUMBER_DIGITS, String(caseCount).length);
  const highestNumber = Object.keys(caseNamesByFolderMap).reduce((highest, caseFolder) => Math.max(highest, Number(caseFolder.slice(CASE_FOLDER_PREFIX.length))), 0);
  const added = { ...caseNamesByFolderMap };
  newCaseNames.forEach((caseName, index) => {
    added[`${CASE_FOLDER_PREFIX}${String(highestNumber + index + 1).padStart(digits, "0")}`] = caseName;
  });
  return added;
}

// Writes case-map.json beside cases.txt, the only file of a suite that joins a case folder to its case name.
// It writes nothing for a suite whose folders carry the case names.
export function writeCaseFolders(suite, caseNames) {
  if (isSuiteWithCaseNamedFolders(suite)) return;

  const caseNamesByFolderMap = addCaseFolders(readCaseNamesByFolderMap(suite), caseNames);
  fs.writeFileSync(path.join(suite, CASE_MAP_FILE), `${JSON.stringify(caseNamesByFolderMap, null, 2)}\n`);
}

// The case folder of each case name, read from case-map.json, or the case name itself for a suite made before the map.
export function readCaseFoldersMap(suite) {
  if (isSuiteWithCaseNamedFolders(suite)) return new Map(readCaseNames(suite).map(caseName => [caseName, caseName]));

  return new Map(Object.entries(readCaseNamesByFolderMap(suite)).map(([caseFolder, caseName]) => [caseName, caseFolder]));
}

// The case name of each case folder, the inverse of readCaseFoldersMap.
export function readCaseNamesMap(suite) {
  return new Map([...readCaseFoldersMap(suite)].map(([caseName, caseFolder]) => [caseFolder, caseName]));
}
