import { stopOnAnAnswerFormOutOfForm } from "./AnswerForm.mjs";
import { stopOnAnUncheckedSchema } from "./AnswerSchema.mjs";

export const SlotName = Object.freeze({
  PREPARE: "prepare",
  SEARCH: "search",
  DECIDE_BY_MODEL: "decideByModel",
  ANSWER_QUESTIONS: "answerQuestions",
  REFUTE: "refute",
  VERIFY: "verify",
  OWN_SECTION: "ownSection",
});

export const SLOT_NAMES_OF_A_FAILURE = Object.freeze([SlotName.SEARCH, SlotName.DECIDE_BY_MODEL]);

export const SLOT_NAMES_OF_THE_RUN = Object.freeze([SlotName.PREPARE, SlotName.ANSWER_QUESTIONS, SlotName.REFUTE, SlotName.VERIFY, SlotName.OWN_SECTION]);

// The answer finder is asked 2 times, on the questions before the refuter and on what the verifier lowered after it, so it has 2 stages.
export const SlotStage = Object.freeze({
  ANSWER_QUESTIONS: SlotName.ANSWER_QUESTIONS,
  ANSWER_LOWERED_FINDINGS: `${SlotName.ANSWER_QUESTIONS}-2`,
});

export const readSlotNameOfTheStage = stage => (stage === SlotStage.ANSWER_LOWERED_FINDINGS ? SlotName.ANSWER_QUESTIONS : stage);

export const SECOND_LOOK_SLOT_NAMES = Object.freeze([SlotName.ANSWER_QUESTIONS, SlotName.REFUTE, SlotName.VERIFY]);

export const EMPTY_SLOTS_OF_THE_RUN = Object.freeze(Object.fromEntries(SLOT_NAMES_OF_THE_RUN.map(slotName => [slotName, null])));

const REQUIRED_SLOT_KEYS = Object.freeze(["ask", "model", "effort", "writeMessage", "takeAnswer"]);

const OPTIONAL_SLOT_KEYS = Object.freeze(["answer", "answerSchema", "agent", "writeFile"]);

const SLOTS_THAT_GROUP_RESULTS = Object.freeze([SlotName.ANSWER_QUESTIONS, SlotName.VERIFY]);

const TEXT_KEYS = Object.freeze(["ask", "model", "effort"]);

const FUNCTION_KEYS = Object.freeze(["writeMessage", "takeAnswer"]);

const OPTIONAL_FUNCTION_KEYS = Object.freeze(["writeFile", "groupResults"]);

const NO_NUMBERED_FIELDS = Object.freeze([]);

function stopOnNoFunction(value, functionKey) {
  if (typeof value !== "function") throw functionKey.createStop("takes a function");
}

function stopOnAWrongFormOfTheAnswer({ answer, answerSchema }, slotKey) {
  if ((answer === undefined) === (answerSchema === undefined)) throw slotKey.createInnerKey("answer").createStop('and "answerSchema": a slot gives exactly 1 of them');

  if (answerSchema === undefined) stopOnAnAnswerFormOutOfForm(slotKey.createInnerKey("answer"), answer, NO_NUMBERED_FIELDS);
  else stopOnAnUncheckedSchema(answerSchema, slotKey.createInnerKey("answerSchema"));
}

function readSlot(slot, slotName, slotKey) {
  if (slot === null) return null;

  const groupKeys = SLOTS_THAT_GROUP_RESULTS.includes(slotName) ? ["groupResults"] : [];
  slotKey.stopOnUnknownOrMissingKeys(slot, REQUIRED_SLOT_KEYS, [...OPTIONAL_SLOT_KEYS, ...groupKeys]);
  for (const textKey of TEXT_KEYS) slotKey.createInnerKey(textKey).readText(slot[textKey]);
  if (slot.agent !== undefined) slotKey.createInnerKey("agent").readText(slot.agent);
  for (const functionKey of FUNCTION_KEYS) stopOnNoFunction(slot[functionKey], slotKey.createInnerKey(functionKey));
  for (const functionKey of OPTIONAL_FUNCTION_KEYS) {
    if (slot[functionKey] !== undefined) stopOnNoFunction(slot[functionKey], slotKey.createInnerKey(functionKey));
  }
  stopOnAWrongFormOfTheAnswer(slot, slotKey);
  return Object.freeze({ ...slot });
}

export function readSlots(declaration, slotNames, key) {
  return Object.freeze(Object.fromEntries(slotNames.map(slotName => [slotName, readSlot(declaration[slotName], slotName, key.createInnerKey(slotName))])));
}
