import test from "node:test";
import assert from "node:assert/strict";
import { createNumberedLines, decideWithTheAnswers, listCitedLines, listStatesWithTheirLines, runTheChain } from "./checkChainFixture.mjs";

const CHECK_ID = "LI/oneRequestForEachItem";

const STRING_ORDER = "string-order";

const createCallLine = (to, words, details = {}) => ({ to, words, text: `${to}: ${words}`, ...details });

const createFields = (...calls) => ({ abstractionId: STRING_ORDER, name: "String order", calls: createNumberedLines(STRING_ORDER, calls) });

const ORDER = createFields(
  createCallLine("Price list", "reads the price of the string.", { inside: "loop each string" }),
  createCallLine("Tuner", "asks for the pitch", { inside: "loop each string" }),
  createCallLine("Mail desk", "sends the receipt"),
);

const createCalls = (fieldName, valueByNumber) => ({ calls: Object.entries(valueByNumber).map(([number, value]) => ({ number: Number(number), [fieldName]: value })) });

const send = valueByNumber => ({ howManyRequestsEachCallMakes: createCalls("requests", valueByNumber) });

const reach = valueByNumber => ({ whatEachCallReaches: createCalls("reaches", valueByNumber) });

const take = (...calls) => ({ howManyItemsOneRequestTakes: { calls: calls.map(([number, takes, words = ""]) => ({ number, words, takes })) } });

const act = valueByNumber => ({ whatEachRequestDoes: createCalls("does", valueByNumber) });

const ONLY_THE_PRICES_FOR_EACH_ITEM = send({ 1: "1 for each item", 2: "only 1 item", 3: "only 1 item" });

const PRICES_AND_PITCHES_FOR_EACH_ITEM = send({ 1: "1 for each item", 2: "1 for each item", 3: "only 1 item" });

for (const requests of ["1 for each group of items", "1 for all items", "only 1 item", "not said"]) {
  test(`should pass after the first question when every call makes "${requests}"`, () => {
    // when
    const { result, askedStepNames } = runTheChain(CHECK_ID, ORDER, send({ 1: requests, 2: requests, 3: requests }));

    // then
    assert.equal(result.state, "pass");
    assert.deepEqual(askedStepNames, ["howManyRequestsEachCallMakes"]);
  });
}

for (const reaches of ["the same program", "a system of its own for each item", "a thing with no program"]) {
  test(`should pass after the second question when the call reaches ${reaches}`, () => {
    // when
    const { result, askedStepNames } = runTheChain(CHECK_ID, ORDER, { ...ONLY_THE_PRICES_FOR_EACH_ITEM, ...reach({ 1: reaches }) });

    // then
    assert.equal(result.state, "pass");
    assert.deepEqual(askedStepNames, ["howManyRequestsEachCallMakes", "whatEachCallReaches"]);
  });
}

for (const reaches of ["a system of the same makers", "stored data"]) {
  for (const does of ["brings data", "keeps data"]) {
    test(`should find the call when it reaches ${reaches}, ${does} and the text shows 1 request`, () => {
      // given
      const answers = { ...ONLY_THE_PRICES_FOR_EACH_ITEM, ...reach({ 1: reaches }), ...take([1, "1 is shown"]), ...act({ 1: does }) };

      // when
      const { result } = runTheChain(CHECK_ID, ORDER, answers);

      // then
      assert.equal(result.state, "fail");
      assert.equal(result.why, 'String order sends 1 request for each item to Price list: "reads the price of the string".');
      assert.deepEqual(listCitedLines(result), [1]);
    });

    test(`should ask the writer when it reaches ${reaches}, ${does} and the text shows no request`, () => {
      // given
      const answers = { ...ONLY_THE_PRICES_FOR_EACH_ITEM, ...reach({ 1: reaches }), ...take([1, "not said"]), ...act({ 1: does }) };

      // when
      const { result } = runTheChain(CHECK_ID, ORDER, answers);

      // then
      assert.equal(result.state, "to consider");
      assert.deepEqual(listCitedLines(result), [1]);
    });
  }
}

