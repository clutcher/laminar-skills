import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readShippedChecks } from "./planFixture.mjs";

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../..");

const { createAnswerSchema, createAnswerWithoutTheItemsTooMany, findProblemsOfTheAnswer } = await import(path.join(repositoryRoot, "plugins/laminar/skills/review/scripts/checks/AnswerForm.mjs"));

const SHIPPED_CHECKS = await readShippedChecks();

const [CHANGE_IN_SEVERAL_PLACES, MISLEADING_NAME, DETAILS_AMONG_PARTS] = ["IM/changeInSeveralPlaces", "PF/misleadingName", "UP/detailsAmongParts"].map(checkId => SHIPPED_CHECKS.find(({ id }) => id === checkId));

const PARTS_FORM = {
  parts: {
    type: "list",
    eachOnce: { field: "members", of: "innerAbstractions" },
    item: {
      part: { type: "text", words: 4 },
      members: { type: "numbers", of: "innerAbstractions" },
      namedBy: { type: "numberOrZero", of: "members" },
    },
  },
};

const PARTY_ORDER_FIELDS = { innerAbstractions: [{ number: 1, name: "Guest list" }, { number: 2, name: "Menu" }, { number: 3, name: "Balloon size" }] };

const createPartsAnswer = (...parts) => ({ parts: parts.map(([members, namedBy]) => ({ part: "food", members, namedBy })) });

test("should keep the declared order of the fields and give words as advice when the schema of an answer is created", () => {
  // given
  const form = { prediction: { type: "text", words: 15 }, concrete: { type: "yesOrNo" }, kind: { type: "oneOf", values: ["business", "technical"] } };

  // when
  const schema = createAnswerSchema(form);

  // then
  assert.deepEqual(schema.required, ["prediction", "concrete", "kind"]);
  assert.deepEqual(schema.properties.prediction, { type: "string", description: "15 words or fewer" });
  assert.deepEqual(schema.properties.concrete, { type: "boolean" });
  assert.deepEqual(schema.properties.kind, { type: "string", enum: ["business", "technical"] });
});

test("should find no problem when each inner abstraction stands in exactly 1 part", () => {
  // given
  const answer = createPartsAnswer([[1], 1], [[2, 3], 0]);

  // when
  const problems = findProblemsOfTheAnswer(PARTS_FORM, answer, PARTY_ORDER_FIELDS);

  // then
  assert.deepEqual(problems, []);
});

const REFUSED_ANSWERS = [
  ["an inner abstraction stands in no part", createPartsAnswer([[1, 2], 0]), "3 of \"innerAbstractions\" 0 times"],
  ["an inner abstraction stands in 2 parts", createPartsAnswer([[1, 2], 0], [[2, 3], 0]), "2 of \"innerAbstractions\" 2 times"],
  ["a member is above the lines of the field", createPartsAnswer([[1, 2, 3, 4], 0]), "answer.parts[0].members\" is 4"],
  ["a part is named by no member of its own", createPartsAnswer([[1], 2], [[2, 3], 0]), "answer.parts[0].namedBy\" is 2"],
  ["a field is missing", { parts: [{ part: "food", members: [1, 2, 3] }] }, "namedBy\" is missing"],
  ["a field is unknown", { ...createPartsAnswer([[1, 2, 3], 0]), verdict: "pass" }, "answer.verdict\" is no field"],
  ["a number is no whole number", createPartsAnswer([[1, 2, 3], 1.5]), "answer.parts[0].namedBy\" is no whole number"],
  ["the members are 1 number and no list", createPartsAnswer([1, 0], [[2, 3], 0]), "answer.parts[0].members\" is no list"],
  ["the parts are no list", { parts: "food" }, "answer.parts\" is no list"],
  ["the name of a part is no text", { parts: [{ part: 7, members: [1, 2, 3], namedBy: 0 }] }, "answer.parts[0].part\" is no text"],
];

for (const [fault, answer, words] of REFUSED_ANSWERS) {
  test(`should find a problem when ${fault}`, () => {
    // given
    const form = PARTS_FORM;

    // when
    const problems = findProblemsOfTheAnswer(form, answer, PARTY_ORDER_FIELDS);

    // then
    assert.ok(problems.some(problem => problem.includes(words)), problems.join("; "));
  });
}

