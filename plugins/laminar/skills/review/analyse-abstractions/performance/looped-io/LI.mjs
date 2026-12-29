import { createCheckOfTheJudge } from "../../../scripts/review/findings/checks/JudgeCheck.mjs";

const ONE_FOR_EACH_ITEM = "1 for each item";

const A_SYSTEM_FOR_EACH_ITEM = "a system of its own for each item";

const A_SYSTEM_OF_THE_SAME_MAKERS = "a system of the same makers";

const STORED_DATA = "stored data";

const THE_SAME_PROGRAM = "the same program";

const A_THING_WITH_NO_PROGRAM = "a thing with no program";

const SEVERAL = "several";

const ONLY_1 = "only 1";

const BRINGS_DATA = "brings data";

const KEEPS_DATA = "keeps data";

const AN_ACT_WITH_ITS_OWN_RESULT = "an act with its own result";

const NOT_SAID = "not said";

const TARGETS_WITH_NOTHING_TO_JOIN = Object.freeze([A_SYSTEM_FOR_EACH_ITEM, THE_SAME_PROGRAM, A_THING_WITH_NO_PROGRAM]);

const TARGETS_THAT_CAN_GET_A_NEW_REQUEST = Object.freeze([A_SYSTEM_OF_THE_SAME_MAKERS, STORED_DATA]);

const WORK_THAT_1_REQUEST_CAN_DO = Object.freeze([BRINGS_DATA, KEEPS_DATA]);

const WORD = /[\p{L}\p{N}]+/gu;

const LEAST_WORDS_OF_A_QUOTE = 3;

const createAnswerForEachCall = answerFields => ({
  calls: {
    type: "list",
    item: { number: { type: "number", of: "calls" }, ...answerFields },
    eachOnce: { field: "number", of: "calls" },
  },
});

export const LI = {
  failure: "Looped I/O",
  question: "Does it send 1 request for each item, where 1 request takes all?",
  questionSource: "the review's own",
  report: {
    position: 6,
    title: "1 request for each item",
    explanation: "The work sends as many requests as there are items, where 1 request brings the same.",
    keepsItsOwnEntry: true,
  },
  checks: {
    oneRequestForEachItem: {
      guide: "Where work runs over several items and each one needs another system or stored data, ask for all items with 1 request where the other side takes them all, or say in the text that it takes only 1 item at a time.",
      guideSource: "the review's own",
      needs: { name: 1, calls: 1 },
      steps: {
        howManyRequestsEachCallMakes: {
          ask: "LI1-how-many-requests-each-call-makes",
          sees: ["name", "calls"],
          answer: createAnswerForEachCall({ requests: { type: "oneOf", values: [ONE_FOR_EACH_ITEM, "1 for each group of items", "1 for all items", "only 1 item", NOT_SAID] } }),
        },
        whatEachCallReaches: {
          ask: "LI2-what-each-call-reaches",
          after: ["howManyRequestsEachCallMakes"],
          when: ({ howManyRequestsEachCallMakes }) => listCallsForEachItem(howManyRequestsEachCallMakes).length > 0,
          shownCalls: ({ howManyRequestsEachCallMakes }) => listCallsForEachItem(howManyRequestsEachCallMakes),
          sees: ["name", "calls", "textsOnTheSides"],
          answer: createAnswerForEachCall({ reaches: { type: "oneOf", values: [A_SYSTEM_FOR_EACH_ITEM, A_SYSTEM_OF_THE_SAME_MAKERS, "a system of others", STORED_DATA, THE_SAME_PROGRAM, A_THING_WITH_NO_PROGRAM, NOT_SAID] } }),
        },
        howManyItemsOneRequestTakes: {
          ask: "LI3-how-many-items-1-request-takes",
          after: ["whatEachCallReaches"],
          when: ({ whatEachCallReaches }) => listCallsThatMayJoin(whatEachCallReaches).length > 0,
          shownCalls: ({ whatEachCallReaches }) => listCallsThatMayJoin(whatEachCallReaches),
          sees: ["name", "calls"],
          answer: createAnswerForEachCall({ words: { type: "text", words: 15 }, takes: { type: "oneOf", values: [SEVERAL, ONLY_1, "1 is shown", NOT_SAID] } }),
        },
        whatEachRequestDoes: {
          ask: "LI4-what-each-request-does",
          after: ["whatEachCallReaches"],
          when: ({ whatEachCallReaches }) => listCallsThatMayJoin(whatEachCallReaches).length > 0,
          shownCalls: ({ whatEachCallReaches }) => listCallsThatMayJoin(whatEachCallReaches),
          sees: ["name", "calls"],
          answer: createAnswerForEachCall({ does: { type: "oneOf", values: [BRINGS_DATA, KEEPS_DATA, AN_ACT_WITH_ITS_OWN_RESULT, NOT_SAID] } }),
        },
      },
      decide: findOneRequestForEachItem,
    },
    ...createCheckOfTheJudge({
      marker: "LI",
      judgeType: "judge-performance-io-paths",
      checkId: "P1",
      guide: "For each loop that reaches an I/O call, ask whether 1 call could serve all its items.",
    }),
  },
  search: null,
  decideByModel: null,
};

