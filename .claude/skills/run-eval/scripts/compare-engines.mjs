#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";
import { isAskedLine, listLinesOfTheCodeCase } from "../../../../plugins/laminar/evals/code-case-lines.mjs";
import { gradeTheCodeCase } from "../../../../plugins/laminar/evals/grade-code-case.mjs";
import { DocumentGradeStop, Expectation } from "../../../../plugins/laminar/evals/grade-document.mjs";
import { readLinesOfTheExpectation } from "../../../../plugins/laminar/evals/grade.mjs";
import { isFinished, readTheRound, RoundStop } from "./headless/Round.mjs";
import { GRADER, readCaseFoldersMap, readCaseNames, REVIEW_CASES } from "./suite/suite-layout.mjs";
import { REVIEW_FILE, writeTheReview } from "./write-engine-review.mjs";

const USAGE = [
  "usage: compare-engines.mjs --present <suite folder of the code review> --new <run root of run-headless.mjs> [--cases <cases folder>]",
  "                           [--present-usage <usage.json> ...] [--new-usage <usage.json> ...]",
  "compares both engines on the lines of the code cases that the review of any abstraction checks and answered, by the first run of each case",
  "a usage.json comes from run-usage.mjs; it prints counts only, and no line of a case",
].join("\n");

const FIRST_REPETITION = "rep-1";

const GRADED_LINE = /^(PASS|FAIL)\s+(.+?) — (.+)$/;

const FORBIDDEN_ENDING = /forbidden finding/;

const UNLISTED_ENDING = /and the case allows no other/;

const NOT_FOUND_ENDINGS = ["no finding raised", "nothing raised under To consider"];

const HEAD_LENGTH_LIMIT = 72;

const EXIT_CODE_OF_A_USAGE_ERROR = 2;

const Outcome = Object.freeze({
  FOUND: "found",
  NOT_AS_ASKED: "raised, not as the line asks",
  MISSED: "missed",
  WRONG: "wrong",
  CLEAR: "clear",
});

const NO_PRESENT_REVIEW = "the present review has no review.md of the case";

const NO_NEW_RUN = "the new engine has no finished run of the case";

class CompareStop extends Error {}

const shorten = text => (text.length > HEAD_LENGTH_LIMIT ? `${text.slice(0, HEAD_LENGTH_LIMIT - 3)}...` : text);

function createGradeHead({ failure, abstractions: [{ kind, name, enclosing }] }) {
  return `${shorten(`${kind} ${name}${enclosing ? ` in ${enclosing}` : ""}`)}, ${failure}`;
}

function readOutcome(verdict, ending) {
  if (FORBIDDEN_ENDING.test(ending)) return verdict === "PASS" ? Outcome.CLEAR : Outcome.WRONG;
  if (verdict === "PASS") return Outcome.FOUND;
  return NOT_FOUND_ENDINGS.includes(ending) ? Outcome.MISSED : Outcome.NOT_AS_ASKED;
}

function gradeTheReviewFile(caseDir, reviewFile) {
  const graded = spawnSync(process.execPath, [GRADER, caseDir, reviewFile], { encoding: "utf8", maxBuffer: 1 << 26 });
  if (graded.status !== 0 && graded.status !== 1) throw new CompareStop(`grade.mjs stopped on ${caseDir}: ${graded.stderr.trim()}`);

  const outcomeByKeyMap = new Map();
  for (const line of graded.stdout.split("\n")) {
    const match = GRADED_LINE.exec(line);
    if (match === null || UNLISTED_ENDING.test(line)) continue;
    const [, verdict, head, ending] = match;
    const expectation = FORBIDDEN_ENDING.test(ending) ? Expectation.FORBIDDEN : Expectation.EXPECTED;
    outcomeByKeyMap.set(`${expectation}\n${head}`, readOutcome(verdict, ending));
  }
  return caseLine => {
    const outcome = outcomeByKeyMap.get(`${caseLine.expectation}\n${createGradeHead(caseLine)}`);
    if (outcome === undefined) throw new CompareStop(`grade.mjs printed no result for a line of ${caseDir}`);
    return outcome;
  };
}

function countLinesNotChecked(caseDir) {
  const { expected, mustNot, limited } = readLinesOfTheExpectation(caseDir);
  const countByFailureMap = new Map();
  for (const { lead } of [...expected, ...mustNot, ...limited]) countByFailureMap.set(lead, (countByFailureMap.get(lead) ?? 0) + 1);
  for (const { failure } of listLinesOfTheCodeCase(caseDir)) countByFailureMap.set(failure, countByFailureMap.get(failure) - 1);
  return [...countByFailureMap].filter(([, count]) => count > 0);
}

function compareTheCase({ caseDir, presentReview, newRunFolder }) {
  const notChecked = countLinesNotChecked(caseDir);
  const missingRunReason = presentReview === undefined ? NO_PRESENT_REVIEW : newRunFolder === undefined ? NO_NEW_RUN : undefined;
  if (missingRunReason !== undefined) {
    return { notChecked, lines: [], reasonsNotCompared: listLinesOfTheCodeCase(caseDir).filter(isAskedLine).map(() => missingRunReason) };
  }

  const { grades, linesNotGraded } = gradeTheCodeCase(caseDir, newRunFolder);
  const readPresentOutcome = gradeTheReviewFile(caseDir, presentReview);
  const readNewOutcome = gradeTheReviewFile(caseDir, writeTheReview(newRunFolder));
  return {
    notChecked,
    lines: grades.map(({ caseLine }) => ({ expectation: caseLine.expectation, present: readPresentOutcome(caseLine), new: readNewOutcome(caseLine) })),
    reasonsNotCompared: linesNotGraded.map(({ reason }) => reason),
  };
}

