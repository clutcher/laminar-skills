import path from "node:path";
import { RunStop } from "../../../../plugins/laminar/skills/review/scripts/cli/RunStop.mjs";
import { formatStepGradeLine, formatStepSummaryLines, gradeTheStep, readAnswersOfThePairsOfTheRun, readExpectedAnswersFile, StepGradeStop } from "./abstraction-eval/StepGrade.mjs";

const USAGE = "usage: node grade-step.mjs --run <run folder> --step <check id>/<step> --answers <expected answers file>";

const OPTION_KEY_BY_NAME_MAP = new Map([["--run", "run"], ["--step", "step"], ["--answers", "answers"]]);

const STEP_VALUE = /^([^/]+)\/([^/]+)$/;

function readOptions(words) {
  const options = {};
  for (let index = 0; index < words.length; index += 2) {
    const key = OPTION_KEY_BY_NAME_MAP.get(words[index]);
    if (key === undefined || words[index + 1] === undefined) return undefined;
    options[key] = words[index + 1];
  }
  const stepParts = options.step?.match(STEP_VALUE);
  if (options.run === undefined || options.answers === undefined || !stepParts) return undefined;
  return { runFolder: path.resolve(options.run), answersFile: path.resolve(options.answers), check: stepParts[1], step: stepParts[2] };
}

const options = readOptions(process.argv.slice(2));
if (options === undefined) {
  console.error(USAGE);
  process.exit(2);
}
try {
  const grades = gradeTheStep(options, readExpectedAnswersFile(options.answersFile), await readAnswersOfThePairsOfTheRun(options.runFolder));
  for (const grade of grades) console.log(formatStepGradeLine(grade));
  for (const line of formatStepSummaryLines(grades)) console.log(line);
  process.exit(grades.every(grade => grade.isMet) ? 0 : 1);
} catch (error) {
  if (!(error instanceof StepGradeStop) && !(error instanceof RunStop)) throw error;
  console.error(error.message);
  process.exit(2);
}
