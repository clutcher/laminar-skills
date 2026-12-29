import { readJsonFile } from "../files/jsonFile.mjs";
import { findAnswer, writeFrozenAnswer } from "../ask/AnswerFolder.mjs";
import { formatTargetText } from "../ask/QuestionCall.mjs";
import { listStepsOfThePair } from "../ask/StageCalls.mjs";
import { findProblemsOfTheAnswer } from "../checks/AnswerForm.mjs";
import { findProblemsOfTheSchema } from "../checks/AnswerSchema.mjs";
import { listStagesOfTheCheck } from "../checks/CheckFolder.mjs";
import { isPlainObject } from "../collections/PlainObject.mjs";
import { RunStop } from "./RunStop.mjs";

export const FROZEN_ANSWER_KEYS = Object.freeze(["check", "abstraction", "step", "answer"]);

const holdsExactlyTheKeys = entry => isPlainObject(entry) && Object.keys(entry).length === FROZEN_ANSWER_KEYS.length && FROZEN_ANSWER_KEYS.every(key => Object.hasOwn(entry, key));

const describeFrozenAnswer = ({ check, abstraction, step }) => `${check}/${step} ${abstraction}`;

const isTheAnswerOfTheCall = (frozenAnswer, pair, stepName, call) => frozenAnswer.check === pair.check.id && frozenAnswer.step === stepName && frozenAnswer.abstraction === formatTargetText(call.target, call.partNumber);

function readFrozenAnswers(answersFile) {
  const frozenAnswers = readJsonFile(answersFile);
  if (!Array.isArray(frozenAnswers)) throw new RunStop(`the answers file ${answersFile} holds no list`);

  const wrongIndex = frozenAnswers.findIndex(entry => !holdsExactlyTheKeys(entry));
  if (wrongIndex >= 0) throw new RunStop(`the answers file ${answersFile}: the entry [${wrongIndex}] holds exactly the keys ${FROZEN_ANSWER_KEYS.join(", ")}`);
  return frozenAnswers;
}

const listEarlierStepNames = (check, stepName) => {
  const stages = listStagesOfTheCheck(check);
  return stages.slice(0, stages.findIndex(stepNames => stepNames.includes(stepName))).flat();
};

function findProblemsOfTheFrozenAnswer({ answerForm, answerSchema, batch, shownFields }, { answer }) {
  if (batch !== undefined) return ['the step has "batch", so its form is that of 1 message about several targets, and the answer of 1 target cannot be checked against it; ask this step with --only instead of giving its answer'];
  if (answerSchema !== undefined) return findProblemsOfTheSchema(answerSchema, answer);
  return findProblemsOfTheAnswer(answerForm, answer, shownFields);
}

function saveFrozenAnswer(runFolder, call, frozenAnswer) {
  const problems = findProblemsOfTheFrozenAnswer(call, frozenAnswer);
  if (problems.length > 0) throw new RunStop(`the frozen answer ${describeFrozenAnswer(frozenAnswer)} is out of the answer form of its step: ${problems.join("; ")}`);
  writeFrozenAnswer(runFolder, call, frozenAnswer.answer);
}

function stopOnAnAnswerOfNoCall(frozenAnswers, savedAnswers) {
  const unusedAnswer = frozenAnswers.find(frozenAnswer => !savedAnswers.has(frozenAnswer));
  if (unusedAnswer === undefined) return;
  throw new RunStop(`the frozen answer ${describeFrozenAnswer(unusedAnswer)} belongs to no call before the step; it names another check, a later step, or an abstraction that this plan does not ask about`);
}

export function stopOnAStepThatReadsThePreparation(pairs, { checkId, stepName }, findAnswerByHash) {
  const isOwedByAPair = pair => {
    const stepByNameMap = listStepsOfThePair(pair, findAnswerByHash);
    return [...listEarlierStepNames(pair.check, stepName), stepName].some(name => stepByNameMap.get(name).isOwedAPreparation);
  };
  if (!pairs.some(isOwedByAPair)) return;
  throw new RunStop(`the step ${checkId}/${stepName} reads what the preparation of the run makes, and --only runs no preparation; plan the check with --checks ${checkId} in place of --only`);
}

export function saveFrozenAnswers(runFolder, pairs, { stepName }, answersFile) {
  const frozenAnswers = readFrozenAnswers(answersFile);
  const findAnswerByHash = callHash => findAnswer(runFolder, callHash);
  const savedAnswers = new Set();
  for (const pair of pairs) {
    for (const earlierStepName of listEarlierStepNames(pair.check, stepName)) {
      const { calls } = listStepsOfThePair(pair, findAnswerByHash).get(earlierStepName);
      for (const call of calls) {
        const frozenAnswer = frozenAnswers.find(each => isTheAnswerOfTheCall(each, pair, earlierStepName, call));
        if (frozenAnswer === undefined) continue;

        saveFrozenAnswer(runFolder, call, frozenAnswer);
        savedAnswers.add(frozenAnswer);
      }
    }
  }
  stopOnAnAnswerOfNoCall(frozenAnswers, savedAnswers);
}

const listCallsOfTheStep = (pair, stepName, findAnswerByHash) => listStepsOfThePair(pair, findAnswerByHash).get(stepName).calls;

export const listPairsThatAskTheStep = (pairs, { stepName }, findAnswerByHash) => pairs.filter(pair => listCallsOfTheStep(pair, stepName, findAnswerByHash).length > 0);

export function createCallsOfTheStepAlone(pairs, { stepName }, findAnswerByHash) {
  const calls = pairs.flatMap(pair => listCallsOfTheStep(pair, stepName, findAnswerByHash));
  return [...new Map(calls.map(call => [call.callHash, call])).values()];
}

export const findStageOfTheStep = (check, { stepName }) => listStagesOfTheCheck(check).findIndex(stepNames => stepNames.includes(stepName)) + 1;
