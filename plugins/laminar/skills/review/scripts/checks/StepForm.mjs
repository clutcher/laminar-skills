import { SCALES } from "../abstractions/Abstraction.mjs";
import { stopOnAnAnswerFormOutOfForm } from "./AnswerForm.mjs";
import { stopOnAnUncheckedSchema } from "./AnswerSchema.mjs";

export const ABSTRACTION_FIELD_NAMES = Object.freeze([
  "sourceWord",
  "namesTheSubject",
  "name",
  "enclosing.name",
  "headingPath",
  "path",
  "statements",
  "textsInside",
  "innerAbstractions",
  "innerAbstractions.name",
  "publicMethods",
  "publicFields",
  "decision",
  "sentenceAfterTheDecision",
  "decider",
  "pathOfTheDecider",
  "textsOfTheDecider",
  "otherDecisions",
  "writers",
  "writersUnderTheirHeadings",
  "owners",
  "users",
  "calls",
  "textsOnTheSides",
  "checkingTexts",
  "sourceName",
  "namesBeside",
  "innerParts",
  "innerPart",
  "textsOnTheData",
  "possibleKeepers",
]);

export const CHOSEN_NUMBERS_FIELD = "chosenNumbers";

export const ABOUT_EACH_INNER_PART = "each inner part";

const NUMBERED_FIELD_NAMES = Object.freeze([
  "statements",
  "textsInside",
  "innerAbstractions",
  "publicMethods",
  "publicFields",
  "textsOfTheDecider",
  "otherDecisions",
  "writers",
  "writersUnderTheirHeadings",
  "owners",
  "users",
  "calls",
  "textsOnTheSides",
  "checkingTexts",
  "namesBeside",
  "innerParts",
  "textsOnTheData",
  "possibleKeepers",
]);

const FIELDS_THAT_AN_ANSWER_MAY_GIVE = Object.freeze(["decider"]);

const REQUIRED_STEP_KEYS = Object.freeze(["ask"]);

export const SHOWN_LINES_BY_STEP_KEY_MAP = Object.freeze({
  shownStatements: Object.freeze({ fieldName: "statements", lineWord: "statement(s)" }),
  shownOtherDecisions: Object.freeze({ fieldName: "otherDecisions", lineWord: "other decision(s)" }),
  shownCheckingTexts: Object.freeze({ fieldName: "checkingTexts", lineWord: "checking text(s)" }),
  shownCalls: Object.freeze({ fieldName: "calls", lineWord: "call(s)" }),
});

const SHOWN_LINES_KEYS = Object.freeze(Object.keys(SHOWN_LINES_BY_STEP_KEY_MAP));

const KEYS_THAT_READ_THE_ANSWERS_BEFORE = Object.freeze(["when", "writeFile", ...SHOWN_LINES_KEYS, "askedInnerParts", CHOSEN_NUMBERS_FIELD, "fieldsToShow"]);

const KEYS_THAT_READ_THE_FIELDS_OF_1_RECORD = Object.freeze(["about", "scale", "fieldsToShow", "askedInnerParts", CHOSEN_NUMBERS_FIELD, "elseFromAnAnswer", ...SHOWN_LINES_KEYS]);

const OPTIONAL_STEP_KEYS = Object.freeze([
  "about",
  "scale",
  "after",
  "afterAnyOf",
  "asksWithoutAnAnswerBefore",
  "isAScreen",
  ...KEYS_THAT_READ_THE_ANSWERS_BEFORE,
  "elseFromAnAnswer",
  "sees",
  "answer",
  "answerSchema",
  "writeMessage",
  "batch",
  "agent",
  "model",
  "effort",
]);

const SEEN_ANSWER = /^answers\.([A-Za-z][A-Za-z0-9]*)\.([A-Za-z][A-Za-z0-9]*)$/;

export function parseSeenAnswer(seen) {
  const [, stepName, answerField] = String(seen).match(SEEN_ANSWER) ?? [];
  return { stepName, answerField };
}

const listSeenStepNames = ({ sees = [] }) => sees.map(seen => parseSeenAnswer(seen).stepName).filter(stepName => stepName !== undefined);

export function listSeenAnswersOfNumbers({ sees = [] }, steps) {
  return sees.filter(seen => {
    const { stepName, answerField } = parseSeenAnswer(seen);
    return stepName !== undefined && steps[stepName].about === undefined && steps[stepName].answer[answerField].type === "numbers";
  });
}

const listStepNamesThatMayGiveAField = ({ elseFromAnAnswer = {} }) => Object.values(elseFromAnAnswer).map(seen => parseSeenAnswer(seen).stepName);

