import test from "node:test";
import assert from "node:assert/strict";
import { createNumberedLines, listCitedLines, listStatesWithTheirLines, runTheChain } from "./checkChainFixture.mjs";

const CHECK_ID = "FF/failureToldAsSuccess";

const GUITAR_RENTAL = "guitar-rental";

const createFields = (...texts) => ({
  abstractionId: GUITAR_RENTAL,
  name: "Guitar rental",
  textsInside: createNumberedLines(GUITAR_RENTAL, texts.map(text => ({ text, sourceText: text }))),
  users: createNumberedLines(GUITAR_RENTAL, [{ name: "Counter page", statedAs: "asks it for each rental" }]),
});

const RENTAL = createFields(
  "The rental starts when the customer signs.",
  "When the deposit is refused, the customer sees a receipt.",
  "When the repair desk does not answer, the note is dropped.",
);

const createCases = (fieldName, valueByNumber) => ({ cases: Object.entries(valueByNumber).map(([number, value]) => ({ number: Number(number), [fieldName]: value })) });

const tellOfAFailure = (...numbers) => ({ whichTextsTellOfAFailure: { numbers } });

const get = valueByNumber => ({ whatTheOneWhoWaitsGets: createCases("gets", valueByNumber) });

const say = valueByNumber => ({ whatTheResultSays: createCases("says", valueByNumber) });

const goesOn = valueByNumber => ({ whetherSomebodyGoesOn: createCases("goesOn", valueByNumber) });

test("should pass after the first question when no text tells of a failure", () => {
  // when
  const { result, askedStepNames } = runTheChain(CHECK_ID, RENTAL, tellOfAFailure());

  // then
  assert.equal(result.state, "pass");
  assert.deepEqual(askedStepNames, ["whichTextsTellOfAFailure"]);
});

for (const gets of ["that it failed", "that a part is missing"]) {
  test(`should pass after the second question when the one who waits gets "${gets}"`, () => {
    // when
    const { result, askedStepNames } = runTheChain(CHECK_ID, RENTAL, { ...tellOfAFailure(2), ...get({ 2: gets }) });

    // then
    assert.equal(result.state, "pass");
    assert.deepEqual(askedStepNames, ["whichTextsTellOfAFailure", "whatTheOneWhoWaitsGets"]);
  });
}

test("should ask each later question only about the cases that need it when 2 texts tell of a failure", () => {
  // given
  const answers = { ...tellOfAFailure(2, 3), ...get({ 2: "a normal result", 3: "nothing" }), ...say({ 2: "what is so" }), ...goesOn({ 3: "no" }) };

  // when
  const { result, messageByStepNameMap } = runTheChain(CHECK_ID, RENTAL, answers);

  // then
  assert.equal(result.state, "pass");
  assert.match(messageByStepNameMap.whatTheOneWhoWaitsGets, /^Numbers: 2, 3$/m);
  assert.match(messageByStepNameMap.whatTheResultSays, /^Numbers: 2$/m);
  assert.match(messageByStepNameMap.whetherSomebodyGoesOn, /^Numbers: 3$/m);
});

for (const [condition, laterAnswers, state, sentence] of [
  ["a normal result is not true", { ...get({ 2: "a normal result" }), ...say({ 2: "what is not so" }) }, "fail", {
    why: 'When something goes wrong, the one who waits gets a normal result that is not true: "When the deposit is refused, the customer sees a receipt".',
  }],
  ["somebody goes on after a failure that nobody learns", { ...get({ 2: "nothing" }), ...goesOn({ 2: "yes" }) }, "fail", {
    why: 'When something goes wrong, nobody learns it, and the work goes on: "When the deposit is refused, the customer sees a receipt".',
  }],
  ["the texts do not tell what the one who waits gets", get({ 2: "not said" }), "to consider", {
    consider: 'When this goes wrong, what does the one who waits get: "When the deposit is refused, the customer sees a receipt"?',
  }],
  ["the texts do not tell whether the result is true", { ...get({ 2: "a normal result" }), ...say({ 2: "not said" }) }, "to consider", {
    consider: 'When something goes wrong, is the result that the one who waits gets still true: "When the deposit is refused, the customer sees a receipt"?',
  }],
  ["the texts do not tell whether somebody goes on", { ...get({ 2: "nothing" }), ...goesOn({ 2: "not said" }) }, "to consider", {
    consider: 'When something goes wrong, does somebody go on as if it had worked: "When the deposit is refused, the customer sees a receipt"?',
  }],
]) {
  test(`should give the state "${state}" and cite the text when ${condition}`, () => {
    // when
    const { result } = runTheChain(CHECK_ID, RENTAL, { ...tellOfAFailure(2), ...laterAnswers });

    // then
    const [[sentenceKey, expectedSentence]] = Object.entries(sentence);
    assert.equal(result.state, state);
    assert.equal(result[sentenceKey], expectedSentence);
    assert.deepEqual(listCitedLines(result), [2]);
  });
}

