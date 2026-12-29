import test from "node:test";
import assert from "node:assert/strict";
import { createPlace } from "./abstractionsFixture.mjs";
import { decideWithTheAnswers, listCitedLines, runTheChain } from "./checkChainFixture.mjs";

const CHECK_ID = "LD/ruleInTheWrongPart";

const LINE_OF_THE_DECISION = 12;

const TRADE_IN = Object.freeze({
  abstractionId: "trade-in-price",
  headingPath: "Guitar shop > Trade-in",
  path: "Trade-in",
  decision: "An old guitar brings 40% of its price.",
  placeByTextFieldNameMap: { decision: createPlace(LINE_OF_THE_DECISION) },
});

const TRADE_IN_WITH_A_DECIDER = Object.freeze({ ...TRADE_IN, decider: "Trade-in form", textsOfTheDecider: [] });

const TRADE_IN_WITH_A_BUTTON = Object.freeze({ ...TRADE_IN, decision: "An old guitar can come back for 14 days.", sentenceAfterTheDecision: "The page has a button for that." });

const isWorkedOutBy = who => ({ whoWorksOutTheAnswer: { who, does: "works it out" } });

const isOnlyUsedBy = who => ({ whoWorksOutTheAnswer: { who, does: "only uses it" } });

const deciderIs = is => ({ whatTheDeciderIs: { is } });

const settle = settles => ({ whatTheDecisionSettles: { settles } });

const nobodyIsNamed = Object.freeze({ whoWorksOutTheAnswer: { who: "", does: "nobody is named" } });

const isOffered = offered => ({ howTheActIsOffered: { offered } });

for (const [condition, answer] of [
  ["the decision names nobody", { who: "", does: "nobody is named" }],
  ["the answer says that somebody is named and gives no name", { who: " ", does: "works it out" }],
]) {
  test(`should pass after the first question when ${condition}`, () => {
    // when
    const { result, askedStepNames } = runTheChain(CHECK_ID, TRADE_IN, { whoWorksOutTheAnswer: answer });

    // then
    assert.equal(result.state, "pass");
    assert.deepEqual(askedStepNames, ["whoWorksOutTheAnswer"]);
  });
}

for (const is of ["a part that holds business rules", "a person", "not said"]) {
  test(`should pass after the second question when the decider is "${is}"`, () => {
    // when
    const { result, askedStepNames } = runTheChain(CHECK_ID, TRADE_IN, { ...isWorkedOutBy("Trade-in form"), ...deciderIs(is) });

    // then
    assert.equal(result.state, "pass");
    assert.deepEqual(askedStepNames, ["whoWorksOutTheAnswer", "whatTheDeciderIs"]);
  });
}

for (const settles of ["whether an entered value is allowed", "who somebody is", "how something looks", "how the work runs"]) {
  test(`should pass when a screen decides "${settles}"`, () => {
    // when
    const { result } = runTheChain(CHECK_ID, TRADE_IN, { ...isWorkedOutBy("Trade-in form"), ...deciderIs("a screen"), ...settle(settles) });

    // then
    assert.equal(result.state, "pass");
  });
}

for (const is of ["a screen", "a part that passes data on"]) {
  test(`should find the business rule when ${is} decides it`, () => {
    // when
    const { result } = runTheChain(CHECK_ID, TRADE_IN, { ...isWorkedOutBy("the Trade-in form"), ...deciderIs(is), ...settle("a business rule") });

    // then
    assert.equal(result.state, "fail");
    assert.equal(result.why, `Trade-in form decides "An old guitar brings 40% of its price", and it is ${is}.`);
    assert.deepEqual(listCitedLines(result), [LINE_OF_THE_DECISION]);
  });
}

for (const [condition, fields, answerOnWhoWorksItOut] of [
  ["the answer says that the screen works out the condition", TRADE_IN, isWorkedOutBy("Trade-in form")],
  ["the words do not tell who works out the condition", TRADE_IN, isOnlyUsedBy("Trade-in form")],
  ["the source gives the screen as the decider", TRADE_IN_WITH_A_DECIDER, {}],
]) {
  test(`should ask the writer when a screen offers an act and ${condition}`, () => {
    // when
    const { result } = runTheChain(CHECK_ID, fields, { ...answerOnWhoWorksItOut, ...deciderIs("a screen"), ...settle("whether an act is offered") });

    // then
    assert.equal(result.state, "to consider");
    assert.equal(result.consider, 'Which part works out the condition by which Trade-in form offers the act: "An old guitar brings 40% of its price"?');
    assert.deepEqual(listCitedLines(result), [LINE_OF_THE_DECISION]);
  });
}