export const listStepNamesBefore = step => [...new Set([...listSeenStepNames(step), ...(step.after ?? []), ...listStepNamesThatMayGiveAField(step), ...(step.afterAnyOf ?? [])])];

export function findKeyThatReadsTheFieldsOf1Record({ sees = [], writeMessage, ...step }) {
  const readingKey = KEYS_THAT_READ_THE_FIELDS_OF_1_RECORD.find(keyName => step[keyName] !== undefined);
  if (readingKey !== undefined) return readingKey;
  if (sees.some(seen => parseSeenAnswer(seen).stepName === undefined)) return "sees";
  return writeMessage === undefined ? "sees" : undefined;
}

export const isAskedOfTheScale = ({ scale }, abstractionScale) => scale === undefined || scale.includes(abstractionScale);

function stopOnAnUnknownAnswer(seen, steps, key) {
  const { stepName, answerField } = parseSeenAnswer(seen);
  if (stepName === undefined) throw key.createStop(`names "${seen}", which is no field of the abstraction and no answers.<step>.<field> with a step and a field of letters and digits`);
  if (!Object.hasOwn(steps, stepName)) throw key.createStop(`names "${seen}", and the check has no step "${stepName}"`);
  if (!Object.hasOwn(steps[stepName].answer ?? {}, answerField)) throw key.createStop(`names "${seen}", and the answer of the step "${stepName}" has no field "${answerField}"`);
}

function stopOnAWrongSeenName(seen, steps, seesKey) {
  if (ABSTRACTION_FIELD_NAMES.includes(seen) || seen === CHOSEN_NUMBERS_FIELD) return;

  stopOnAnUnknownAnswer(seen, steps, seesKey);
}

function stopOnAWrongAfter(step, steps, afterKey) {
  if (step.after === undefined) return;

  const seenStepNames = listSeenStepNames(step);
  for (const stepName of afterKey.readList(step.after)) {
    if (!Object.hasOwn(steps, stepName)) throw afterKey.createStop(`names "${stepName}", and the check has no step "${stepName}"`);
    if (seenStepNames.includes(stepName)) throw afterKey.createStop(`names "${stepName}", whose answer the step already sees`);
  }
  if (KEYS_THAT_READ_THE_ANSWERS_BEFORE.every(keyName => step[keyName] === undefined)) {
    throw afterKey.createStop(`names steps whose answers nothing reads; a step with "after" also gives 1 of ${KEYS_THAT_READ_THE_ANSWERS_BEFORE.join(", ")}`);
  }
}

function stopOnAWrongAfterAnyOf(step, steps, anyOfKey) {
  if (step.afterAnyOf === undefined) return;

  const branchNames = anyOfKey.readList(step.afterAnyOf);
  const stepNamesNamedByAnotherKey = [...listSeenStepNames(step), ...(step.after ?? []), ...listStepNamesThatMayGiveAField(step)];
  for (const [index, stepName] of branchNames.entries()) {
    if (!Object.hasOwn(steps, stepName)) throw anyOfKey.createStop(`names "${stepName}", and the check has no step "${stepName}"`);
    if (stepNamesNamedByAnotherKey.includes(stepName)) throw anyOfKey.createStop(`names "${stepName}", which the step also names by "sees", "after" or "elseFromAnAnswer"`);
    if (branchNames.indexOf(stepName) < index) throw anyOfKey.createStop(`names "${stepName}" 2 times`);
  }
  if (branchNames.length < 2) {
    throw anyOfKey.createStop(`names fewer than 2 steps; a step that follows 1 step names it in "after", beside 1 of ${KEYS_THAT_READ_THE_ANSWERS_BEFORE.join(", ")}`);
  }
}

function stopOnAWrongAskWithoutAnAnswer(step, key) {
  if (step.asksWithoutAnAnswerBefore === undefined) return;

  if (step.asksWithoutAnAnswerBefore !== true) throw key.createStop("takes true, or is left out");
  const namesStepsItDoesNotSee = step.after !== undefined || step.afterAnyOf !== undefined;
  if (!namesStepsItDoesNotSee || listSeenStepNames(step).length > 0) throw key.createStop('stands on a step that names its earlier steps by "after" or "afterAnyOf" and sees no answer of them');
}

const isAskedWithoutTheAnswerOf = stepName => ({ after = [], afterAnyOf = [], asksWithoutAnAnswerBefore }) => asksWithoutAnAnswerBefore === true && [...after, ...afterAnyOf].includes(stepName);

// A screen only spares calls, so where it gives no answer the steps behind it are asked and count as judged.
function stopOnAWrongScreen(step, steps, key) {
  if (step.isAScreen === undefined) return;

  if (step.isAScreen !== true) throw key.createStop("takes true, or is left out");
  const [stepName] = Object.entries(steps).find(([, each]) => each === step);
  if (!Object.values(steps).some(isAskedWithoutTheAnswerOf(stepName))) throw key.createStop('stands on a step that another step follows by "after" or "afterAnyOf" with "asksWithoutAnAnswerBefore"');
}