for (const [form, laterAnswers] of [
  ["the default of the design stands for a missing setting", { ...get({ 2: "a normal result" }), ...say({ 2: "a default" }) }],
  ["an older value tells its age", { ...get({ 2: "a normal result" }), ...say({ 2: "what is so" }) }],
  ["a run logs a failed item and goes on with the others", { ...get({ 2: "nothing" }), ...goesOn({ 2: "no" }) }],
]) {
  test(`should pass when ${form}`, () => {
    // when
    const { result } = runTheChain(CHECK_ID, RENTAL, { ...tellOfAFailure(2), ...laterAnswers });

    // then
    assert.equal(result.state, "pass");
  });
}

for (const [form, says, question] of [
  ["an older value has no word on its age", "an older value", "does the one who waits learn that the value is an older one"],
  ["a list stays empty after a lost answer", "an empty list", "does the one who waits learn that the list could not be filled"],
]) {
  test(`should ask the writer when ${form}`, () => {
    // when
    const { result } = runTheChain(CHECK_ID, RENTAL, { ...tellOfAFailure(2), ...get({ 2: "a normal result" }), ...say({ 2: says }) });

    // then
    assert.equal(result.state, "to consider");
    assert.equal(result.consider, `When something goes wrong, ${question}: "When the deposit is refused, the customer sees a receipt"?`);
    assert.deepEqual(listCitedLines(result), [2]);
  });
}

for (const [form, laterAnswers] of [
  ["reports full success", { ...get({ 2: "a normal result" }), ...say({ 2: "what is not so" }) }],
  ["leaves somebody to use the failed item", { ...get({ 2: "nothing" }), ...goesOn({ 2: "yes" }) }],
]) {
  test(`should find the failure when a run with a failed item ${form}`, () => {
    // when
    const { result } = runTheChain(CHECK_ID, RENTAL, { ...tellOfAFailure(2), ...laterAnswers });

    // then
    assert.equal(result.state, "fail");
    assert.deepEqual(listCitedLines(result), [2]);
  });
}

test("should ask 1 question for each open reading when 2 texts leave different things open", () => {
  // given
  const answers = { ...tellOfAFailure(2, 3), ...get({ 2: "a normal result", 3: "a normal result" }), ...say({ 2: "an empty list", 3: "an older value" }) };

  // when
  const { result } = runTheChain(CHECK_ID, RENTAL, answers);

  // then
  assert.equal(result.consider.split("?").filter(sentence => sentence !== "").length, 2);
  assert.deepEqual(listCitedLines(result), [2, 3]);
});

test("should give 2 findings when 1 result is false and 1 failure stays hidden", () => {
  // given
  const answers = { ...tellOfAFailure(2, 3), ...get({ 2: "nothing", 3: "a normal result" }), ...say({ 3: "what is not so" }), ...goesOn({ 2: "yes" }) };

  // when
  const { result } = runTheChain(CHECK_ID, RENTAL, answers);

  // then
  assert.deepEqual(listStatesWithTheirLines(result), [["fail", [3]], ["fail", [2]]]);
});

test("should give 2 findings when 2 texts tell a false result", () => {
  // given
  const answers = { ...tellOfAFailure(2, 3), ...get({ 2: "a normal result", 3: "a normal result" }), ...say({ 2: "what is not so", 3: "what is not so" }) };

  // when
  const { result } = runTheChain(CHECK_ID, RENTAL, answers);

  // then
  assert.deepEqual(listStatesWithTheirLines(result), [["fail", [2]], ["fail", [3]]]);
});

test("should give 1 finding when 2 texts of 1 source line tell a false result", () => {
  // given
  const [start, refusedDeposit, silentDesk] = RENTAL.textsInside;
  const rentalWithARow = { ...RENTAL, textsInside: [start, refusedDeposit, { ...silentDesk, place: refusedDeposit.place }] };
  const answers = { ...tellOfAFailure(2, 3), ...get({ 2: "a normal result", 3: "a normal result" }), ...say({ 2: "what is not so", 3: "what is not so" }) };

  // when
  const { result } = runTheChain(CHECK_ID, rentalWithARow, answers);

  // then
  assert.deepEqual(result.furtherResults ?? [], []);
  assert.match(result.why, /the customer sees a receipt" and "When the repair desk does not answer/);
});

