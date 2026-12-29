import { addShippedQuestionAgents } from "../../../ask/QuestionAgents.mjs";

export const TEXT_QUESTION_MODEL = "haiku";

const TEXT_QUESTION_EFFORT = "low";

const MAXIMUM_WORDS_OF_A_NAME = 6;

export const TextStage = Object.freeze({
  FIRST: 1,
  SECOND: 2,
  THIRD: 3,
});

export const formatTextStageName = stage => `text-${stage}`;

export const RuleAnswer = Object.freeze({
  STATES: "states",
  TRIES_OUT: "tries out",
  NONE: "none",
});

export const TextAsk = Object.freeze({
  COLUMNS: "EA1-what-each-column-holds",
  ITEMS: "EA2-what-each-list-item-is",
  NAMES: "EA3-which-things-are-named",
  RULES: "EA4-which-rules-are-stated",
  RULE_ALONE: "EA8-whether-it-states-a-rule",
  RELATIONS: "EA5-how-things-relate",
  STATEMENTS: "EA6-what-is-said-of-each-thing",
  DESCRIBED: "EA7-which-things-are-described",
});

const numberOf = of => Object.freeze({ type: "number", of });

const oneOf = (...values) => Object.freeze({ type: "oneOf", values: Object.freeze(values) });

const ANSWERS_ON_A_RULE = oneOf(...Object.values(RuleAnswer));

const listOfItems = item => Object.freeze({ type: "list", item: Object.freeze(item) });

const listOfEachNumber = (of, item) => Object.freeze({ ...listOfItems({ number: numberOf(of), ...item }), eachOnce: Object.freeze({ field: "number", of }) });

const createQuestion = (stage, ask, sees, answer) =>
  Object.freeze({ stage, ask, sees: Object.freeze(sees), answer: Object.freeze(answer), model: TEXT_QUESTION_MODEL, effort: TEXT_QUESTION_EFFORT });

export const TEXT_QUESTIONS = Object.freeze({
  [TextAsk.COLUMNS]: createQuestion(TextStage.FIRST, TextAsk.COLUMNS, ["headingPath", "columns", "rows"], {
    columns: listOfEachNumber("columns", { holds: oneOf("name", "owner", "owned", "parts", "limit", "text", "label") }),
  }),
  [TextAsk.ITEMS]: createQuestion(TextStage.FIRST, TextAsk.ITEMS, ["headingPath", "items"], {
    items: listOfEachNumber("items", { starts: oneOf("name", "statement", "label") }),
  }),
  [TextAsk.NAMES]: createQuestion(TextStage.FIRST, TextAsk.NAMES, ["headingPath", "sentences"], {
    names: listOfItems({ sentence: numberOf("sentences"), name: Object.freeze({ type: "text", words: MAXIMUM_WORDS_OF_A_NAME }) }),
  }),
  [TextAsk.RULES]: createQuestion(TextStage.SECOND, TextAsk.RULES, ["headingPath", "sentences"], {
    sentences: listOfEachNumber("sentences", { rule: ANSWERS_ON_A_RULE }),
  }),
  [TextAsk.RULE_ALONE]: createQuestion(TextStage.THIRD, TextAsk.RULE_ALONE, ["headingPath", "sentences"], { rule: ANSWERS_ON_A_RULE }),
  [TextAsk.RELATIONS]: createQuestion(TextStage.SECOND, TextAsk.RELATIONS, ["sentences", "names"], {
    relations: listOfItems({
      sentence: numberOf("sentences"),
      from: numberOf("names"),
      relation: oneOf("calls", "reads", "writes", "depends", "owns", "holds"),
      to: numberOf("names"),
    }),
  }),
  [TextAsk.STATEMENTS]: createQuestion(TextStage.SECOND, TextAsk.STATEMENTS, ["sentences", "names"], {
    statements: listOfItems({
      sentence: numberOf("sentences"),
      name: numberOf("names"),
      says: oneOf("is for", "does", "limit", "is new", "changes", "is removed", "stays"),
    }),
  }),
  [TextAsk.DESCRIBED]: createQuestion(TextStage.SECOND, TextAsk.DESCRIBED, ["headingPath", "sentences", "names"], {
    things: listOfEachNumber("names", { part: oneOf("described", "around") }),
  }),
});

export function readTextQuestionsWithTheirAgents() {
  return addShippedQuestionAgents(TEXT_QUESTIONS);
}
