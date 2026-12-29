import { CHECKS_BY_ID_MAP } from "../../../checks/CheckCatalog.mjs";
import { createDecisionsOfAJudge } from "../FindingsOfAJudge.mjs";
import { NotCheckedCause } from "../../../checks/check-result/NotCheckedReason.mjs";
import { createCheckIdOfTheJudge, getAgentOfTheReview } from "../../judges/AgentsOfTheReview.mjs";
import { findEndMethodOfTheCall, IO_PATHS_JUDGE, listIdsOfTheIoCalls } from "../../judges/io/EndMethodsOfTheRun.mjs";
import { createTargetLister, findJudgeCallAbout } from "../../judges/JudgeCallsOfACheck.mjs";
import { createScreenStep } from "../../judges/PresenceScreen.mjs";
import { formatChecksToAnswer, formatScreenAnswers, isAJudgeBehindTheScreen, isScreened, listOpenCheckIds } from "../../judges/ScreenGates.mjs";
import { writeTextOfTheJudge } from "../../judges/messages/TextOfTheJudge.mjs";
import { TEST_PLAN_JUDGE } from "../../judges/TestPlans.mjs";

const createMessage = (judgeCall, screenAnswer, given) => [
  given.filePath,
  formatChecksToAnswer(listOpenCheckIds(judgeCall, screenAnswer, given)),
  ...(screenAnswer === undefined ? [] : [formatScreenAnswers(screenAnswer, judgeCall, given)]),
].join("\n");

function createStepOfTheJudge(judgeType) {
  const { question, agent, model, effort, answerSchema } = getAgentOfTheReview(judgeType);
  return {
    ask: question,
    agent,
    model,
    effort,
    answerSchema,
    writeFile: (fields, answers, given) => writeTextOfTheJudge(given.target, findJudgeCallAbout(given.target, judgeType, given), given),
    writeMessage: (fields, answers, given) => createMessage(findJudgeCallAbout(given.target, judgeType, given), answers.screen, given),
  };
}

// The engine asks nothing behind a step that it did not ask, so a judge behind the screen has a second step for a call that the screen does not read.
function createStepsBehindTheScreen(judgeType) {
  const step = createStepOfTheJudge(judgeType);
  const findCall = given => findJudgeCallAbout(given.target, judgeType, given);
  return {
    screen: createScreenStep(judgeType),
    judge: { ...step, after: ["screen"], asksWithoutAnAnswerBefore: true, when: (answers, fields, findTheOtherSide, given) => listOpenCheckIds(findCall(given), answers.screen, given).length > 0 },
    judgeWithNoScreen: { ...step, when: (answers, fields, findTheOtherSide, given) => !isScreened(findCall(given), given) },
  };
}

// The I/O judge is asked about an end method where a rule says that a call of it runs I/O, and its message names those calls.
function createStepsOfTheIoPaths() {
  const step = createStepOfTheJudge(IO_PATHS_JUDGE);
  const listIoCalls = given => listIdsOfTheIoCalls(findEndMethodOfTheCall(findJudgeCallAbout(given.target, IO_PATHS_JUDGE, given), given), given);
  return {
    judge: {
      ...step,
      when: (answers, fields, findTheOtherSide, given) => listIoCalls(given).length > 0,
      writeMessage: (fields, answers, given) => `${step.writeMessage(fields, answers, given)}\nI/O ends: ${listIoCalls(given).join(", ")}`,
    },
  };
}

function createSteps(judgeType) {
  if (judgeType === IO_PATHS_JUDGE) return createStepsOfTheIoPaths();
  return isAJudgeBehindTheScreen(judgeType) ? createStepsBehindTheScreen(judgeType) : { judge: createStepOfTheJudge(judgeType) };
}

const stepsByJudgeTypeMap = new Map();

// The scripts of all failures that a judge answers hold the same steps, so the engine asks it once.
export function getStepsOfTheJudge(judgeType) {
  if (!stepsByJudgeTypeMap.has(judgeType)) stepsByJudgeTypeMap.set(judgeType, createSteps(judgeType));
  return stepsByJudgeTypeMap.get(judgeType);
}

const PATH_OF_AN_UNWRITTEN_FILE = "a file beside this one";

// A finding may name a line by its number in the file of the judge, so the text is made again where it is read. It names no second file, because nothing is written here.
const createReaderOfTheJudgeFile = (judgeCall, given) => () => writeTextOfTheJudge(given.target, judgeCall, { ...given, writeFileBeside: () => PATH_OF_AN_UNWRITTEN_FILE });

const LEFT_OUT = Object.freeze({ cause: NotCheckedCause.LEFT_OUT_BY_WHAT_WAS_PREPARED });

const createDecide = (judgeType, checkId) => (answers, fields, findTheOtherSide, given) => {
  const answer = answers.judge ?? answers.judgeWithNoScreen;
  if (answer === undefined) return judgeType === IO_PATHS_JUDGE ? LEFT_OUT : undefined;

  const judgeCall = findJudgeCallAbout(given.target, judgeType, given);
  return createDecisionsOfAJudge(answer, { judgeCall, checkId, given, readTheJudgeFile: createReaderOfTheJudgeFile(judgeCall, given), openCheckIds: listOpenCheckIds(judgeCall, answers.screen, given) });
};

// The refuter reads neither what the I/O judge finds nor the tests that a test plan asks for. It reads the paths that a test covers, which stand in Integration Test Needed.
const takesNoSecondLook = (judgeType, checkId) => judgeType === IO_PATHS_JUDGE || (judgeType === TEST_PLAN_JUDGE && checkId !== CHECKS_BY_ID_MAP.CD4.id);

// The check of 1 present judge on 1 failure, under its name in the ids of the checks.
export function createCheckOfTheJudge({ marker, judgeType, checkId, guide }) {
  const [, checkName] = createCheckIdOfTheJudge(marker, judgeType).split("/");
  return {
    [checkName]: {
      guide,
      guideSource: "the review's own",
      asksAboutContextAndRemovals: true,
      takesNoSecondLook: takesNoSecondLook(judgeType, checkId),
      listTargets: createTargetLister(judgeType, checkId),
      steps: getStepsOfTheJudge(judgeType),
      decide: createDecide(judgeType, checkId),
    },
  };
}
