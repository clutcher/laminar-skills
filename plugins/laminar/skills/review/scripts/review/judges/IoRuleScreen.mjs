import path from "node:path";
import { ABSTRACTIONS_FILE } from "../../abstractions/Abstraction.mjs";
import { AbstractionsFile } from "../../abstractions/file/AbstractionsFile.mjs";
import { listSavedAnswers } from "../../ask/AnswerFolder.mjs";
import { IO_RULES } from "../../enrichments/declarations/IoRules.mjs";
import { readEnrichmentsOfTheRunFolder } from "../../enrichments/declarations/SourceEnrichments.mjs";
import { readJsonFile } from "../../files/jsonFile.mjs";
import { getAgentOfTheReview } from "./AgentsOfTheReview.mjs";
import { listEndMethodsOfTheRun } from "./io/EndMethodsOfTheRun.mjs";
import { IoRuleCache } from "./io/IoRuleCache.mjs";
import { parseRules } from "./io/IoRules.mjs";
import { IoSummary } from "./io/IoSummary.mjs";

const { question, agent, model, effort, answerSchema } = getAgentOfTheReview("screen-io");

const summaryByFactsMap = new WeakMap();

function getSummary(given) {
  if (!summaryByFactsMap.has(given.runFacts)) summaryByFactsMap.set(given.runFacts, new IoSummary(listEndMethodsOfTheRun(given)));
  return summaryByFactsMap.get(given.runFacts);
}

export const asksForTheIoRules = given => given.runFacts.ioCachedRules === undefined && getSummary(given).groupCount > 0;

export const writeTextOfTheIoSummary = given => getSummary(given).writeText(given.runFacts);

const readRulesOfTheAnswers = answers => parseRules(answers.flatMap(answer => answer?.rules ?? [])).rules;

const listIdsOfTheUncoveredGroups = (answers, given) => getSummary(given).listIdsOfTheUncoveredGroups(readRulesOfTheAnswers(answers));

const writeTaskOfTheScreen = given => `${given.filePath}\nI/O summary: ${getSummary(given).groupCount} groups`;

const GROUPS_TO_ANSWER = "\nGroups to answer: ";

const STEP_OF_THE_SCREEN = Object.freeze({ ask: question, agent, model, effort, answerSchema, writeFile: (fields, answers, given) => writeTextOfTheIoSummary(given) });

const createEnrichmentOfTheRules = rules => IO_RULES.createEnrichment(rules.map(({ on, callee, answer }) => ({ role: "rule", name: on, value: answer, items: callee.map(name => ({ role: "calledMethod", name })) })));

// The slot `prepare` of the run: which calls to the outside run I/O. 1 call is asked about all of them, and 1 more about the groups that its rules leave open. With rules from the cache nobody is asked.
export const SCREEN_OF_THE_IO_RULES = {
  steps: {
    endCalls: {
      ...STEP_OF_THE_SCREEN,
      when: (answers, fields, findTheOtherSide, given) => asksForTheIoRules(given),
      writeMessage: (fields, answers, given) => writeTaskOfTheScreen(given),
    },
    uncoveredGroups: {
      ...STEP_OF_THE_SCREEN,
      after: ["endCalls"],
      when: (answers, fields, findTheOtherSide, given) => listIdsOfTheUncoveredGroups([answers.endCalls], given).length > 0,
      writeMessage: (fields, answers, given) => `${writeTaskOfTheScreen(given)}${GROUPS_TO_ANSWER}${listIdsOfTheUncoveredGroups([answers.endCalls], given).join(", ")}`,
    },
  },
  enrichmentNames: [IO_RULES.name],
  createEnrichments: ({ endCalls, uncoveredGroups }) => (endCalls === undefined ? [] : [createEnrichmentOfTheRules(readRulesOfTheAnswers([endCalls, uncoveredGroups]))]),
};

const readGiven = (runFolder, runFacts) => ({
  abstractionsFile: new AbstractionsFile(readJsonFile(path.join(runFolder, ABSTRACTIONS_FILE))),
  enrichments: readEnrichmentsOfTheRunFolder(runFolder),
  runFacts,
});

const isAboutTheOpenGroups = ({ call }) => call.message.includes(GROUPS_TO_ANSWER);

function findAnswersOfTheScreen(runFolder) {
  const saved = listSavedAnswers(runFolder).filter(({ call }) => call.agentType?.endsWith(agent));
  return { firstAnswer: saved.find(each => !isAboutTheOpenGroups(each))?.answer, secondAnswer: saved.find(isAboutTheOpenGroups)?.answer };
}

// Writes the I/O rules that the screen of this run gave into the cache of the user, under the key of the run. next calls it after each return, so it writes nothing where the rules came from the cache or leave a group open.
export function cacheTheIoRules(runFolder, { runFacts }, ruleCache = new IoRuleCache()) {
  if (runFacts.ioCachedRules !== undefined) return;
  const { firstAnswer, secondAnswer } = findAnswersOfTheScreen(runFolder);
  if (firstAnswer === undefined) return;
  const answers = [firstAnswer, secondAnswer];
  if (listIdsOfTheUncoveredGroups(answers, readGiven(runFolder, runFacts)).length > 0) return;
  ruleCache.write(runFacts.ioRuleKey, readRulesOfTheAnswers(answers));
}
