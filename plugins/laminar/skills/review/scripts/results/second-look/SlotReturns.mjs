import { isPlainObject } from "../../collections/PlainObject.mjs";
import { ResultsStop } from "../ResultsStop.mjs";

export const AnswerOutcome = Object.freeze({
  PROVED: "proved",
  CLEARED: "cleared",
  OPEN: "open",
});

const isAText = value => typeof value === "string";

const isATextWhereGiven = value => value === undefined || isAText(value);

const isABooleanWhereGiven = value => value === undefined || typeof value === "boolean";

const isAListOfTextsWhereGiven = value => value === undefined || (Array.isArray(value) && value.every(isAText));

const isAListOfQuotedLinesWhereGiven = value =>
  value === undefined || (Array.isArray(value) && value.every(line => isPlainObject(line) && isAText(line.source) && Number.isInteger(line.line) && isAText(line.text)));

const createForm = (name, checkByKeyMap, hint = "") => Object.freeze({ name, checkByKeyMap, hint });

const ATTEMPT_FORM = createForm("an attempt", new Map([
  ["isRefuted", value => typeof value === "boolean"],
  ["line", isAText],
  ["rule", isATextWhereGiven],
  ["reason", isAText],
]));

const VERDICT_FORM = createForm("a verdict", new Map([
  ["resultId", isAText],
  ["ruling", isAText],
  ["fact", isATextWhereGiven],
  ["confidence", isATextWhereGiven],
  ["whatWouldConfirm", isATextWhereGiven],
  ["inChange", isABooleanWhereGiven],
  ["checkIds", isAListOfTextsWhereGiven],
  ["memberIds", isAListOfTextsWhereGiven],
  ["summary", isATextWhereGiven],
]));

const ANSWER_FORM = createForm("an answer on a finding", new Map([
  ["resultId", isAText],
  ["outcome", value => Object.values(AnswerOutcome).includes(value)],
  ["lines", isAListOfQuotedLinesWhereGiven],
  ["openQuestion", isATextWhereGiven],
]), `; "outcome" is 1 of ${Object.values(AnswerOutcome).join(", ")}, and each line of "lines" holds the keys source, line, text`);

function stopOnAReturnOutOfForm(returned, { name, checkByKeyMap, hint }, slotName) {
  if (!isPlainObject(returned)) throw new ResultsStop(`the slot ${slotName} returns ${JSON.stringify(returned)} where its takeAnswer returns ${name}, which is an object with the keys ${[...checkByKeyMap.keys()].join(", ")}`);

  const unknownKey = Object.keys(returned).find(key => !checkByKeyMap.has(key));
  if (unknownKey !== undefined) throw new ResultsStop(`the slot ${slotName} returns ${name} with the key "${unknownKey}"; its takeAnswer returns only ${[...checkByKeyMap.keys()].join(", ")}`);

  const wrongKey = [...checkByKeyMap].find(([key, isInForm]) => !isInForm(returned[key]))?.[0];
  if (wrongKey !== undefined) throw new ResultsStop(`the slot ${slotName} returns ${name} with ${wrongKey} ${JSON.stringify(returned[wrongKey])}, which is out of its form${hint}`);
}

function stopOnAListOutOfForm(returned, form, slotName) {
  if (!Array.isArray(returned)) throw new ResultsStop(`the slot ${slotName} returns no list; its takeAnswer returns a list that holds ${form.name} for each ruling it takes from the answer`);
  for (const each of returned) stopOnAReturnOutOfForm(each, form, slotName);
}

export const stopOnAnAttemptOutOfForm = (returned, slotName) => stopOnAReturnOutOfForm(returned, ATTEMPT_FORM, slotName);

export const stopOnVerdictsOutOfForm = (returned, slotName) => stopOnAListOutOfForm(returned, VERDICT_FORM, slotName);

export const stopOnAnswersOutOfForm = (returned, slotName) => stopOnAListOutOfForm(returned, ANSWER_FORM, slotName);