function createPresentReviewByCaseMap(suite) {
  const caseFoldersMap = readCaseFoldersMap(suite);
  return new Map(readCaseNames(suite).map(caseName => {
    const reviewFile = path.join(suite, "runs", FIRST_REPETITION, caseFoldersMap.get(caseName) ?? caseName, REVIEW_FILE);
    return [caseName, fs.existsSync(reviewFile) ? reviewFile : undefined];
  }));
}

function createNewRunFolderByCaseMap(runRoot) {
  const firstRuns = readTheRound(runRoot).runs.filter(run => run.isACodeCase && run.repeat === 1);
  return new Map(firstRuns.map(run => [path.basename(run.caseFolder), isFinished(runRoot, run) ? path.join(runRoot, run.folder, "run") : undefined]));
}

function sumTheUsage(usageFiles) {
  if (usageFiles.length === 0) return { dollars: "not measured", seconds: "not measured" };
  const usages = usageFiles.map(file => JSON.parse(fs.readFileSync(file, "utf8")));
  return {
    dollars: usages.reduce((sum, usage) => sum + usage.dollars, 0).toFixed(2),
    seconds: String(usages.reduce((sum, usage) => sum + usage.wall_seconds, 0)),
  };
}

const formatRow = (title, present, ofTheNew) => `${title.padEnd(44)}${String(present).padStart(14)}${String(ofTheNew).padStart(14)}`;

function formatOutcomeRow(title, lines, outcome) {
  const count = engine => lines.filter(line => line[engine] === outcome).length;
  return formatRow(title, count("present"), count("new"));
}

function formatCounts(keyedCounts, formatCount) {
  const countByKeyMap = new Map();
  for (const [key, count] of keyedCounts) countByKeyMap.set(key, (countByKeyMap.get(key) ?? 0) + count);
  const formattedCounts = [...countByKeyMap].sort(([left], [right]) => left.localeCompare(right)).map(([key, count]) => formatCount(key, count));
  return formattedCounts.length === 0 ? ["  none"] : formattedCounts;
}

function formatTheComparison(compared, usage) {
  const lines = compared.flatMap(each => each.lines);
  const expected = lines.filter(line => line.expectation === Expectation.EXPECTED);
  const forbidden = lines.filter(line => line.expectation === Expectation.FORBIDDEN);
  const casesWithLines = compared.filter(each => each.lines.length > 0).length;
  return [
    `${lines.length} line(s) of ${casesWithLines} case(s) compared, of ${compared.length} case(s)`,
    formatRow("", "present", "new engine"),
    formatOutcomeRow(`found, of ${expected.length} expected`, expected, Outcome.FOUND),
    formatOutcomeRow(Outcome.NOT_AS_ASKED, expected, Outcome.NOT_AS_ASKED),
    formatOutcomeRow(Outcome.MISSED, expected, Outcome.MISSED),
    formatOutcomeRow(`wrong, of ${forbidden.length} forbidden`, forbidden, Outcome.WRONG),
    formatRow("cost in dollars", usage.present.dollars, usage.new.dollars),
    formatRow("time in seconds", usage.present.seconds, usage.new.seconds),
    "cost and time are those of the whole runs in the usage files, also of the lines and checks that are not compared",
    "NOT CHECKED by the new engine, counted for neither engine:",
    ...formatCounts(compared.flatMap(each => each.notChecked), (failure, count) => `  ${failure}: ${count} line(s)`),
    "NOT COMPARED, lines of a failure that the new engine checks:",
    ...formatCounts(compared.flatMap(each => each.reasonsNotCompared.map(reason => [reason, 1])), (reason, count) => `  ${count} line(s): ${reason}`),
  ].join("\n");
}

function compareTheEngines(argv) {
  let values;
  try {
    values = parseArgs({
      args: argv,
      options: {
        present: { type: "string" }, new: { type: "string" }, cases: { type: "string" }, help: { type: "boolean" },
        "present-usage": { type: "string", multiple: true }, "new-usage": { type: "string", multiple: true },
      },
    }).values;
  } catch (error) {
    console.error(`${error.message}\n${USAGE}`);
    return EXIT_CODE_OF_A_USAGE_ERROR;
  }
  if (values.help) {
    console.log(USAGE);
    return 0;
  }
  if (values.present === undefined || values.new === undefined) {
    console.error(USAGE);
    return EXIT_CODE_OF_A_USAGE_ERROR;
  }

  try {
    const casesFolder = path.resolve(values.cases ?? REVIEW_CASES);
    const presentReviewByCaseMap = createPresentReviewByCaseMap(path.resolve(values.present));
    const newRunFolderByCaseMap = createNewRunFolderByCaseMap(path.resolve(values.new));
    const caseNames = [...new Set([...presentReviewByCaseMap.keys(), ...newRunFolderByCaseMap.keys()])].sort();
    const compared = caseNames.map(caseName => compareTheCase({
      caseDir: path.join(casesFolder, caseName),
      presentReview: presentReviewByCaseMap.get(caseName),
      newRunFolder: newRunFolderByCaseMap.get(caseName),
    }));
    const usage = { present: sumTheUsage(values["present-usage"] ?? []), new: sumTheUsage(values["new-usage"] ?? []) };
    console.log(formatTheComparison(compared, usage));
    return 0;
  } catch (error) {
    if (!(error instanceof CompareStop) && !(error instanceof RoundStop) && !(error instanceof DocumentGradeStop)) throw error;
    console.error(error.message);
    return EXIT_CODE_OF_A_USAGE_ERROR;
  }
}

process.exitCode = compareTheEngines(process.argv.slice(2));
