import { IO_RULES } from "../../../enrichments/declarations/IoRules.mjs";
import { createFilterOfTheRun } from "../choice/FilterOfTheRun.mjs";
import { getJudgedTree } from "../JudgedTree.mjs";
import { listNames } from "../messages/ShownLines.mjs";
import { findRuleAnswer, RULE_ANSWERS } from "./IoRules.mjs";
import { listEndMethods } from "./LoopsOfTheEndMethods.mjs";

export const IO_PATHS_JUDGE = "judge-performance-io-paths";

const SCALE_WORD_OF_A_LOOP = "METHOD";

const endMethodsByFactsMap = new WeakMap();

function createEndMethods(given) {
  const filter = createFilterOfTheRun(given);
  if (!filter.keepsJudgeType(IO_PATHS_JUDGE) || !filter.keepsScale(SCALE_WORD_OF_A_LOOP)) return [];
  return listEndMethods(getJudgedTree(given).listInOrder().filter(({ path }) => filter.keepsPath(path)));
}

// The end methods that the I/O judge is asked about, 1 call for each, in the order of the calls.
export function listEndMethodsOfTheRun(given) {
  if (!endMethodsByFactsMap.has(given.runFacts)) endMethodsByFactsMap.set(given.runFacts, createEndMethods(given));
  return endMethodsByFactsMap.get(given.runFacts);
}

export function findEndMethodOfTheCall(judgeCall, given) {
  const position = given.runFacts.judgeCalls.filter(({ judgeType }) => judgeType === IO_PATHS_JUDGE).findIndex(({ id }) => id === judgeCall.id);
  return listEndMethodsOfTheRun(given)[position];
}

// The rules came from the cache of the user, or the screen of this run wrote them.
export const readRulesOfTheRun = given => given.runFacts.ioCachedRules ?? given.enrichments.findEnrichmentOfTheRun(IO_RULES)?.items.listByRole("rule").map(rule => ({ on: rule.name, answer: rule.value, callee: listNames(rule, "calledMethod") })) ?? [];

export function listIdsOfTheIoCalls(endMethod, given) {
  const rules = readRulesOfTheRun(given);
  return endMethod.listEndCalls().filter(endCall => findRuleAnswer(rules, endCall)?.answer === RULE_ANSWERS.IO).map(({ id }) => id);
}

// The end calls that may run I/O, because no rule says what they do.
export function listUnansweredEndCalls(endMethod, given) {
  const rules = readRulesOfTheRun(given);
  return endMethod.listEndCalls().filter(endCall => findRuleAnswer(rules, endCall) === null);
}

// Nobody is asked about these end methods: no end call of them is known to run I/O, and no rule answers at least 1 of them. The report lists them.
export const listUnknownEndMethods = given => listEndMethodsOfTheRun(given)
  .filter(endMethod => listIdsOfTheIoCalls(endMethod, given).length === 0)
  .map(endMethod => ({ endMethod, endCalls: listUnansweredEndCalls(endMethod, given) }))
  .filter(({ endCalls }) => endCalls.length > 0);