const CHANGE_OF_1_WRITER = { number: 1, words: "writes into the table", how: "writes into the table", change: "itself" };

const ANSWERS_WITH_A_TEXT_THAT_NOTHING_READS = [
  ["PF/misleadingName decides from the verdict of each statement alone", MISLEADING_NAME.steps.whatEachStatementDoes, { found: "Cancels the order.", verdicts: [{ number: 1, verdict: "wrong" }] }, "answer.found"],
  ["UP/detailsAmongParts decides from the numbers of the names that only list steps", DETAILS_AMONG_PARTS.steps.innerAbstractionsWhichNamesOnlyListSteps, { reason: "none", numbers: [] }, "answer.reason"],
  ["IM/changeInSeveralPlaces decides from the shared data with its writers", CHANGE_IN_SEVERAL_PLACES.steps.whoWritesTheSameData, { writes: [{ number: 1, data: "the stock" }], shared: [] }, "answer.writes"],
  ["IM/changeInSeveralPlaces decides from the way of change of each writer", CHANGE_IN_SEVERAL_PLACES.steps.whoChangesItWithoutTheOwner, { changes: [CHANGE_OF_1_WRITER] }, "answer.changes[0].how"],
];

for (const [whatIsEnough, step, answer, unreadField] of ANSWERS_WITH_A_TEXT_THAT_NOTHING_READS) {
  test(`should refuse only ${unreadField} when ${whatIsEnough}`, () => {
    // given
    const fields = { statements: [{ number: 1, text: "cancels the order" }], writers: [{ number: 1, name: "Checkout" }] };

    // when
    const problems = findProblemsOfTheAnswer(step.answer, answer, fields);

    // then
    assert.deepEqual(problems, [`"${unreadField}" is no field of the answer form`]);
  });
}

const DECISION_IN_SEVERAL_PLACES = SHIPPED_CHECKS.find(({ id }) => id === "IM/decisionInSeveralPlaces");

const [EVENT_LIMIT, KITCHEN_LIMIT] = [1, 2].map(number => ({ number, text: `A party has at most ${number * 10} guests.` }));

const PARTY_LIMIT_FIELDS = { otherDecisions: [EVENT_LIMIT, KITCHEN_LIMIT], checkingTexts: [EVENT_LIMIT, KITCHEN_LIMIT] };

const PLACES_THAT_IM1_CHOSE = "answers.whereElseItIsDecided.samePoint";

const LISTS_THAT_LEAVE_OUT_A_LINE = [
  ["IM3", "places", { place: 1, settles: "the guests", holdsFor: "a party", verdict: "repeats" }],
  ["IM4", "checks", { check: 1, byDecision: "10 guests", isAnotherResult: false }],
  ["IM6", "places", { place: 1, moment: "a party", canBothHold: true }],
  ["IM7", "elsewhere", { place: 1, isNamed: false, who: "" }],
];

const OTHER_FIELDS_BY_QUESTION_ID_MAP = { IM3: { settles: "the guests", holdsFor: "a party" }, IM7: { here: [{ isNamed: false, who: "" }] } };

const findStepOfTheQuestion = questionId => Object.values(DECISION_IN_SEVERAL_PLACES.steps).find(({ ask }) => ask.startsWith(`${questionId}-`));

for (const [questionId, listName, entry] of LISTS_THAT_LEAVE_OUT_A_LINE) {
  test(`should refuse the answer to ${questionId} when it leaves out 1 of 2 shown places`, () => {
    // given
    const { answer: form } = findStepOfTheQuestion(questionId);
    const answer = { ...OTHER_FIELDS_BY_QUESTION_ID_MAP[questionId], [listName]: [entry] };
    const fields = { ...PARTY_LIMIT_FIELDS, [PLACES_THAT_IM1_CHOSE]: [{ number: 1 }, { number: 2 }] };

    // when
    const problems = findProblemsOfTheAnswer(form, answer, fields);

    // then
    assert.equal(problems.length, 1, problems.join("; "));
    assert.match(problems[0], /holds the number 2 of .* 0 times/);
  });
}

