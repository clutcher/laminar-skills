import { createCheckOfTheJudge } from "../../../scripts/review/findings/checks/JudgeCheck.mjs";
import { createCheckOfTheScript } from "../../../scripts/review/findings/checks/ScriptCheck.mjs";
import { readGroupsOfASmallerThing, readGroupsOfTheDetails, readGroupsOfTheNamesThatListSteps, readGroupsOfThePlaces, readGroupsOfTheSchema, readGroupsOfWhichAreTogether } from "./groups-of-the-answers/GroupsOfTheAnswers.mjs";
import { joinGroupsIntoParts } from "./groups-of-the-answers/JoinedParts.mjs";
import { joinGroupsOfTheQuestions, QuestionId } from "./groups-of-the-answers/JoinedQuestions.mjs";
import { ListUnderReview } from "./list-under-review/ListUnderReview.mjs";

const LEAST_ENTRIES = 2;

const PUBLIC_MEMBER_LISTS = Object.freeze(["publicMethods", "publicFields"]);

const LIST_OF_EVERY_OTHER_ABSTRACTION = "innerAbstractions";

const NAME_IN_A_FEW_WORDS = Object.freeze({ type: "text", words: 4 });

const createAnswerOfEachEntry = (listName, answerOfTheEntry) => ({
  type: "list",
  eachOnce: { field: "number", of: listName },
  item: { number: { type: "number", of: listName }, ...answerOfTheEntry },
});

const QUESTIONS_IN_THE_ORDER_THAT_NAMES_A_PART = Object.freeze([
  {
    id: QuestionId.WHICH_ARE_TOGETHER,
    name: "whichAreTogether",
    ask: "UP1-which-are-together",
    createAnswer: listName => ({
      anyGroup: { type: "oneOf", values: ["none", "some", "not sure"] },
      groups: { type: "list", item: { members: { type: "numbers", of: listName }, thing: NAME_IN_A_FEW_WORDS } },
    }),
    readGroups: readGroupsOfWhichAreTogether,
  },
  {
    id: QuestionId.WHETHER_EACH_IS_A_DIRECT_PART,
    name: "whetherEachIsADirectPart",
    ask: "UP2-whether-each-is-a-direct-part",
    createAnswer: listName => ({ entries: createAnswerOfEachEntry(listName, { answer: { type: "oneOf", values: ["direct part", "detail", "not sure"] }, of: NAME_IN_A_FEW_WORDS }) }),
    readGroups: readGroupsOfTheDetails,
  },
  {
    id: QuestionId.WHERE_EACH_BELONGS,
    name: "whereEachBelongs",
    ask: "UP3-where-each-belongs",
    createAnswer: listName => ({ entries: createAnswerOfEachEntry(listName, { place: { type: "text", words: 12 } }) }),
    readGroups: readGroupsOfThePlaces,
  },
  {
    id: QuestionId.WHICH_SCHEMA_THE_LIST_MATCHES,
    name: "whichSchemaTheListMatches",
    ask: "UP4-which-schema-the-list-matches",
    createAnswer: listName => ({ schema: NAME_IN_A_FEW_WORDS, places: createAnswerOfEachEntry(listName, { place: NAME_IN_A_FEW_WORDS }) }),
    readGroups: readGroupsOfTheSchema,
  },
  {
    id: QuestionId.WHICH_NAMES_ONLY_LIST_STEPS,
    name: "whichNamesOnlyListSteps",
    ask: "UP5-which-names-only-list-steps",
    createAnswer: listName => ({ numbers: { type: "numbers", of: listName } }),
    readGroups: readGroupsOfTheNamesThatListSteps,
  },
  {
    id: QuestionId.WHETHER_SOME_TELL_OF_1_SMALLER_THING,
    name: "whetherSomeTellOf1SmallerThing",
    ask: "UP20-whether-some-tell-of-1-smaller-thing",
    createAnswer: listName => ({
      first: { type: "oneOf", values: ["all about Name itself", "some about a smaller thing", "not sure"] },
      groups: { type: "list", item: { thing: NAME_IN_A_FEW_WORDS, members: { type: "numbers", of: listName } } },
    }),
    readGroups: readGroupsOfASmallerThing,
  },
]);

