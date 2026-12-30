import { hasTheSameWords } from "../list-under-review/WordsOfAName.mjs";

export const QuestionId = Object.freeze({
  WHICH_ARE_TOGETHER: "UP1",
  WHETHER_EACH_IS_A_DIRECT_PART: "UP2",
  WHERE_EACH_BELONGS: "UP3",
  WHICH_SCHEMA_THE_LIST_MATCHES: "UP4",
  WHICH_NAMES_ONLY_LIST_STEPS: "UP5",
  WHETHER_SOME_TELL_OF_1_SMALLER_THING: "UP20",
});

const QUESTION_IDS_THAT_NEED_A_SECOND_FOR_1_ENTRY_ALONE = Object.freeze([QuestionId.WHERE_EACH_BELONGS, QuestionId.WHETHER_SOME_TELL_OF_1_SMALLER_THING]);

const QUESTION_IDS_THAT_DO_NOT_CONFIRM_EACH_OTHER = Object.freeze([QuestionId.WHICH_NAMES_ONLY_LIST_STEPS, QuestionId.WHETHER_SOME_TELL_OF_1_SMALLER_THING]);

const sharesAnEntry = (group, other) => group.members.some(number => other.members.includes(number));

// The 1 entry that a group of 2 or more leaves out, or undefined where it leaves out none or several.
function findTheEntryLeftOver({ members }, list) {
  const [leftOver, ...otherNumbers] = list.listNumbersOutside(members);
  return members.length > 1 && otherNumbers.length === 0 ? leftOver : undefined;
}

const isNamedAfterTheThing = (number, { thing }, list) => hasTheSameWords(list.getEntryName(number), thing);

// The group and the entry with the name of the group are the whole list, and no group of details holds an entry of it.
function isAKindBesideItsName(group, groupsOfDetails, list) {
  const leftOver = findTheEntryLeftOver(group, list);
  return leftOver !== undefined && isNamedAfterTheThing(leftOver, group, list) && !groupsOfDetails.some(details => sharesAnEntry(details, group));
}

function dropKindsBesideTheirName(groupsByQuestionIdMap, list) {
  const groupsOfDetails = groupsByQuestionIdMap.get(QuestionId.WHETHER_EACH_IS_A_DIRECT_PART);
  const groupsTogether = groupsByQuestionIdMap.get(QuestionId.WHICH_ARE_TOGETHER).filter(group => !isAKindBesideItsName(group, groupsOfDetails, list));
  return new Map([...groupsByQuestionIdMap, [QuestionId.WHICH_ARE_TOGETHER, groupsTogether]]);
}

function canConfirm(questionId, otherQuestionId) {
  return questionId !== otherQuestionId && ![questionId, otherQuestionId].every(id => QUESTION_IDS_THAT_DO_NOT_CONFIRM_EACH_OTHER.includes(id));
}

function isNamedByAnotherQuestion(group, ownQuestionId, groupsByQuestionIdMap) {
  return [...groupsByQuestionIdMap].some(([questionId, groups]) => canConfirm(questionId, ownQuestionId) && groups.some(other => sharesAnEntry(group, other)));
}

// In a document 1 row or 1 name, such as the total row of a table, can read as a list of steps, so that question alone does not decide it.
function needsASecondForItsEntryAlone(questionId, list) {
  if (questionId === QuestionId.WHICH_NAMES_ONLY_LIST_STEPS) return !list.isInCode();
  return QUESTION_IDS_THAT_NEED_A_SECOND_FOR_1_ENTRY_ALONE.includes(questionId);
}

function needsASecondQuestion(group, questionId, list) {
  if (questionId === QuestionId.WHICH_ARE_TOGETHER || list.isTheWholeList(group.members)) return true;
  return group.members.length === 1 && needsASecondForItsEntryAlone(questionId, list);
}

// A name that only lists steps is another fault than a detail beside its part, so no part of another question takes it in.
const markTheOtherFault = (group, questionId) => (questionId === QuestionId.WHICH_NAMES_ONLY_LIST_STEPS ? { ...group, isAnotherFault: true } : group);

// The entry that a group of the first question leaves out is reported beside the group, unless it has the name of the group.
function addTheEntryLeftOver(group, questionId, list) {
  const reportedGroup = markTheOtherFault(group, questionId);
  if (questionId !== QuestionId.WHICH_ARE_TOGETHER) return [reportedGroup];

  const leftOver = findTheEntryLeftOver(group, list);
  if (leftOver === undefined || isNamedAfterTheThing(leftOver, group, list)) return [reportedGroup];
  return [reportedGroup, { thing: "", members: [leftOver] }];
}

export function joinGroupsOfTheQuestions(groupsByQuestionIdMap, list) {
  const keptGroupsByQuestionIdMap = dropKindsBesideTheirName(groupsByQuestionIdMap, list);
  const isDecided = (group, questionId) => !needsASecondQuestion(group, questionId, list) || isNamedByAnotherQuestion(group, questionId, keptGroupsByQuestionIdMap);
  return [...keptGroupsByQuestionIdMap].flatMap(([questionId, groups]) => groups
    .filter(group => isDecided(group, questionId))
    .filter(({ thing }) => !list.isTheEnclosingAbstraction(thing))
    .flatMap(group => addTheEntryLeftOver(group, questionId, list)));
}