test("should take the answer to IM3 when it leaves out a place that IM1 did not choose", () => {
  // given
  const [, , entry] = LISTS_THAT_LEAVE_OUT_A_LINE[0];
  const { answer: form } = findStepOfTheQuestion("IM3");

  // when
  const problems = findProblemsOfTheAnswer(form, { ...OTHER_FIELDS_BY_QUESTION_ID_MAP.IM3, places: [entry] }, { ...PARTY_LIMIT_FIELDS, [PLACES_THAT_IM1_CHOSE]: [{ number: 1 }] });

  // then
  assert.deepEqual(problems, []);
});

test("should find a problem when a list of numbers holds 1 number twice", () => {
  // given
  const form = { shared: { type: "list", item: { writers: { type: "numbers", of: "writers" } } } };
  const fields = { writers: [{ number: 1, name: "Checkout" }, { number: 2, name: "Nightly import" }] };

  // when
  const problems = findProblemsOfTheAnswer(form, { shared: [{ writers: [1, 1] }] }, fields);

  // then
  assert.deepEqual(problems, ["\"answer.shared[0].writers\" holds 1 number twice"]);
});

test("should find a problem when a number field named after its numbered field holds a number above the lines", () => {
  // given
  const form = { shared: { type: "list", item: { writers: { type: "numbers", of: "writers" } } } };
  const fields = { writers: [{ number: 1, name: "Checkout" }, { number: 2, name: "Nightly import" }] };

  // when
  const problems = findProblemsOfTheAnswer(form, { shared: [{ writers: [1, 3] }] }, fields);

  // then
  assert.deepEqual(problems, ["\"answer.shared[0].writers\" is 3, which is no number of \"writers\""]);
});

test("should find a problem when a number of the differing places is no number of the places that answer", () => {
  // given
  const form = { answeredBy: { type: "numbers", of: "otherDecisions" }, differing: { type: "numbers", of: "answeredBy" } };
  const fields = { otherDecisions: [{ number: 1, path: "Basket" }, { number: 2, path: "Checkout" }] };

  // when
  const problems = findProblemsOfTheAnswer(form, { answeredBy: [2], differing: [1] }, fields);

  // then
  assert.deepEqual(problems, ["\"answer.differing\" is 1, which is no number of \"answeredBy\""]);
});

test("should find a problem when a number takes the 0 of the field of the same item", () => {
  // given
  const form = { lead: { type: "numberOrZero", of: "writers" }, second: { type: "number", of: "lead" } };
  const fields = { writers: [{ name: "Checkout" }] };

  // when
  const problems = findProblemsOfTheAnswer(form, { lead: 0, second: 0 }, fields);

  // then
  assert.deepEqual(problems, ["\"answer.second\" is 0, which is no number of \"lead\""]);
});

test("should accept a text above its words when the answer is checked", () => {
  // given
  const form = { prediction: { type: "text", words: 1 } };

  // when
  const problems = findProblemsOfTheAnswer(form, { prediction: "cancels the order and releases its stock" }, {});

  // then
  assert.deepEqual(problems, []);
});

test("should find a problem when a label is none of its values", () => {
  // given
  const form = { kind: { type: "oneOf", values: ["business", "technical"] } };

  // when
  const problems = findProblemsOfTheAnswer(form, { kind: "mixed" }, {});

  // then
  assert.equal(problems.length, 1);
});

test("should find a problem when a list holds fewer items than its form takes", () => {
  // given
  const form = { guests: { type: "list", least: 2, item: { name: { type: "text", words: 3 } } } };

  // when
  const problems = findProblemsOfTheAnswer(form, { guests: [{ name: "Ada" }] }, {});

  // then
  assert.deepEqual(problems, ["\"answer.guests\" holds 1 item(s), and it takes 2 or more"]);
});

test("should keep an answer as it is when it is no object, so its form is refused and nothing is taken from it", () => {
  // when
  const keptAnswer = createAnswerWithoutTheItemsTooMany(PARTS_FORM, "food", PARTY_ORDER_FIELDS);

  // then
  assert.equal(keptAnswer, "food");
});