export const UP = {
  failure: "Unnamed Part Failure",
  question: "Does each operation belong to what the name describes?",
  report: {
    position: 3,
    title: "Details that stand outside their part",
    explanation: "Each detail stands beside the part that it belongs to, or that part has no name, so a reader must work out alone what belongs together.",
  },
  checks: {
    detailsAmongParts: {
      guide: "Any operation that is not a part of what the name describes is a detail to extract.",
      guideSource: "book",
      needs: { name: 1, innerAbstractions: LEAST_ENTRIES },
      wholeOnly: true,
      leavesOutAPassingMention: true,
      leavesOutAListOfATemplate: true,
      steps: Object.fromEntries([LIST_OF_EVERY_OTHER_ABSTRACTION, ...PUBLIC_MEMBER_LISTS].flatMap(createStepsOfTheList)),
      decide: findDetailsAmongParts,
    },
    ...createCheckOfTheJudge({
      marker: "UP",
      judgeType: "judge-simplicity-method",
      checkId: "S5",
      guide: "Ask of each operation of a method whether it belongs to what the name describes.",
    }),
    ...createCheckOfTheJudge({
      marker: "UP",
      judgeType: "judge-simplicity-class",
      checkId: "S5",
      guide: "Ask of each member of a class whether it belongs to what the name describes.",
    }),
    ...createCheckOfTheJudge({
      marker: "UP",
      judgeType: "judge-simplicity-class-inner-abstractions",
      checkId: "S5",
      guide: "Ask of each member of a class, 1 at a time, what it is for.",
    }),
    ...createCheckOfTheJudge({
      marker: "UP",
      judgeType: "judge-simplicity-module",
      checkId: "S5",
      guide: "Ask of each file and each subfolder whether it belongs to what the whole path describes.",
    }),
    ...createCheckOfTheJudge({
      marker: "UP",
      judgeType: "judge-simplicity-module-inner-abstractions",
      checkId: "S5",
      guide: "Ask of the files and the subfolders of a folder by which choice they are divided, and whether each fits that choice.",
    }),
    ...createCheckOfTheJudge({
      marker: "UP",
      judgeType: "judge-correctness-simplicity-test-method",
      checkId: "S5",
      guide: "Ask of each line of a test whether it belongs to what the name of the test describes.",
    }),
    ...createCheckOfTheJudge({
      marker: "UP",
      judgeType: "judge-simplicity-comment",
      checkId: "S5",
      guide: "For each comment, ask whether the lines below it need a name of their own.",
    }),
    ...createCheckOfTheScript({ name: "phaseCommentInProductionCode", checkId: "S5", guide: "Let the operations of each group show the phases of production code, and write no comment for them." }),
  },
  search: null,
  decideByModel: null,
};

function createStepName(listName, { name }) {
  return `${listName}${name[0].toUpperCase()}${name.slice(1)}`;
}

function listAskedListNames(fields) {
  const memberListNames = PUBLIC_MEMBER_LISTS.filter(listName => fields[listName].length > 0);
  const listNames = memberListNames.length === 0 ? [LIST_OF_EVERY_OTHER_ABSTRACTION] : memberListNames;
  return listNames.filter(listName => fields[listName].length >= LEAST_ENTRIES);
}

const createListUnderReview = (listName, fields) => new ListUnderReview({ name: fields.name, enclosingName: fields.enclosing?.name, isNamedInCode: fields.isNamedInCode }, fields[listName]);

function createStepsOfTheList(listName) {
  const isAsked = (answers, fields) => listAskedListNames(fields).includes(listName);
  return QUESTIONS_IN_THE_ORDER_THAT_NAMES_A_PART.map(question => [createStepName(listName, question), {
    ask: question.ask,
    sees: ["name", "enclosing.name", listName],
    writeMessage: fields => createListUnderReview(listName, fields).writeMessage(),
    answer: question.createAnswer(listName),
    when: isAsked,
  }]);
}

function readGroupsOfTheQuestion(question, answers, listName, list) {
  const answer = answers[createStepName(listName, question)];
  return answer === undefined ? [] : question.readGroups(answer, list);
}

function findDetailsAmongParts(answers, fields) {
  const lines = listAskedListNames(fields).flatMap(listName => createLinesOfTheList(listName, answers, fields));
  if (lines.length === 0) return undefined;
  return { why: lines.map(({ name, text }) => `${name} ${text}.`).join(" "), cites: joinCites(lines), lines };
}

function createLinesOfTheList(listName, answers, fields) {
  const list = createListUnderReview(listName, fields);
  const groupsByQuestionIdMap = new Map(QUESTIONS_IN_THE_ORDER_THAT_NAMES_A_PART.map(question => [question.id, readGroupsOfTheQuestion(question, answers, listName, list)]));
  const groups = joinGroupsOfTheQuestions(groupsByQuestionIdMap, list);
  return joinGroupsIntoParts(groups, list).map(part => ({ ...createSentenceOfThePart(part, list), cites: { [listName]: part.members } }));
}

function createSentenceOfThePart({ thing, members }, list) {
  const details = members.map(number => quoteASentence(list.getEntryName(number))).join(", ");
  const [detailsOfThePart, verb] = members.length === 1 ? ["Its detail", "stands"] : ["Its details", "stand"];
  const entryName = list.findEntryNameOfTheThing(thing);
  if (entryName === undefined) return { name: thing || "A part", text: `has no name here. ${detailsOfThePart}: ${details}` };
  return { name: quoteASentence(entryName), text: `is in the list. ${detailsOfThePart} ${verb} beside it: ${details}` };
}

function quoteASentence(name) {
  return /[.!?]\]?$/.test(name) ? `"${name}"` : name;
}

function joinCites(lines) {
  const cites = {};
  for (const [listName, numbers] of lines.flatMap(line => Object.entries(line.cites))) {
    cites[listName] = [...new Set([...(cites[listName] ?? []), ...numbers])].sort((left, right) => left - right);
  }
  return cites;
}
