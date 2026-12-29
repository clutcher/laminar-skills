import { isPlainObject } from "../collections/PlainObject.mjs";
import { checkTheAnswerOfTheCall } from "./QuestionCall.mjs";

const NO_PART_PROBLEM = "the answer holds no part for this target";

const MANY_PARTS_PROBLEM = "the answer holds more than 1 part for this target";

const isAPart = part => part !== undefined && part !== null;

// The part is found by itself in the lists of the answer, so the form is checked on an answer as if it named this target only.
function changeTheListsThatHold(part, value, changeTheList) {
  if (Array.isArray(value)) return value.includes(part) ? changeTheList(value) : value.map(item => changeTheListsThatHold(part, item, changeTheList));
  if (!isPlainObject(value)) return value;
  return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, changeTheListsThatHold(part, inner, changeTheList)]));
}

function namesTheTargetTwice(call, returnedAnswer, part) {
  if (!isPlainObject(part)) return false;

  let isThePartInAList = false;
  const answerWithoutThePart = changeTheListsThatHold(part, returnedAnswer, list => {
    isThePartInAList = true;
    return list.filter(item => item !== part);
  });
  return isThePartInAList && isAPart(call.batch.readAnswer(answerWithoutThePart, call.target));
}

// A reader may throw on an answer of a wrong form, which is the fault of the answer; on an answer of the right form it is the fault of the check.
function findThePart(call, returnedAnswer) {
  try {
    return { part: call.batch.readAnswer(returnedAnswer, call.target), problemsOfTheForm: [] };
  } catch (error) {
    const { problems } = checkTheAnswerOfTheCall(call, returnedAnswer);
    if (problems.length === 0) throw error;
    return { problemsOfTheForm: problems };
  }
}

export function readThePartOfTheCall(call, returnedAnswer) {
  const { part, problemsOfTheForm } = findThePart(call, returnedAnswer);
  if (!isAPart(part)) return { answer: returnedAnswer, problems: problemsOfTheForm.length > 0 ? problemsOfTheForm : [NO_PART_PROBLEM] };
  if (namesTheTargetTwice(call, returnedAnswer, part)) return { answer: returnedAnswer, problems: [MANY_PARTS_PROBLEM] };

  const answerOfTheTarget = changeTheListsThatHold(part, returnedAnswer, () => [part]);
  const { answer, problems } = checkTheAnswerOfTheCall(call, answerOfTheTarget);
  if (problems.length > 0) return { answer, problems };
  const checkedPart = call.batch.readAnswer(answer, call.target);
  return isAPart(checkedPart) ? { answer: checkedPart, problems } : { answer, problems: [NO_PART_PROBLEM] };
}
