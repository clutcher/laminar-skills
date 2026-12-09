// Builds the fixture and prepares the run of every eval case of the review into a suite folder.
// A second call adds its cases to cases.txt and prepared.json of the suite and keeps the earlier ones.
// The run folders stand under .workspace/suites/<suite name>/runs of this repository, and <suite>/runs links to them.
// A new suite names each run folder and fixture folder case-NN, and case-map.json beside cases.txt joins each to its case,
// because the agents read the path of the run folder and a case name in it moves a judge.
// usage: node suite-prepare.mjs --suite <folder> [--cases name,name] [--jobs 8] [--batches 1] [--suites-folder <folder>]
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { GRADER, REVIEW_CASES, RUN_REVIEW, getCacheFolder, getCaseDir, getFixtureFolder, getRunFolder, getRunsRoot, hasCaseNames, SUITES_FOLDER_OPTION, readSuitesFolder, readCaseFoldersMap, readCaseNames, writeCaseFolders, writeCaseNames } from "./suite-layout.mjs";
import { writeBatchFiles } from "./batch-items.mjs";
import { collapsed, getOutputTail, runNode, runWithJobLimit } from "./child-processes.mjs";

const USAGE = "usage: node suite-prepare.mjs --suite <folder> [--cases name,name] [--jobs 8] [--batches 1] [--suites-folder <folder>]";
const PLANNED_DOLLARS_PATTERN = /dollars about \$?([\d,]+(?:\.\d+)?) up to/;

function readOptions() {
  const { values } = parseArgs({ options: { suite: { type: "string" }, cases: { type: "string" }, jobs: { type: "string", default: "8" }, batches: { type: "string", default: "1" }, ...SUITES_FOLDER_OPTION } });
  const jobs = Number(values.jobs);
  const batchCount = Number(values.batches);
  if (!values.suite || !Number.isInteger(jobs) || jobs < 1 || !Number.isInteger(batchCount) || batchCount < 1) {
    console.error(USAGE);
    process.exit(2);
  }

  const namedCases = values.cases ? values.cases.split(",").map(collapsed).filter(Boolean) : null;
  return { suite: path.resolve(values.suite), namedCases, jobs, batchCount, suitesFolder: readSuitesFolder(values) };
}

function listCaseNames() {
  return fs.readdirSync(REVIEW_CASES, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && fs.existsSync(path.join(REVIEW_CASES, entry.name, "expected.md")))
    .map(entry => entry.name)
    .sort();
}

function selectCaseNames(namedCases) {
  const caseNames = listCaseNames();
  if (!namedCases) return caseNames;

  const unknownCases = namedCases.filter(name => !caseNames.includes(name));
  if (unknownCases.length) {
    console.error(`suite-prepare: no eval case named ${unknownCases.join(", ")} under ${REVIEW_CASES}`);
    process.exit(2);
  }

  return [...new Set(namedCases)].sort();
}

async function buildFixture(suite, caseName, caseFolder) {
  const fixture = getFixtureFolder(suite, caseFolder);
  const targetFile = `${fixture}.target`;
  if (fs.existsSync(targetFile)) return { fixture, target: fs.readFileSync(targetFile, "utf8").trim() };

  const built = await runNode([GRADER, "--build", fixture, getCaseDir(caseName)], getCacheFolder(suite));
  if (built.status !== 0) return { fixture, error: `build: ${getOutputTail(built.stderr)}` };

  const target = built.stdout.trim().split("\n").pop();
  fs.writeFileSync(targetFile, `${target}\n`);
  return { fixture, target };
}

async function prepareRun(suite, caseName, runFolder, built) {
  if (fs.existsSync(path.join(runFolder, "prepare.json"))) return {};

  fs.mkdirSync(runFolder, { recursive: true });
  const cacheFolder = getCacheFolder(suite);
  const changeArgs = built.target.endsWith(".diff") ? ["--diff", built.target] : ["--repo", built.fixture, "--range", built.target];
  const extract = await runNode([RUN_REVIEW, "extract", "--run", runFolder, ...changeArgs], cacheFolder);
  if (extract.status !== 0) return { error: `extract: ${getOutputTail(extract.stderr)}` };

  const judgesOutput = await runNode([GRADER, "--judges", getCaseDir(caseName)], cacheFolder);
  if (judgesOutput.status !== 0) return { error: `judges: ${getOutputTail(judgesOutput.stderr)}` };

  const judges = judgesOutput.stdout.trim().split(/\s+/).filter(Boolean);
  const prepare = await runNode([RUN_REVIEW, "prepare", "--run", runFolder, ...judges], cacheFolder);
  if (prepare.status !== 0) return { error: `prepare: ${getOutputTail(prepare.stderr)}` };

  return {};
}

