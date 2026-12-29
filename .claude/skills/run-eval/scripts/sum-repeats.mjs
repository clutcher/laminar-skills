#!/usr/bin/env node
import path from "node:path";
import { parseArgs } from "node:util";
import { formatTheGradeOfTheCodeCase, gradeTheCodeCase } from "../../../../plugins/laminar/evals/grade-code-case.mjs";
import { DocumentGradeStop, gradeTheResults, HELD_OUT_FILE, readTheResultsFile } from "../../../../plugins/laminar/evals/grade-document.mjs";
import { formatTheRepeatSums } from "./headless/RepeatSums.mjs";
import { isFinished, readTheRound, RoundStop } from "./headless/Round.mjs";

const USAGE = [
  "usage: sum-repeats.mjs --run-root <run root of run-headless.mjs> [--code-lines] [--show-confirming]",
  "sums the finished runs of the round per check: planted lines found, clean lines hit, unlisted results, and what 1, 2 or 3 repeats agree on",
  "a run of a case folder is graded against its expected lines; it prints counts only, and no line of a case",
  "--code-lines also prints each graded line of the tuning half of the code cases, and --show-confirming those of the confirming half too",
].join("\n");

const EXIT_CODE_OF_A_STOP = 1;

const EXIT_CODE_OF_A_USAGE_ERROR = 2;

function gradeTheRun(run, reviewFolder) {
  if (run.caseFolder === undefined) return {};
  return run.isACodeCase ? gradeTheCodeCase(run.caseFolder, reviewFolder) : gradeTheResults(run.caseFolder, reviewFolder);
}

function readRun(runRoot, run) {
  const reviewFolder = path.join(runRoot, run.folder, "run");
  return { ...gradeTheRun(run, reviewFolder), isACodeCase: run.isACodeCase, document: run.document, repeat: run.repeat, results: readTheResultsFile(reviewFolder).checkResults };
}

function sumTheRepeats(argv) {
  let values;
  try {
    values = parseArgs({ args: argv, options: { "run-root": { type: "string" }, "code-lines": { type: "boolean" }, "show-confirming": { type: "boolean" }, help: { type: "boolean" } } }).values;
  } catch (error) {
    console.error(`${error.message}\n${USAGE}`);
    return EXIT_CODE_OF_A_USAGE_ERROR;
  }
  if (values.help) {
    console.log(USAGE);
    return 0;
  }
  if (values["run-root"] === undefined) {
    console.error(USAGE);
    return EXIT_CODE_OF_A_USAGE_ERROR;
  }

  try {
    const runRoot = path.resolve(values["run-root"]);
    const finished = readTheRound(runRoot).runs.filter(run => isFinished(runRoot, run));
    if (finished.length === 0) throw new RoundStop(`the round of ${runRoot} holds no finished run`);
    const runs = finished.map(run => readRun(runRoot, run));
    if (values["code-lines"]) {
      for (const run of runs.filter(({ isACodeCase }) => isACodeCase)) console.log(formatTheGradeOfTheCodeCase(run, values["show-confirming"] === true).join("\n"));
    }
    console.log(formatTheRepeatSums(runs));
    return 0;
  } catch (error) {
    if (!(error instanceof RoundStop) && !(error instanceof DocumentGradeStop)) throw error;
    console.error(error.message.includes(HELD_OUT_FILE) ? `${HELD_OUT_FILE} of a case is out of its form; grade the case with grade-document.mjs --show-held-out to read why` : error.message);
    return EXIT_CODE_OF_A_STOP;
  }
}

process.exitCode = sumTheRepeats(process.argv.slice(2));
