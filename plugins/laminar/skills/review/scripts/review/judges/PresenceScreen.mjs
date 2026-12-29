import { TargetAbstractionIds } from "../../abstractions/TargetAbstractionIds.mjs";
import { createCheckIdOfTheJudge, getAgentOfTheReview, JUDGES } from "./AgentsOfTheReview.mjs";
import { findJudgeCallAbout } from "./JudgeCallsOfACheck.mjs";
import { createIdOfTheScreened, writeScreenBatch } from "./messages/ScreenBatchText.mjs";
import { isScreened } from "./ScreenGates.mjs";

const ABSTRACTIONS_OF_A_SCREEN_BATCH = 12;

const { question, agent, model, effort, answerSchema } = getAgentOfTheReview("screen-presence");

const judgeTypeByCheckIdMap = new Map(JUDGES.flatMap(({ role, markers }) => markers.map(marker => [createCheckIdOfTheJudge(marker, role), role])));

const screenedCallByKeyMapByFactsMap = new WeakMap();

const positionByKeyMapByFactsMap = new WeakMap();

const createScreenedKey = ({ enrichment = "", target }) => JSON.stringify([enrichment, target.ids]);

// 2 judges behind the screen that are asked about 1 abstraction need 1 answer of it, so the first call stands for both.
function createScreenedCallByKeyMap(given) {
  const callByKeyMap = new Map();
  for (const judgeCall of given.runFacts.judgeCalls.filter(each => isScreened(each, given))) {
    const key = createScreenedKey(judgeCall);
    if (!callByKeyMap.has(key)) callByKeyMap.set(key, judgeCall);
  }
  return callByKeyMap;
}

function getScreenedCallByKeyMap(given) {
  if (!screenedCallByKeyMapByFactsMap.has(given.runFacts)) screenedCallByKeyMapByFactsMap.set(given.runFacts, createScreenedCallByKeyMap(given));
  return screenedCallByKeyMapByFactsMap.get(given.runFacts);
}

function getPositionByKeyMap(given) {
  if (!positionByKeyMapByFactsMap.has(given.runFacts)) positionByKeyMapByFactsMap.set(given.runFacts, new Map([...getScreenedCallByKeyMap(given).keys()].map((key, position) => [key, position])));
  return positionByKeyMapByFactsMap.get(given.runFacts);
}

const findCallOfTheTarget = ({ target, checkId }, given) => findJudgeCallAbout(target, judgeTypeByCheckIdMap.get(checkId), given);

function readBatchNumber(judgeCall, given) {
  const position = getPositionByKeyMap(given).get(createScreenedKey(judgeCall));
  return Math.floor(position / ABSTRACTIONS_OF_A_SCREEN_BATCH) + 1;
}

const readBatchId = given => `B${readBatchNumber(findCallOfTheTarget(given.parts[0], given), given)}`;

const writeFileOfTheScreen = (fields, answers, given) => writeScreenBatch(readBatchId(given), given.parts.map(asked => findCallOfTheTarget(asked, given)), given);

const writeMessageOfTheScreen = (fields, answers, given) => `${given.filePath}\nScreen batch: ${readBatchId(given)}\nAbstractions: ${given.parts.length}`;

// The file of each call of the screen, in the order in which they go out.
export function listTextsOfTheScreenBatches(given) {
  const screened = [...getScreenedCallByKeyMap(given).values()];
  const batchCount = Math.ceil(screened.length / ABSTRACTIONS_OF_A_SCREEN_BATCH);
  return Array.from({ length: batchCount }, (_, index) => writeScreenBatch(`B${index + 1}`, screened.slice(index * ABSTRACTIONS_OF_A_SCREEN_BATCH, (index + 1) * ABSTRACTIONS_OF_A_SCREEN_BATCH), given));
}

// The screen says what stands in an abstraction, and the judges behind it are asked only the checks that this leaves open. The judges share the 2 writers, so their abstractions go out together.
export const createScreenStep = judgeType => ({
  ask: question,
  agent,
  model,
  effort,
  answerSchema,
  isAScreen: true,
  when: (answers, fields, findTheOtherSide, given) => isScreened(findJudgeCallAbout(given.target, judgeType, given), given),
  writeFile: writeFileOfTheScreen,
  writeMessage: writeMessageOfTheScreen,
  batch: {
    size: ABSTRACTIONS_OF_A_SCREEN_BATCH,
    readAnswer: (answer, target, given) => {
      const screenedId = createIdOfTheScreened(findJudgeCallAbout(new TargetAbstractionIds(target.ids), judgeType, given), given);
      return answer.answers.find(({ abstractionId }) => abstractionId === screenedId);
    },
  },
});