test("should give 1 finding when neighboring lines of 1 method tell a false result", () => {
  // given
  const answers = { ...tellOfAFailure(2, 3), ...get({ 2: "a normal result", 3: "a normal result" }), ...say({ 2: "what is not so", 3: "what is not so" }) };

  // when
  const { result } = runTheChain(CHECK_ID, { ...RENTAL, scale: "method" }, answers);

  // then
  assert.deepEqual(listStatesWithTheirLines(result), [["fail", [2, 3]]]);
});

const FALSE_RESULT_BELOW_AN_OPEN_LINE = { ...tellOfAFailure(2, 3), ...get({ 2: "not said", 3: "a normal result" }), ...say({ 3: "what is not so" }) };

const HIDDEN_FAILURE_ABOVE_AN_OPEN_LINE = { ...tellOfAFailure(2, 3), ...get({ 2: "nothing", 3: "not said" }), ...goesOn({ 2: "yes" }) };

for (const [place, answers, findingLine] of [
  ["above a false result", FALSE_RESULT_BELOW_AN_OPEN_LINE, 3],
  ["below a hidden failure", HIDDEN_FAILURE_ABOVE_AN_OPEN_LINE, 2],
]) {
  test(`should give only the finding when the open line of a method stands ${place}`, () => {
    // when
    const { result } = runTheChain(CHECK_ID, { ...RENTAL, scale: "method" }, answers);

    // then
    assert.deepEqual(listStatesWithTheirLines(result), [["fail", [findingLine]]]);
  });
}

test("should keep the question when another line of the method stands between it and the finding", () => {
  // given
  const answers = { ...tellOfAFailure(1, 3), ...get({ 1: "not said", 3: "a normal result" }), ...say({ 3: "what is not so" }) };

  // when
  const { result } = runTheChain(CHECK_ID, { ...RENTAL, scale: "method" }, answers);

  // then
  assert.deepEqual(listStatesWithTheirLines(result), [["fail", [3]], ["to consider", [1]]]);
});

test("should keep the question on another text when 1 text tells a false result", () => {
  // given
  const answers = { ...tellOfAFailure(2, 3), ...get({ 2: "a normal result", 3: "nothing" }), ...say({ 2: "what is not so" }), ...goesOn({ 3: "not said" }) };

  // when
  const { result } = runTheChain(CHECK_ID, RENTAL, answers);

  // then
  assert.deepEqual(listStatesWithTheirLines(result), [["fail", [2]], ["to consider", [3]]]);
});

for (const [missingStep, laterAnswers, citedLine] of [
  ["whetherSomebodyGoesOn", say({ 2: "what is not so" }), 2],
  ["whatTheResultSays", goesOn({ 3: "yes" }), 3],
]) {
  test(`should keep the finding of the other answer when the answer of ${missingStep} is missing`, () => {
    // given
    const answers = { ...tellOfAFailure(2, 3), ...get({ 2: "a normal result", 3: "nothing" }), ...laterAnswers };

    // when
    const { result } = runTheChain(CHECK_ID, RENTAL, answers);

    // then
    assert.equal(result.state, "fail");
    assert.deepEqual(listCitedLines(result), [citedLine]);
  });
}

test("should not judge when no other answer gives a finding and the answer of whetherSomebodyGoesOn is missing", () => {
  // given
  const answers = { ...tellOfAFailure(2, 3), ...get({ 2: "a normal result", 3: "nothing" }), ...say({ 2: "what is so" }) };

  // when
  const { result } = runTheChain(CHECK_ID, RENTAL, answers);

  // then
  assert.equal(result.state, "not judged");
});

for (const [missingStep, answers] of [
  ["whichTextsTellOfAFailure", {}],
  ["whatTheOneWhoWaitsGets", tellOfAFailure(2)],
  ["whatTheResultSays", { ...tellOfAFailure(2), ...get({ 2: "a normal result" }) }],
  ["whetherSomebodyGoesOn", { ...tellOfAFailure(2), ...get({ 2: "nothing" }) }],
]) {
  test(`should not judge when the answer of ${missingStep} is missing`, () => {
    // when
    const { result } = runTheChain(CHECK_ID, RENTAL, answers);

    // then
    assert.equal(result.state, "not judged");
    assert.deepEqual(result.unansweredSteps, [missingStep]);
  });
}