for (const [condition, answers] of [
  ["nobody is named", nobodyIsNamed],
  ["a person only uses the answer", { ...isOnlyUsedBy("guest"), ...deciderIs("a person") }],
]) {
  test(`should ask the writer when the next sentence offers the act under a condition and ${condition}`, () => {
    // when
    const { result } = runTheChain(CHECK_ID, TRADE_IN_WITH_A_BUTTON, { ...answers, ...isOffered("under a condition") });

    // then
    assert.equal(result.state, "to consider");
    assert.equal(result.consider, 'Which part works out the condition by which the act is offered: "An old guitar can come back for 14 days. The page has a button for that"?');
    assert.deepEqual(listCitedLines(result), [LINE_OF_THE_DECISION]);
  });
}

for (const offered of ["by role alone", "no way is named"]) {
  test(`should pass when nobody is named and the act is offered "${offered}"`, () => {
    assert.equal(runTheChain(CHECK_ID, TRADE_IN_WITH_A_BUTTON, { ...nobodyIsNamed, ...isOffered(offered) }).result.state, "pass");
  });
}

test("should not ask how the act is offered when a part works out the answer", () => {
  // when
  const { askedStepNames } = runTheChain(CHECK_ID, TRADE_IN_WITH_A_BUTTON, { ...isWorkedOutBy("Trade-in service"), ...deciderIs("a part that holds business rules") });

  // then
  assert.deepEqual(askedStepNames, ["whoWorksOutTheAnswer", "whatTheDeciderIs"]);
});

test("should pass when a screen only shows the answer of a business rule", () => {
  // when
  const { result } = runTheChain(CHECK_ID, TRADE_IN, { ...isOnlyUsedBy("Trade-in form"), ...deciderIs("a screen"), ...settle("a business rule") });

  // then
  assert.equal(result.state, "pass");
});

test("should show the named decider to the second question when the source gives none", () => {
  // when
  const { messageByStepNameMap } = runTheChain(CHECK_ID, TRADE_IN, { ...isWorkedOutBy("Trade-in form"), ...deciderIs("a person") });

  // then
  assert.match(messageByStepNameMap.whatTheDeciderIs, /^Who: Trade-in form$/m);
});

test("should show the named decider with no article when the answer gives one", () => {
  // when
  const { messageByStepNameMap } = runTheChain(CHECK_ID, TRADE_IN, { ...isWorkedOutBy("The Trade-in form"), ...deciderIs("a person") });

  // then
  assert.match(messageByStepNameMap.whatTheDeciderIs, /^Who: Trade-in form$/m);
});

test("should find the rule without asking who decides when the source gives the decider", () => {
  // when
  const { result, askedStepNames } = runTheChain(CHECK_ID, TRADE_IN_WITH_A_DECIDER, { ...deciderIs("a screen"), ...settle("a business rule") });

  // then
  assert.equal(result.state, "fail");
  assert.deepEqual(askedStepNames, ["whatTheDeciderIs", "whatTheDecisionSettles"]);
});

for (const [missingStep, fields, answers] of [
  ["whoWorksOutTheAnswer", TRADE_IN, {}],
  ["whatTheDeciderIs", TRADE_IN, isWorkedOutBy("Trade-in form")],
  ["whatTheDeciderIs", TRADE_IN_WITH_A_DECIDER, {}],
  ["whatTheDecisionSettles", TRADE_IN, { ...isWorkedOutBy("Trade-in form"), ...deciderIs("a screen") }],
]) {
  test(`should not judge when the answer of ${missingStep} is missing and the source gives ${fields.decider ?? "no decider"}`, () => {
    // when
    const { result } = runTheChain(CHECK_ID, fields, answers);

    // then
    assert.equal(result.state, "not judged");
    assert.deepEqual(result.unansweredSteps, [missingStep]);
  });
}

for (const [missingSteps, answers] of [
  ["every question", {}],
  ["whoWorksOutTheAnswer", { ...deciderIs("a screen"), ...settle("a business rule") }],
  ["whatTheDeciderIs", { ...isWorkedOutBy("Trade-in form"), ...settle("a business rule") }],
  ["whatTheDecisionSettles", { ...isWorkedOutBy("Trade-in form"), ...deciderIs("a screen") }],
]) {
  test(`should decide no finding when the answer of ${missingSteps} is missing`, () => {
    // when
    const decision = decideWithTheAnswers(CHECK_ID, TRADE_IN, answers);

    // then
    assert.equal(decision, undefined);
  });
}
