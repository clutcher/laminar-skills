// Grades the review.md of every case of a suite against the expected.md of its case, and finds the run folder of each case through case-map.json.
// A case with a call that got no answer is graded missing, because nothing judged what the call asks about, and suite-next.mjs asks it again.
// It writes grades.md, and grades-rep-1.md in the form the eval integrity tool reads, both by case name.
// Where suite-unread.mjs wrote unread-units.json, a passed or failed case that holds a judge call which returned without a read of its unit is graded unit not read.
// usage: node suite-grade.mjs --suite <folder> [--jobs 8] [--suites-folder <folder>]
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { GRADER, SUITES_FOLDER_OPTION, getCacheFolder, getCaseDir, getRunFolder, readCaseFoldersMap, readCaseNames, readSuitesFolder } from "./suite-layout.mjs";
import { listLabelsOfTheFailedCalls } from "../headless/CallsWithNoAnswer.mjs";
import { getOutputTail, runNode, runWithJobLimit } from "./child-processes.mjs";

const USAGE = "usage: node suite-grade.mjs --suite <folder> [--jobs 8] [--suites-folder <folder>]";
const GRADER_STOPPED_STATUS = 2;
const Grade = Object.freeze({ PASS: "pass", FAIL: "fail", UNIT_NOT_READ: "unit not read", MISSING: "missing", ERROR: "error" });
const UNREAD_UNITS_FILE = "unread-units.json";

function readOptions() {
  const { values } = parseArgs({ options: { suite: { type: "string" }, jobs: { type: "string", default: "8" }, ...SUITES_FOLDER_OPTION } });
  const jobs = Number(values.jobs);
  if (!values.suite || !Number.isInteger(jobs) || jobs < 1) {
    console.error(USAGE);
    process.exit(2);
  }

  const suite = path.resolve(values.suite);
  if (!fs.existsSync(path.join(suite, "cases.txt"))) {
    console.error(`suite-grade: ${suite} holds no cases.txt, so run suite-prepare.mjs first`);
    process.exit(2);
  }

  return { suite, jobs, suitesFolder: readSuitesFolder(values) };
}

async function gradeCase(suite, caseName, caseFolder) {
  const runFolder = getRunFolder(suite, caseFolder, suitesFolder);
  const review = path.join(runFolder, "review.md");
  if (!fs.existsSync(review)) return { caseName, grade: Grade.MISSING, failingLines: [], summary: "" };

  const failedLabels = listLabelsOfTheFailedCalls(runFolder);
  if (failedLabels.length > 0) return { caseName, grade: Grade.MISSING, failingLines: [`no answer: ${failedLabels.join(", ")}`], summary: "" };

  const graded = await runNode([GRADER, getCaseDir(caseName), review], getCacheFolder(suite));
  const lines = graded.stdout.split("\n");
  const failingLines = lines.filter(line => line.startsWith("FAIL"));
  const summary = lines.filter(line => line.includes("graded results passed")).pop() || "";
  if (graded.status === GRADER_STOPPED_STATUS && !failingLines.length) return { caseName, grade: Grade.ERROR, failingLines: [getOutputTail(graded.stderr)], summary };

  const grade = graded.status === 0 && !failingLines.length ? Grade.PASS : Grade.FAIL;
  return { caseName, grade, failingLines, summary };
}

// The units not read of each case folder, such as ["U2 judge-simplicity-method"], empty where suite-unread.mjs has not run.
function readUnreadUnitsByCaseFolderMap(suite) {
  const unreadUnitsByCaseFolderMap = new Map();
  const unreadUnitsFile = path.join(suite, UNREAD_UNITS_FILE);
  if (!fs.existsSync(unreadUnitsFile)) return unreadUnitsByCaseFolderMap;

  for (const call of JSON.parse(fs.readFileSync(unreadUnitsFile, "utf8")).unreadCalls) {
    const units = unreadUnitsByCaseFolderMap.get(call.caseFolder) || [];
    unreadUnitsByCaseFolderMap.set(call.caseFolder, [...units, `${call.unit} ${call.judge}`]);
  }

  return unreadUnitsByCaseFolderMap;
}

// The grader result stays in graderGrade, so a rerun of just these runs can be compared with it.
function markUnitNotRead(graded, unreadUnits) {
  if (!unreadUnits || ![Grade.PASS, Grade.FAIL].includes(graded.grade)) return graded;

  return { ...graded, grade: Grade.UNIT_NOT_READ, graderGrade: graded.grade, unreadUnits, failingLines: [`not read: ${unreadUnits.join(", ")}`, ...graded.failingLines] };
}

// grades.md shows the case name plain, and grades-rep-1.md in backticks, because the eval integrity tool finds a graded case by the row `| \`<case>\` |`.
function formatGradesTable(grades, formatCaseCell) {
  const rows = grades.map(({ caseName, grade, failingLines }) => `| ${formatCaseCell(caseName)} | ${grade} | ${failingLines.map(line => line.replace(/\|/g, "\\|")).join("<br>")} |`);
  return ["# Grades", "", "| Case | Grade | Failing lines |", "|---|---|---|", ...rows, ""].join("\n");
}

const { suite, jobs, suitesFolder } = readOptions();
const caseNames = readCaseNames(suite);
const caseFoldersMap = readCaseFoldersMap(suite);
const unreadUnitsByCaseFolderMap = readUnreadUnitsByCaseFolderMap(suite);
const grades = await runWithJobLimit(caseNames.map(caseName => async () => {
  const caseFolder = caseFoldersMap.get(caseName) || caseName;
  return markUnitNotRead(await gradeCase(suite, caseName, caseFolder), unreadUnitsByCaseFolderMap.get(caseFolder));
}), jobs);
fs.writeFileSync(path.join(suite, "grades.json"), `${JSON.stringify(grades, null, 2)}\n`);
fs.writeFileSync(path.join(suite, "grades.md"), formatGradesTable(grades, caseName => caseName));
fs.writeFileSync(path.join(suite, "grades-rep-1.md"), formatGradesTable(grades, caseName => `\`${caseName}\``));
const countOf = grade => grades.filter(graded => graded.grade === grade).length;
console.log(`suite-grade: ${countOf(Grade.PASS)} passed, ${countOf(Grade.FAIL)} failed, ${countOf(Grade.UNIT_NOT_READ)} unit not read, ${countOf(Grade.MISSING)} missing, ${countOf(Grade.ERROR)} grader errors, of ${grades.length} cases`);
