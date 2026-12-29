import { createKeyOfTheQuestion } from "../../abstractions/TargetAbstractionIds.mjs";

const TEST_PLAN_JUDGE = "judge-correctness-test-plan";

const IO_PATHS_JUDGE = "judge-performance-io-paths";

const ENTRY_BOUNDARY_JUDGE = "judge-design-entry-boundary";

const BOUNDARY_PATH_JUDGE = "judge-correctness-validate-at-the-boundary";

const JUDGES_OF_A_DESIGN_RELATION = Object.freeze([
  "judge-design-over-extraction",
  "judge-design-scoped-parameters",
  "judge-design-leaked-details",
  "judge-design-missing-boundary",
  "judge-design-type-per-variant",
]);

const JUDGE_TYPES_AFTER_THOSE_OF_1_ABSTRACTION = Object.freeze([[TEST_PLAN_JUDGE], [IO_PATHS_JUDGE], JUDGES_OF_A_DESIGN_RELATION, [ENTRY_BOUNDARY_JUDGE], [BOUNDARY_PATH_JUDGE]]);

const isOfOneAbstraction = ({ judgeType }) => !JUDGE_TYPES_AFTER_THOSE_OF_1_ABSTRACTION.flat().includes(judgeType);

const createCallId = number => `U${number}`;

// The number stands in the head of each judge file, so the order of the calls is the order of today: the calls of 1 abstraction as judgedOrder lists it, then those of the other judges in the order in which they are given.
export function numberTheJudgeCalls(judgeCalls, judgedOrder) {
  const positionByIdMap = new Map(judgedOrder.map(({ id }, position) => [id, position]));
  const unlisted = judgeCalls.filter(isOfOneAbstraction).find(({ target }) => !positionByIdMap.has(target.ids[0]));
  if (unlisted !== undefined) throw new Error(`the call of ${unlisted.judgeType} is about ${unlisted.target.ids[0]}, which the judged order does not list`);

  const readPosition = ({ target }) => positionByIdMap.get(target.ids[0]);
  const callsOfOneAbstraction = judgeCalls.filter(isOfOneAbstraction).sort((left, right) => readPosition(left) - readPosition(right));
  const callsOfTheOtherJudges = JUDGE_TYPES_AFTER_THOSE_OF_1_ABSTRACTION.flatMap(judgeTypes => judgeCalls.filter(({ judgeType }) => judgeTypes.includes(judgeType)));
  return [...callsOfOneAbstraction, ...callsOfTheOtherJudges].map((judgeCall, index) => ({ id: createCallId(index + 1), ...judgeCall }));
}

const createCallKey = ({ judgeType, target, enrichment = "" }) => JSON.stringify([judgeType, enrichment, createKeyOfTheQuestion(target)]);

const callByKeyMapByFactsMap = new WeakMap();

function readCallByKeyMap({ runFacts }) {
  if (!callByKeyMapByFactsMap.has(runFacts)) callByKeyMapByFactsMap.set(runFacts, new Map(runFacts.judgeCalls.map(judgeCall => [createCallKey(judgeCall), judgeCall])));
  return callByKeyMapByFactsMap.get(runFacts);
}

// The judge, the enrichment that it reads and the target are together different for each call.
export const findJudgeCall = (given, { judgeType, target, enrichment }) => readCallByKeyMap(given).get(createCallKey({ judgeType, target, enrichment }));

// A review by failure plans no judge call, and a run without facts neither.
export const listJudgeCallsOfTheCheck = ({ runFacts }, judgeType, checkId) => (runFacts?.judgeCalls ?? []).filter(judgeCall => judgeCall.judgeType === judgeType && judgeCall.checkIds.includes(checkId));