function readPlannedDollars(costPlan) {
  const found = PLANNED_DOLLARS_PATTERN.exec(String(costPlan || ""));
  return found ? Number(found[1].replace(/,/g, "")) : null;
}

function readPlannedRun(runFolder) {
  const prepared = JSON.parse(fs.readFileSync(path.join(runFolder, "prepare-return.json"), "utf8"));
  const waveCount = Array.isArray(prepared.waves) && prepared.waves.length ? prepared.waves.length : 1;
  return { waves: waveCount, dollars: readPlannedDollars(prepared.costPlan) };
}

async function prepareCase(suite, caseName, caseFolder) {
  const runFolder = getRunFolder(suite, caseFolder, suitesFolder);
  const failed = error => ({ caseName, runFolder, waves: null, dollars: null, error });
  const built = await buildFixture(suite, caseName, caseFolder);
  if (built.error) return failed(built.error);

  const prepared = await prepareRun(suite, caseName, runFolder, built);
  if (prepared.error) return failed(prepared.error);

  try {
    return { caseName, runFolder, ...readPlannedRun(runFolder), error: null };
  } catch (error) {
    return failed(`prepare-return.json: ${error.message}`);
  }
}

function linkRunsFolder(suite) {
  const runsRoot = getRunsRoot(suite, suitesFolder);
  const link = path.join(suite, "runs");
  fs.mkdirSync(runsRoot, { recursive: true });
  if (path.resolve(link) === runsRoot) return;

  if (!fs.existsSync(link) && !isLink(link)) {
    fs.symlinkSync(runsRoot, link);
    return;
  }

  if (!isLink(link) || path.resolve(suite, fs.readlinkSync(link)) !== runsRoot) {
    console.error(`suite-prepare: ${link} exists and is no link to ${runsRoot}`);
    process.exit(2);
  }
}

function isLink(file) {
  try {
    return fs.lstatSync(file).isSymbolicLink();
  } catch {
    return false;
  }
}

function printSummary(results) {
  const failedCases = results.filter(result => result.error).map(result => result.caseName);
  const casesWithSeveralWaves = results.filter(result => result.waves > 1).map(result => `${result.caseName} (${result.waves})`);
  const plannedDollars = results.reduce((total, result) => total + (result.dollars || 0), 0);
  const failedWords = failedCases.length ? ` (${failedCases.join(", ")})` : "";
  const wavesWords = casesWithSeveralWaves.length ? ` (${casesWithSeveralWaves.join(", ")})` : "";
  console.log(`suite-prepare: ${results.length - failedCases.length} prepared, ${failedCases.length} failed${failedWords}, ${casesWithSeveralWaves.length} with more than 1 wave${wavesWords}, planned dollars about ${plannedDollars.toFixed(2)}`);
}

const { suite, namedCases, jobs, batchCount, suitesFolder } = readOptions();
const caseNames = selectCaseNames(namedCases);
fs.mkdirSync(suite, { recursive: true });
linkRunsFolder(suite);
const earlierCaseNames = hasCaseNames(suite) ? readCaseNames(suite) : [];
const suiteCaseNames = [...new Set([...earlierCaseNames, ...caseNames])].sort();
writeCaseFolders(suite, suiteCaseNames);
writeCaseNames(suite, suiteCaseNames);
const caseFoldersMap = readCaseFoldersMap(suite);

const results = await runWithJobLimit(caseNames.map(caseName => () => prepareCase(suite, caseName, caseFoldersMap.get(caseName))), jobs);
const preparedFile = path.join(suite, "prepared.json");
const preparedCasesMap = fs.existsSync(preparedFile) ? JSON.parse(fs.readFileSync(preparedFile, "utf8")) : {};
for (const { caseName, ...prepared } of results) preparedCasesMap[caseName] = prepared;
fs.writeFileSync(preparedFile, `${JSON.stringify(preparedCasesMap, null, 2)}\n`);
const weightedJudgeItems = Object.values(preparedCasesMap).filter(prepared => !prepared.error).map(({ runFolder, waves, dollars }) => ({ item: { runFolder, waves }, weight: dollars || 0 }));
const batchSizes = writeBatchFiles(suite, "judge", weightedJudgeItems, batchCount);
for (const result of results.filter(result => result.error)) console.error(`suite-prepare: ${result.caseName}: ${result.error}`);
printSummary(results);
console.log(`suite-prepare: judge-items-1.json to judge-items-${batchCount}.json hold ${batchSizes.join(", ")} run(s); run folders under ${getRunsRoot(suite, suitesFolder)}`);
