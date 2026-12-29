import fs from "node:fs";
import path from "node:path";
import { readJsonFile } from "../../../../../plugins/laminar/skills/review/scripts/files/jsonFile.mjs";
import { ANSWER_FOLDER, findAnswer } from "../../../../../plugins/laminar/skills/review/scripts/ask/AnswerFolder.mjs";
import { addThePreparation } from "../../../../../plugins/laminar/skills/review/scripts/ask/Preparation.mjs";
import { formatTargetText } from "../../../../../plugins/laminar/skills/review/scripts/ask/QuestionCall.mjs";
import { listStepsOfThePair } from "../../../../../plugins/laminar/skills/review/scripts/ask/StageCalls.mjs";
import { readPlannedRunOfThePlan, readRunPlan } from "../../../../../plugins/laminar/skills/review/scripts/cli/RunPlan.mjs";
import { listClosedValuesByFieldNameMap } from "./ClosedFields.mjs";

const ANSWER_FILE_ENDING = ".json";

const EXPECTED_ANSWER_KEYS = Object.freeze(["check", "abstraction", "step", "answer"]);

const NO_ANSWER = "no answer";

export class StepGradeStop extends Error {}

const formatTheCallOfTheStep = ({ check, step, abstraction }) => `${check}/${step} ${abstraction}`;

export function readExpectedAnswersFile(answersFile) {
  const answers = readJsonFile(answersFile);
  const isAnExpectedAnswer = entry => EXPECTED_ANSWER_KEYS.every(key => entry?.[key] !== undefined);
  if (!Array.isArray(answers) || !answers.every(isAnExpectedAnswer)) {
    throw new StepGradeStop(`${answersFile} is not a list of objects with the keys ${EXPECTED_ANSWER_KEYS.join(", ")}`);
  }
  return answers;
}

export function readAnswerFilesOfTheRun(runFolder) {
  const answerFolder = path.join(runFolder, ANSWER_FOLDER);
  if (!fs.existsSync(answerFolder)) throw new StepGradeStop(`${answerFolder} is missing; run the stages of the run first`);
  return fs.readdirSync(answerFolder)
    .filter(fileName => fileName.endsWith(ANSWER_FILE_ENDING))
    .sort()
    .map(fileName => readJsonFile(path.join(answerFolder, fileName)));
}

export function listAnswersOfThePairs(pairs, findAnswerByHash) {
  const answeredCalls = pairs
    .flatMap(pair => [...listStepsOfThePair(pair, findAnswerByHash)].flatMap(([step, { calls }]) => calls.map(call => ({ check: pair.check.id, step, call }))))
    .map(callOfTheStep => ({ ...callOfTheStep, answer: findAnswerByHash(callOfTheStep.call.callHash) }));
  return answeredCalls.filter(({ answer }) => answer !== undefined);
}

export async function readAnswersOfThePairsOfTheRun(runFolder) {
  const { pairs, runSlots } = await readPlannedRunOfThePlan(runFolder, readRunPlan(runFolder));
  const findAnswerByHash = callHash => findAnswer(runFolder, callHash);
  return listAnswersOfThePairs(addThePreparation(pairs, runSlots.prepare, findAnswerByHash), findAnswerByHash);
}

function gradeTheExpectedAnswer(expected, answerFiles) {
  const label = formatTheCallOfTheStep(expected);
  const answerFile = answerFiles.find(({ check, step, call }) => check === expected.check && step === expected.step && formatTargetText(call.target, call.partNumber) === expected.abstraction);
  if (answerFile === undefined) return [{ label, field: undefined, isMet: false, expectedValue: undefined, foundValue: NO_ANSWER }];

  const { answerForm } = answerFile.call;
  if (answerForm === undefined) throw new StepGradeStop(`${label}: the step answers in a JSON schema, and the step grade reads the closed fields of an answer form`);
  const foundValueByFieldNameMap = listClosedValuesByFieldNameMap(answerForm, answerFile.answer);
  return [...listClosedValuesByFieldNameMap(answerForm, expected.answer)].map(([field, expectedValue]) => {
    const foundValue = foundValueByFieldNameMap.get(field) ?? NO_ANSWER;
    return { label, field, isMet: foundValue === expectedValue, expectedValue, foundValue };
  });
}

export function gradeTheStep({ check, step }, expectedAnswers, answerFiles) {
  const expectedOfTheStep = expectedAnswers.filter(expected => expected.check === check && expected.step === step);
  if (expectedOfTheStep.length === 0) throw new StepGradeStop(`the answers file holds no answer of the step ${check}/${step}`);
  return expectedOfTheStep.flatMap(expected => gradeTheExpectedAnswer(expected, answerFiles));
}

export function formatStepGradeLine({ label, field, isMet, expectedValue, foundValue }) {
  if (field === undefined) return `FAIL  ${label}: ${foundValue}`;
  return `${isMet ? "PASS" : "FAIL"}  ${label} ${field}: expected ${expectedValue}, got ${foundValue}`;
}

export function formatStepSummaryLines(grades) {
  const fields = [...new Set(grades.map(grade => grade.field).filter(field => field !== undefined))];
  const lines = fields.map(field => {
    const gradesOfTheField = grades.filter(grade => grade.field === field);
    return `${field}: ${gradesOfTheField.filter(grade => grade.isMet).length}/${gradesOfTheField.length} right`;
  });
  const unansweredCount = grades.filter(grade => grade.field === undefined).length;
  return [...lines, `${unansweredCount} call(s) with no answer`];
}
