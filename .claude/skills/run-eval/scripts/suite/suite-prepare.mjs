// Builds the fixture and plans the run of every eval case of the review into a suite folder.
// A second call adds its cases to cases.txt and prepared.json of the suite and keeps the earlier ones.
// The run folders stand under .workspace/suites/<suite name>/runs of this repository, and <suite>/runs links to them.
// A new suite names each run folder and fixture folder case-NN, and case-map.json beside cases.txt joins each to its case,
// because the agents read the path of the run folder and a case name in it moves a judge.
// usage: node suite-prepare.mjs --suite <folder> [--cases name,name] [--jobs 8] [--suites-folder <folder>]
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { GRADER, REVIEW_CASES, RUN_REVIEW, getCacheFolder, getCaseDir, getFixtureFolder, getRunFolder, getRunsRoot, hasCaseNames, BATCHES_FILE, PREPARED_FILE, SUITES_FOLDER_OPTION, readSuitesFolder, readCaseFoldersMap, readCaseNames, writeCaseFolders, writeCaseNames } from "./suite-layout.mjs";
import { RUN_PLAN_FILE } from "../../../../../plugins/laminar/skills/review/scripts/cli/RunPlan.mjs";
import { readPlannedCostOfTheReview } from "../headless/PlannedCostOfTheReview.mjs";
import { groupByTheirCalls } from "../headless/SharedSession.mjs";
import { collapsed, getOutputTail, runNode, runWithJobLimit } from "./child-processes.mjs";

const USAGE = "usage: node suite-prepare.mjs --suite <folder> [--cases name,name] [--jobs 8] [--suites-folder <folder>]";

function readOptions() {
  const { values } = parseArgs({ options: { suite: { type: "string" }, cases: { type: "string" }, jobs: { type: "string", default: "8" }, ...SUITES_FOLDER_OPTION } });
  const jobs = Number(values.jobs);
  if (!values.suite || !Number.isInteger(jobs) || jobs < 1) {
    console.error(USAGE);
    process.exit(2);
  }

  const namedCases = values.cases ? values.cases.split(",").map(collapsed).filter(Boolean) : null;
  return { suite: path.resolve(values.suite), namedCases, jobs, suitesFolder: readSuitesFolder(values) };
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

async function planRun(suite, caseName, runFolder, built) {
  fs.mkdirSync(runFolder, { recursive: true });
  const cacheFolder = getCacheFolder(suite);
  const changeArgs = built.target.endsWith(".diff") ? ["--diff", built.target] : ["--repo", built.fixture, "--range", built.target];
  const extract = await runNode([RUN_REVIEW, "extract", "--run", runFolder, ...changeArgs], cacheFolder);
  if (extract.status !== 0) return { error: `extract: ${getOutputTail(extract.stderr)}` };

  const judgesOutput = await runNode([GRADER, "--judges", getCaseDir(caseName)], cacheFolder);
  if (judgesOutput.status !== 0) return { error: `judges: ${getOutputTail(judgesOutput.stderr)}` };

  const judgeOptions = judgesOutput.stdout.trim().split(/\s+/).filter(Boolean);
  const plan = await runNode([RUN_REVIEW, "plan", "--run", runFolder, ...judgeOptions], cacheFolder);
  if (plan.status !== 0) return { error: `plan: ${getOutputTail(plan.stderr)}` };

  return { dollars: readPlannedCostOfTheReview(runFolder).dollars, judgeOptions };
}

async function prepareCase(suite, caseName, caseFolder, earlier) {
  const runFolder = getRunFolder(suite, caseFolder, suitesFolder);
  if (earlier?.error === null && fs.existsSync(path.join(runFolder, RUN_PLAN_FILE))) return { ...earlier, caseName };

  const failed = error => ({ caseName, runFolder, dollars: null, error });
  const built = await buildFixture(suite, caseName, caseFolder);
  if (built.error) return failed(built.error);

  const planned = await planRun(suite, caseName, runFolder, built);
  return planned.error ? failed(planned.error) : { caseName, runFolder, ...planned, error: null };
}

const readPlan = runFolder => JSON.parse(fs.readFileSync(path.join(runFolder, RUN_PLAN_FILE), "utf8"));

const readBatches = suite => (fs.existsSync(path.join(suite, BATCHES_FILE)) ? JSON.parse(fs.readFileSync(path.join(suite, BATCHES_FILE), "utf8")) : []);

// A batch of an earlier call may be asked already, so it stays as it is and the new runs come after it.
function writeBatches(suite, preparedCasesMap) {
  const batches = readBatches(suite);
  const batchedRunFolders = new Set(batches.flat());
  const newRunFolders = Object.values(preparedCasesMap).filter(({ error, runFolder }) => !error && !batchedRunFolders.has(runFolder)).map(({ runFolder }) => runFolder);
  const allBatches = [...batches, ...groupByTheirCalls(newRunFolders, readPlan)];
  fs.writeFileSync(path.join(suite, BATCHES_FILE), `${JSON.stringify(allBatches, null, 2)}\n`);
  return allBatches;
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

function printSummary(results, batches) {
  const failedCases = results.filter(result => result.error).map(result => result.caseName);
  const plannedDollars = results.reduce((total, result) => total + (result.dollars || 0), 0);
  const failedWords = failedCases.length ? ` (${failedCases.join(", ")})` : "";
  console.log(`suite-prepare: ${results.length - failedCases.length} prepared, ${failedCases.length} failed${failedWords}, planned dollars about ${plannedDollars.toFixed(2)}`);
  console.log(`suite-prepare: ${batches.length} batch(es) hold ${batches.map(batch => batch.length).join(", ")} run(s)`);
}

const { suite, namedCases, jobs, suitesFolder } = readOptions();
const caseNames = selectCaseNames(namedCases);
fs.mkdirSync(suite, { recursive: true });
linkRunsFolder(suite);
const earlierCaseNames = hasCaseNames(suite) ? readCaseNames(suite) : [];
const suiteCaseNames = [...new Set([...earlierCaseNames, ...caseNames])].sort();
writeCaseFolders(suite, suiteCaseNames);
writeCaseNames(suite, suiteCaseNames);
const caseFoldersMap = readCaseFoldersMap(suite);

const preparedFile = path.join(suite, PREPARED_FILE);
const preparedCasesMap = fs.existsSync(preparedFile) ? JSON.parse(fs.readFileSync(preparedFile, "utf8")) : {};
const results = await runWithJobLimit(caseNames.map(caseName => () => prepareCase(suite, caseName, caseFoldersMap.get(caseName), preparedCasesMap[caseName])), jobs);
for (const { caseName, ...prepared } of results) preparedCasesMap[caseName] = prepared;
fs.writeFileSync(preparedFile, `${JSON.stringify(preparedCasesMap, null, 2)}\n`);
printSummary(results, writeBatches(suite, preparedCasesMap));
for (const { caseName, error } of results) if (error) console.error(`suite-prepare: ${caseName}: ${error}`);
