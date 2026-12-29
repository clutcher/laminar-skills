import fs from "node:fs";
import path from "node:path";
import { readJsonFile, readJsonFileIfPresent, writeJsonFile } from "../files/jsonFile.mjs";
import { AskStop } from "./AskStop.mjs";
import { readThePartOfTheCall } from "./BatchParts.mjs";
import { checkTheAnswerOfTheCall } from "./QuestionCall.mjs";
import { createSendings } from "./Sendings.mjs";

export const ANSWER_FOLDER = "answers";

export const REFUSED_ANSWER_FOLDER = "answers/refused";

export const AnswerOrigin = Object.freeze({
  MODEL: "model",
  FROZEN: "frozen",
});

const ANSWER_FILE_ENDING = ".json";

const NO_ANSWER_PROBLEM = "no answer came back";

const MAXIMUM_FAILED_ASKS_TO_ASK_AGAIN = 1;

export const MAXIMUM_STAGES_THAT_ASK_A_CALL = 1 + MAXIMUM_FAILED_ASKS_TO_ASK_AGAIN;

const formatAnswerPath = (runFolder, callHash) => path.join(runFolder, ANSWER_FOLDER, `${callHash}.json`);

const formatRefusedPath = (runFolder, callHash) => path.join(runFolder, REFUSED_ANSWER_FOLDER, `${callHash}.json`);

const readFailedAsks = (runFolder, callHash) => readJsonFileIfPresent(formatRefusedPath(runFolder, callHash), { failedAsks: [] }).failedAsks;

function saveFailedAsk(runFolder, call, failedAsk) {
  const failedAsks = readFailedAsks(runFolder, call.callHash);
  if (failedAsks.some(saved => saved.askId === failedAsk.askId)) return;
  writeJsonFile(formatRefusedPath(runFolder, call.callHash), { call, failedAsks: [...failedAsks, failedAsk] });
}

export function findAnswer(runFolder, callHash) {
  const answerPath = formatAnswerPath(runFolder, callHash);
  if (!fs.existsSync(answerPath)) return undefined;
  return readJsonFile(answerPath).answer;
}

function listAnswerFilesOfTheFolder(folder) {
  if (!fs.existsSync(folder)) return [];
  return fs.readdirSync(folder).filter(fileName => fileName.endsWith(ANSWER_FILE_ENDING)).map(fileName => path.join(folder, fileName));
}

// Each saved answer of the run with the call that it answers.
export const listSavedAnswers = runFolder => listAnswerFilesOfTheFolder(path.join(runFolder, ANSWER_FOLDER)).map(answerFile => readJsonFile(answerFile));

const listAnswerOrigins = runFolder => listSavedAnswers(runFolder).map(({ origin }) => origin);

export function holdsAnswersOfAModel(runFolder) {
  if (listAnswerFilesOfTheFolder(path.join(runFolder, REFUSED_ANSWER_FOLDER)).length > 0) return true;
  return listAnswerOrigins(runFolder).some(origin => origin !== AnswerOrigin.FROZEN);
}

export const holdsFrozenAnswers = runFolder => listAnswerOrigins(runFolder).includes(AnswerOrigin.FROZEN);

export function writeFrozenAnswer(runFolder, call, answer) {
  fs.mkdirSync(path.join(runFolder, ANSWER_FOLDER), { recursive: true });
  writeJsonFile(formatAnswerPath(runFolder, call.callHash), { call, answer, origin: AnswerOrigin.FROZEN });
}

function stopOnAnAnswerOfNoCall(calls, answers) {
  const callHashes = new Set(calls.map(call => call.callHash));
  const unknownAnswer = answers.find(({ callHash }) => !callHashes.has(callHash));
  if (unknownAnswer === undefined) return;
  throw new AskStop(`the workflow return holds an answer of the call ${unknownAnswer.callHash}, which the open stage does not hold`);
}

const readTheAnswerOfTheCall = (call, returnedAnswer) => (call.batch === undefined ? checkTheAnswerOfTheCall(call, returnedAnswer) : readThePartOfTheCall(call, returnedAnswer));

const isNoAnswer = returnedAnswer => returnedAnswer === undefined || returnedAnswer === null;

// The workflow gives a call that died in each of its attempts as null, and a workflow that was cut leaves its calls out.
export function saveAnswers(runFolder, calls, returned, askId, askRound) {
  const sendings = createSendings(calls);
  stopOnAnAnswerOfNoCall(sendings, returned.answers);
  fs.mkdirSync(path.join(runFolder, REFUSED_ANSWER_FOLDER), { recursive: true });

  const answerByCallHashMap = new Map(returned.answers.map(({ callHash, answer }) => [callHash, answer]));
  const savedCallHashes = [];
  const refusedCallHashes = [];
  for (const { call, returnedAnswer } of sendings.flatMap(sending => sending.calls.map(call => ({ call, returnedAnswer: answerByCallHashMap.get(sending.callHash) })))) {
    if (isNoAnswer(returnedAnswer)) {
      if (findAnswer(runFolder, call.callHash) === undefined) saveFailedAsk(runFolder, call, { askId, askRound, problems: [NO_ANSWER_PROBLEM], ...(returnedAnswer === null ? { hasDied: true } : {}) });
      continue;
    }

    const { answer, problems } = readTheAnswerOfTheCall(call, returnedAnswer);
    if (problems.length === 0) {
      writeJsonFile(formatAnswerPath(runFolder, call.callHash), { call, answer, origin: AnswerOrigin.MODEL });
      savedCallHashes.push(call.callHash);
    } else {
      saveFailedAsk(runFolder, call, { askId, askRound, answer, problems });
      refusedCallHashes.push(call.callHash);
    }
  }
  return { savedCallHashes, refusedCallHashes };
}

export function listPendingCalls(runFolder, calls) {
  return calls.filter(call => findAnswer(runFolder, call.callHash) === undefined && readFailedAsks(runFolder, call.callHash).length <= MAXIMUM_FAILED_ASKS_TO_ASK_AGAIN);
}

const FIRST_ASK_ROUND = 1;

const readAskRound = ({ askRound = FIRST_ASK_ROUND }) => askRound;

const readRoundsOfTheRefusedFile = refusedFile => readJsonFile(refusedFile).failedAsks.map(readAskRound);

// Each plan starts a round of its own once a call failed, so a call that found no answer before, as after a usage limit, is asked anew.
export function findNextAskRound(runFolder) {
  const failedRounds = listAnswerFilesOfTheFolder(path.join(runFolder, REFUSED_ANSWER_FOLDER)).flatMap(readRoundsOfTheRefusedFile);
  return failedRounds.reduce((next, failedRound) => Math.max(next, failedRound + 1), FIRST_ASK_ROUND);
}

const wasAskedToItsEnd = failedAsks => failedAsks.some(({ hasDied }) => hasDied === true) || failedAsks.length > MAXIMUM_FAILED_ASKS_TO_ASK_AGAIN;

// The calls with no answer that this round may still ask. The workflow has asked a call that died 2 times already.
export function listCallsToAsk(runFolder, calls, askRound = FIRST_ASK_ROUND) {
  const readFailedAsksOfTheRound = ({ callHash }) => readFailedAsks(runFolder, callHash).filter(failedAsk => readAskRound(failedAsk) === askRound);
  return calls.filter(call => findAnswer(runFolder, call.callHash) === undefined && !wasAskedToItsEnd(readFailedAsksOfTheRound(call)));
}