function stopOnNoFunction(value, key) {
  if (value !== undefined && typeof value !== "function") throw key.createStop("takes a function");
}

function stopOnNoStepBefore(step, key) {
  if (listStepNamesBefore(step).length === 0) throw key.createStop('reads the answers of earlier steps, and none of "sees", "after", "afterAnyOf" and "elseFromAnAnswer" names one');
}

function stopOnAWrongShownLinesKey(step, shownKeyName, shownKey) {
  if (step[shownKeyName] === undefined) return;

  const { fieldName, lineWord } = SHOWN_LINES_BY_STEP_KEY_MAP[shownKeyName];
  if (typeof step[shownKeyName] !== "function") throw shownKey.createStop("takes a function");
  if (!(step.sees ?? []).includes(fieldName)) throw shownKey.createStop(`chooses among the ${lineWord}, and the step does not see "${fieldName}"`);
  stopOnNoStepBefore(step, shownKey);
}

function stopOnWrongChosenNumbers(step, chosenKey) {
  const { chosenNumbers, sees = [] } = step;
  const seesTheNumbers = sees.includes(CHOSEN_NUMBERS_FIELD);
  if (chosenNumbers === undefined) {
    if (seesTheNumbers) throw chosenKey.createStop(`is missing, and the step sees "${CHOSEN_NUMBERS_FIELD}"`);
    return;
  }

  chosenKey.stopOnUnknownOrMissingKeys(chosenNumbers, ["of", "choose"]);
  if (!NUMBERED_FIELD_NAMES.includes(chosenNumbers.of) || !sees.includes(chosenNumbers.of)) {
    throw chosenKey.createInnerKey("of").createStop(`names "${chosenNumbers.of}", which is no numbered field that the step sees`);
  }
  if (typeof chosenNumbers.choose !== "function") throw chosenKey.createInnerKey("choose").createStop("takes a function");
  if (!seesTheNumbers) throw chosenKey.createStop(`chooses numbers that no message shows, because the step does not see "${CHOSEN_NUMBERS_FIELD}"`);
  stopOnNoStepBefore(step, chosenKey);
}

function stopOnAWrongFieldFromAnAnswer({ elseFromAnAnswer, sees = [] }, steps, elseKey) {
  if (elseFromAnAnswer === undefined) return;

  for (const [fieldName, seen] of elseKey.readEntries(elseFromAnAnswer)) {
    const fieldKey = elseKey.createInnerKey(fieldName);
    if (!FIELDS_THAT_AN_ANSWER_MAY_GIVE.includes(fieldName)) throw fieldKey.createStop(`takes no value from an answer; the fields that do are ${FIELDS_THAT_AN_ANSWER_MAY_GIVE.join(", ")}`);
    if (!sees.includes(fieldName)) throw fieldKey.createStop("gives a field that the step does not see");
    stopOnAnUnknownAnswer(seen, steps, fieldKey);
    const { stepName, answerField } = parseSeenAnswer(seen);
    if (steps[stepName].about !== undefined || steps[stepName].answer[answerField].type !== "text") throw fieldKey.createStop(`names "${seen}", which is no text on the whole abstraction`);
  }
}

function stopOnAWrongAbout(step, steps, aboutKey) {
  if (step.about !== undefined && step.about !== ABOUT_EACH_INNER_PART) throw aboutKey.createStop(`takes "${ABOUT_EACH_INNER_PART}", or is left out`);
  if (step.about === undefined && step.sees?.includes("innerPart")) throw aboutKey.createStop(`is "${ABOUT_EACH_INNER_PART}" where the step sees "innerPart"`);

  const aboutsBefore = listStepNamesBefore(step).map(stepName => steps[stepName]?.about);
  if (aboutsBefore.includes(ABOUT_EACH_INNER_PART)) throw aboutKey.createStop(`stands on a step that follows a step about ${ABOUT_EACH_INNER_PART}, and only decide reads the answers of such a step`);
}

function stopOnAWrongInnerPartChoice(step, askedKey) {
  if (step.askedInnerParts === undefined) return;

  if (typeof step.askedInnerParts !== "function") throw askedKey.createStop("takes a function");
  if (step.about !== ABOUT_EACH_INNER_PART) throw askedKey.createStop(`chooses among the inner parts, and the step is not about ${ABOUT_EACH_INNER_PART}`);
  stopOnNoStepBefore(step, askedKey);
}