for (const [state, reaches, does] of [
  ["fail", "a system of others", "brings data"],
  ["fail", "not said", "brings data"],
  ["to consider", "a system of others", "an act with its own result"],
  ["to consider", "not said", "an act with its own result"],
]) {
  test(`should give the state "${state}" when the text says that 1 request takes several, the call reaches "${reaches}" and each request does "${does}"`, () => {
    // given
    const fields = createFields(createCallLine("Tuner", "asks for the pitch", { inside: "loop each string", saidOfIt: "The Tuner also hears 6 strings at once." }));
    const answers = { ...send({ 1: "1 for each item" }), ...reach({ 1: reaches }), ...take([1, "several", "hears 6 strings at once"]), ...act({ 1: does }) };

    // when
    const { result } = runTheChain(CHECK_ID, fields, answers);

    // then
    assert.equal(result.state, state);
  });
}

test("should name both calls in 1 finding when 1 request could do each of them", () => {
  // given
  const answers = { ...PRICES_AND_PITCHES_FOR_EACH_ITEM, ...reach({ 1: "stored data", 2: "a system of the same makers" }), ...take([1, "1 is shown"], [2, "1 is shown"]), ...act({ 1: "brings data", 2: "brings data" }) };

  // when
  const { result } = runTheChain(CHECK_ID, ORDER, answers);

  // then
  assert.equal(result.why, 'String order sends 1 request for each item to Price list: "reads the price of the string" and to Tuner: "asks for the pitch".');
  assert.deepEqual(listCitedLines(result), [1, 2]);
});

test("should show each later question only its own calls when a call leaves the chain", () => {
  // given
  const answers = { ...PRICES_AND_PITCHES_FOR_EACH_ITEM, ...reach({ 1: "the same program", 2: "a system of the same makers" }), ...take([2, "not said"]), ...act({ 2: "brings data" }) };

  // when
  const { result, messageByStepNameMap } = runTheChain(CHECK_ID, ORDER, answers);

  // then
  assert.doesNotMatch(messageByStepNameMap.whatEachCallReaches, /Mail desk/);
  for (const stepName of ["howManyItemsOneRequestTakes", "whatEachRequestDoes"]) {
    assert.doesNotMatch(messageByStepNameMap[stepName], /Price list/);
    assert.match(messageByStepNameMap[stepName], /2\. Tuner: asks for the pitch/);
  }
  assert.deepEqual(listCitedLines(result), [2]);
});

for (const [place, details] of [
  ["the text around the call", { inside: "loop each string, as the tuner hears 1 string at a time" }],
  ["a sentence on the called system", { inside: "loop each string", saidOfIt: "The Tuner hears 1 string at a time." }],
]) {
  test(`should pass when ${place} says that the other side takes only 1 item`, () => {
    // given
    const fields = createFields(createCallLine("Tuner", "asks for the pitch", details));
    const answers = { ...send({ 1: "1 for each item" }), ...reach({ 1: "a system of others" }), ...take([1, "only 1", '"Hears 1 string  at a time."']), ...act({ 1: "brings data" }) };

    // when
    const { result } = runTheChain(CHECK_ID, fields, answers);

    // then
    assert.equal(result.state, "pass");
  });
}

const A_SYSTEM_OF_OTHERS = "a system of others";