const listCallsForEachItem = ({ calls }) => calls.filter(({ requests }) => requests === ONE_FOR_EACH_ITEM).map(({ number }) => number);

const listCallsThatMayJoin = ({ calls }) => calls.filter(({ reaches }) => !TARGETS_WITH_NOTHING_TO_JOIN.includes(reaches)).map(({ number }) => number);

function findOneRequestForEachItem({ whatEachCallReaches, howManyItemsOneRequestTakes, whatEachRequestDoes }, { name, calls }) {
  if (whatEachCallReaches === undefined || howManyItemsOneRequestTakes === undefined || whatEachRequestDoes === undefined) return undefined;

  const reachesByNumberMap = createMapByNumber(whatEachCallReaches, "reaches");
  const doesByNumberMap = createMapByNumber(whatEachRequestDoes, "does");
  const callsThatMayTakeSeveral = howManyItemsOneRequestTakes.calls
    .filter(answerOnTheCall => !statesTheCount(answerOnTheCall, ONLY_1, calls))
    .map(answerOnTheCall => ({
      number: answerOnTheCall.number,
      reaches: reachesByNumberMap.get(answerOnTheCall.number),
      does: doesByNumberMap.get(answerOnTheCall.number),
      showsNoRequest: answerOnTheCall.takes === NOT_SAID,
      saysThatItTakesSeveral: statesTheCount(answerOnTheCall, SEVERAL, calls),
    }));
  const wastefulNumbers = callsThatMayTakeSeveral.filter(couldBe1Request).map(({ number }) => number);
  const uncertainNumbers = callsThatMayTakeSeveral.map(({ number }) => number).filter(number => !wastefulNumbers.includes(number));
  const results = [
    ...(wastefulNumbers.length === 0 ? [] : [{ why: `${name} sends 1 request for each item to ${formatCalls(wastefulNumbers, calls)}.`, cites: { calls: wastefulNumbers } }]),
    ...(uncertainNumbers.length === 0 ? [] : [{ consider: `Does ${name} need 1 request for each item to ${formatCalls(uncertainNumbers, calls)}?`, cites: { calls: uncertainNumbers } }]),
  ];
  return results.length === 0 ? undefined : results;
}

const createMapByNumber = ({ calls }, fieldName) => new Map(calls.map(call => [call.number, call[fieldName]]));

function couldBe1Request({ reaches, does, showsNoRequest, saysThatItTakesSeveral }) {
  if (showsNoRequest) return false;
  if (does === AN_ACT_WITH_ITS_OWN_RESULT) return false;
  return saysThatItTakesSeveral || (TARGETS_THAT_CAN_GET_A_NEW_REQUEST.includes(reaches) && WORK_THAT_1_REQUEST_CAN_DO.includes(does));
}

function statesTheCount({ number, words, takes }, count, calls) {
  if (takes !== count) return false;

  const { to, words: wordsOfTheCall, text, inside, saidOfIt } = calls.find(call => call.number === number);
  const shownTexts = [text, inside, saidOfIt].filter(shownText => shownText !== undefined);
  return isAWholeText(words, [to, wordsOfTheCall, ...shownTexts]) || isAQuoteThatSaysSomething(words, shownTexts);
}

const listWords = text => text.toLowerCase().match(WORD) ?? [];

const joinWords = text => listWords(text).join(" ");

const isAWholeText = (words, texts) => listWords(words).length > 0 && texts.some(text => joinWords(text) === joinWords(words));

const isAQuoteThatSaysSomething = (words, texts) => listWords(words).length >= LEAST_WORDS_OF_A_QUOTE && texts.some(text => ` ${joinWords(text)} `.includes(` ${joinWords(words)} `));

const formatCalls = (numbers, calls) => calls.filter(({ number }) => numbers.includes(number)).map(({ to, words }) => `${to}: "${removeEndMarks(words)}"`).join(" and to ");

const removeEndMarks = text => text.trim().replace(/[.!?]+$/, "");