function stopOnAWrongScale({ scale }, scaleKey) {
  if (scale === undefined) return;

  for (const namedScale of scaleKey.readList(scale)) {
    if (!SCALES.includes(namedScale)) throw scaleKey.createStop(`names "${namedScale}"; the scales are ${SCALES.join(", ")}`);
  }
}

export function stopOnAWrongNeeds(needs, needsKey) {
  for (const [fieldName, leastCount] of needsKey.readEntries(needs)) {
    const fieldKey = needsKey.createInnerKey(fieldName);
    if (!ABSTRACTION_FIELD_NAMES.includes(fieldName)) throw fieldKey.createStop(`is no field of the abstraction; the fields are ${ABSTRACTION_FIELD_NAMES.join(", ")}`);
    fieldKey.readCount(leastCount);
  }
}

function stopOnAWrongBatch({ batch, writeMessage, about }, batchKey) {
  if (batch === undefined) return;

  batchKey.stopOnUnknownOrMissingKeys(batch, ["size", "readAnswer"]);
  batchKey.createInnerKey("size").readCount(batch.size);
  stopOnNoFunction(batch.readAnswer, batchKey.createInnerKey("readAnswer"));
  if (writeMessage === undefined) throw batchKey.createStop('stands only beside "writeMessage", which writes the message of the targets sent together');
  if (about !== undefined) throw batchKey.createStop('never stands beside "about"');
}

function stopOnAWrongFormOfTheAnswer(step, steps, stepKey) {
  const answerKey = stepKey.createInnerKey("answer");
  if ((step.answer === undefined) === (step.answerSchema === undefined)) throw answerKey.createStop('and "answerSchema": a step gives exactly 1 of them');
  if (step.answerSchema !== undefined) {
    stopOnAnUncheckedSchema(step.answerSchema, stepKey.createInnerKey("answerSchema"));
    return;
  }

  const seenNumberedFields = [...NUMBERED_FIELD_NAMES, CHOSEN_NUMBERS_FIELD].filter(fieldName => (step.sees ?? []).some(seen => seen.split(".")[0] === fieldName));
  stopOnAnAnswerFormOutOfForm(answerKey, step.answer, [...seenNumberedFields, ...listSeenAnswersOfNumbers(step, steps)]);
}

export function stopOnAWrongStep(step, steps, stepKey) {
  stepKey.stopOnUnknownOrMissingKeys(step, REQUIRED_STEP_KEYS, OPTIONAL_STEP_KEYS);
  stepKey.createInnerKey("ask").readText(step.ask);
  const seesKey = stepKey.createInnerKey("sees");
  if (step.sees !== undefined || step.writeMessage === undefined) {
    for (const seen of seesKey.readList(step.sees)) stopOnAWrongSeenName(seen, steps, seesKey);
  }
  stopOnAWrongFieldFromAnAnswer(step, steps, stepKey.createInnerKey("elseFromAnAnswer"));
  stopOnAWrongAbout(step, steps, stepKey.createInnerKey("about"));
  stopOnAWrongScale(step, stepKey.createInnerKey("scale"));
  stopOnAWrongAfter(step, steps, stepKey.createInnerKey("after"));
  stopOnAWrongAfterAnyOf(step, steps, stepKey.createInnerKey("afterAnyOf"));
  stopOnAWrongAskWithoutAnAnswer(step, stepKey.createInnerKey("asksWithoutAnAnswerBefore"));
  stopOnAWrongScreen(step, steps, stepKey.createInnerKey("isAScreen"));
  stopOnNoFunction(step.when, stepKey.createInnerKey("when"));
  stopOnNoFunction(step.fieldsToShow, stepKey.createInnerKey("fieldsToShow"));
  stopOnNoFunction(step.writeMessage, stepKey.createInnerKey("writeMessage"));
  stopOnNoFunction(step.writeFile, stepKey.createInnerKey("writeFile"));
  stopOnAWrongBatch(step, stepKey.createInnerKey("batch"));
  if (step.agent !== undefined) stepKey.createInnerKey("agent").readText(step.agent);
  for (const shownKeyName of SHOWN_LINES_KEYS) {
    stopOnAWrongShownLinesKey(step, shownKeyName, stepKey.createInnerKey(shownKeyName));
  }
  stopOnAWrongInnerPartChoice(step, stepKey.createInnerKey("askedInnerParts"));
  stopOnWrongChosenNumbers(step, stepKey.createInnerKey(CHOSEN_NUMBERS_FIELD));
  if (step.model !== undefined) stepKey.createInnerKey("model").readText(step.model);
  if (step.effort !== undefined) stepKey.createInnerKey("effort").readText(step.effort);
  stopOnAWrongFormOfTheAnswer(step, steps, stepKey);
}