for (const [condition, reaches, answerOnTheCall, does] of [
  ["a system of others shows a request for 1 item", A_SYSTEM_OF_OTHERS, [1, "1 is shown", "reads the price of the string"], "brings data"],
  ["the text does not tell what a system of others takes", A_SYSTEM_OF_OTHERS, [1, "not said"], "brings data"],
  ["the text does not tell what the request is for", "stored data", [1, "not said"], "not said"],
  ["each request is an act with its own result", "a system of the same makers", [1, "not said"], "an act with its own result"],
  ["the answer is several and copies no words", A_SYSTEM_OF_OTHERS, [1, "several"], "brings data"],
  ["the answer is only 1 and copies no words", A_SYSTEM_OF_OTHERS, [1, "only 1"], "brings data"],
  ["the answer is only 1 and its words do not stand in the text", A_SYSTEM_OF_OTHERS, [1, "only 1", "takes 1 string for each call"], "brings data"],
  ["the answer is only 1 and copies only 1 word of the text", A_SYSTEM_OF_OTHERS, [1, "only 1", "the"], "brings data"],
  ["the answer is only 1 and copies 2 words of a longer text", A_SYSTEM_OF_OTHERS, [1, "only 1", "of the"], "brings data"],
  ["the answer is only 1 and copies a piece of a word", A_SYSTEM_OF_OTHERS, [1, "only 1", "op each strin"], "brings data"],
  ["the text does not tell what the call reaches", "not said", [1, "not said"], "brings data"],
]) {
  test(`should ask the writer when ${condition}`, () => {
    // given
    const answers = { ...ONLY_THE_PRICES_FOR_EACH_ITEM, ...reach({ 1: reaches }), ...take(answerOnTheCall), ...act({ 1: does }) };

    // when
    const { result } = runTheChain(CHECK_ID, ORDER, answers);

    // then
    assert.equal(result.state, "to consider");
    assert.equal(result.consider, 'Does String order need 1 request for each item to Price list: "reads the price of the string"?');
    assert.deepEqual(listCitedLines(result), [1]);
  });
}

test("should keep the question on another call when 1 request could do a call", () => {
  // given
  const answers = { ...PRICES_AND_PITCHES_FOR_EACH_ITEM, ...reach({ 1: "a system of others", 2: "stored data" }), ...take([1, "not said"], [2, "1 is shown"]), ...act({ 1: "brings data", 2: "brings data" }) };

  // when
  const { result } = runTheChain(CHECK_ID, ORDER, answers);

  // then
  assert.deepEqual(listStatesWithTheirLines(result), [["fail", [2]], ["to consider", [1]]]);
});

const PRICES_FROM_STORED_DATA = { ...ONLY_THE_PRICES_FOR_EACH_ITEM, ...reach({ 1: "stored data" }) };

for (const [missingStep, answers] of [
  ["howManyRequestsEachCallMakes", {}],
  ["whatEachCallReaches", ONLY_THE_PRICES_FOR_EACH_ITEM],
  ["howManyItemsOneRequestTakes", { ...PRICES_FROM_STORED_DATA, ...act({ 1: "brings data" }) }],
  ["whatEachRequestDoes", { ...PRICES_FROM_STORED_DATA, ...take([1, "not said"]) }],
]) {
  test(`should not judge when the answer of ${missingStep} is missing`, () => {
    // when
    const { result } = runTheChain(CHECK_ID, ORDER, answers);

    // then
    assert.equal(result.state, "not judged");
    assert.deepEqual(result.unansweredSteps, [missingStep]);
  });
}

for (const [missingSteps, answers] of [
  ["every question", {}],
  ["whatEachCallReaches", { ...ONLY_THE_PRICES_FOR_EACH_ITEM, ...take([1, "not said"]), ...act({ 1: "brings data" }) }],
  ["howManyItemsOneRequestTakes", { ...PRICES_FROM_STORED_DATA, ...act({ 1: "brings data" }) }],
  ["whatEachRequestDoes", { ...PRICES_FROM_STORED_DATA, ...take([1, "not said"]) }],
]) {
  test(`should decide no finding when the answer of ${missingSteps} is missing`, () => {
    // when
    const decision = decideWithTheAnswers(CHECK_ID, ORDER, answers);

    // then
    assert.equal(decision, undefined);
  });
}
