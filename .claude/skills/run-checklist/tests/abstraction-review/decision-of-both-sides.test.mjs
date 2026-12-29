import test from "node:test";
import assert from "node:assert/strict";
import { readShippedChecks } from "./planFixture.mjs";
import {
  SHIPPING_DECISION_FIELDS,
  createDeciders,
  createFinderOfTheAgreeingSide,
  createHolding,
  createOtherSide,
  createPlaces,
  createSameDecision,
} from "./shippingDecisionFixture.mjs";

const DECISION_IN_SEVERAL_PLACES = (await readShippedChecks()).find(check => check.id === "IM/decisionInSeveralPlaces");

const CONTRADICTION = Object.freeze(createSameDecision({ 2: "contradicts" }));

const REPETITION = Object.freeze({ ...createSameDecision({ 2: "repeats" }), whoDecidesIt: createDeciders("Cart", { 2: "Basket page" }) });

const decideWithTheOtherSide = (answers, answersOfTheOtherSide) => DECISION_IN_SEVERAL_PLACES.decide(answers, SHIPPING_DECISION_FIELDS, () => createOtherSide(answersOfTheOtherSide));

for (const [condition, answers, answersOfTheOtherSide] of [
  ["the other side says neither", CONTRADICTION, createSameDecision({ 1: "neither" })],
  ["the other side names no place", CONTRADICTION, { whereElseItIsDecided: { samePoint: [] } }],
  ["the other side repeats what this side contradicts", CONTRADICTION, createSameDecision({ 1: "repeats" })],
  ["the other side contradicts what this side repeats", REPETITION, createSameDecision({ 1: "contradicts" })],
  ["the other side says that both can hold", CONTRADICTION, { ...createSameDecision({ 1: "contradicts" }), whetherBothCanHold: createHolding({ 1: true }) }],
  ["this side says that both can hold", { ...CONTRADICTION, whetherBothCanHold: createHolding({ 2: true }) }, createSameDecision({ 1: "contradicts" })],
  ["this side gives no word on whether both can hold", { ...CONTRADICTION, whetherBothCanHold: createHolding({}) }, createSameDecision({ 1: "contradicts" })],
  ["the other side tells of today and this side tells a rule", REPETITION, { ...createSameDecision({ 1: "repeats" }), whatItTells: { tells: "today" } }],
]) {
  test(`should pass when ${condition}`, () => {
    // when
    const decision = decideWithTheOtherSide(answers, answersOfTheOtherSide);

    // then
    assert.equal(decision, undefined);
  });
}

for (const [tells, isCompared] of [["rule", true], ["today", true], ["option", false], ["event", false], ["once", false]]) {
  test(`should ${isCompared ? "find" : "pass"} 2 decisions that contradict each other when both tell ${tells}`, () => {
    // given
    const whatItTells = { tells };

    // when
    const finding = decideWithTheOtherSide({ ...CONTRADICTION, whatItTells }, { ...createSameDecision({ 1: "contradicts" }), whatItTells });

    // then
    assert.deepEqual(finding?.cites, isCompared ? { decision: [1], otherDecisions: [2] } : undefined);
  });
}

const createAnswersWithout = (answers, stepName) => Object.fromEntries(Object.entries(answers).filter(([name]) => name !== stepName));

for (const [stepName, answers, verdict] of [
  ["whereElseItIsDecided", CONTRADICTION, "contradicts"],
  ["repeatsOrContradicts", CONTRADICTION, "contradicts"],
  ["whatItTells", REPETITION, "repeats"],
  ["whetherBothCanHold", CONTRADICTION, "contradicts"],
]) {
  test(`should name the other decision as unanswered when its answer of ${stepName} is missing`, () => {
    // given
    const otherSide = { ...createOtherSide(createAnswersWithout(createSameDecision({ 1: verdict }), stepName)), unansweredStepNames: [stepName] };

    // when
    const decision = DECISION_IN_SEVERAL_PLACES.decide(answers, SHIPPING_DECISION_FIELDS, () => otherSide);

    // then
    assert.deepEqual(decision, { unansweredAbstractionIds: ["design:/checkout/delivery-cost"] });
  });
}

test("should pass when the other side already says neither and a later answer of it is missing", () => {
  // given
  const otherSide = { ...createOtherSide(createAnswersWithout(createSameDecision({ 1: "neither" }), "whatItTells")), unansweredStepNames: ["whatItTells"] };

  // when
  const decision = DECISION_IN_SEVERAL_PLACES.decide(CONTRADICTION, SHIPPING_DECISION_FIELDS, () => otherSide);

  // then
  assert.equal(decision, undefined);
});

test("should cite only the place that both sides confirm when 2 places contradict the decision", () => {
  // given
  const [confirming, silent] = SHIPPING_DECISION_FIELDS.otherDecisions;
  const answers = createSameDecision({ 1: "contradicts", 2: "contradicts" });
  const otherSideByIdMap = new Map([
    [confirming.abstractionId, createOtherSide(createSameDecision({ 1: "contradicts" }))],
    [silent.abstractionId, createOtherSide(createSameDecision({ 1: "neither" }))],
  ]);

  // when
  const finding = DECISION_IN_SEVERAL_PLACES.decide(answers, SHIPPING_DECISION_FIELDS, abstractionId => otherSideByIdMap.get(abstractionId));

  // then
  assert.deepEqual(finding.cites, { decision: [1], otherDecisions: [1] });
});

test("should count the verdict of this side alone when the other decision is no part of the run", () => {
  // when
  const finding = DECISION_IN_SEVERAL_PLACES.decide(CONTRADICTION, SHIPPING_DECISION_FIELDS, () => undefined);

  // then
  assert.deepEqual(finding.cites, { decision: [1], otherDecisions: [2] });
});

for (const [condition, whatItGivesForEachTest] of [
  ["the decision gives the same result for the case", { checks: [{ check: 1, byDecision: "pays the delivery", isAnotherResult: false }] }],
  ["the second answer calls only another check different", { checks: [{ check: 2, byDecision: "pays the delivery", isAnotherResult: true }] }],
]) {
  test(`should pass a check with another answer when ${condition}`, () => {
    // when
    const finding = DECISION_IN_SEVERAL_PLACES.decide({ whichTestsContradictIt: { differing: [1] }, whatItGivesForEachTest }, SHIPPING_DECISION_FIELDS);

    // then
    assert.equal(finding, undefined);
  });
}

const VERDICTS_OF_2_PLACES = Object.freeze({ 1: "repeats", 2: "contradicts" });

for (const [stepName, shownPlaces] of [["whetherBothCanHold", [2]], ["whoDecidesIt", [1]]]) {
  test(`should show ${stepName} only the places with its verdict when 1 place repeats and 1 contradicts`, () => {
    // when
    const shownNumbers = DECISION_IN_SEVERAL_PLACES.steps[stepName].shownOtherDecisions(createSameDecision(VERDICTS_OF_2_PLACES));

    // then
    assert.deepEqual(shownNumbers, shownPlaces);
  });
}

test("should show the second look at the checks only the checks that the first answer calls different", () => {
  // when
  const shownNumbers = DECISION_IN_SEVERAL_PLACES.steps.whatItGivesForEachTest.shownCheckingTexts({ whichTestsContradictIt: { differing: [2] } });

  // then
  assert.deepEqual(shownNumbers, [2]);
});

for (const [condition, answers, expectedStepNames] of [
  ["1 place repeats and 1 contradicts", createSameDecision(VERDICTS_OF_2_PLACES), ["whatItTells", "whetherBothCanHold", "whoDecidesIt"]],
  ["the only place repeats", createSameDecision({ 2: "repeats" }), ["whatItTells", "whoDecidesIt"]],
  ["the only place contradicts", createSameDecision({ 2: "contradicts" }), ["whatItTells", "whetherBothCanHold"]],
  ["the only place does neither", createSameDecision({ 2: "neither" }), []],
  ["1 check differs", { whichTestsContradictIt: { differing: [1] } }, ["whatItGivesForEachTest"]],
  ["no check differs", { whichTestsContradictIt: { differing: [] } }, []],
]) {
  test(`should ask ${expectedStepNames.join() || "no later step"} when ${condition}`, () => {
    // when
    const askedStepNames = ["whatItTells", "whetherBothCanHold", "whoDecidesIt", "whatItGivesForEachTest"].filter(stepName => DECISION_IN_SEVERAL_PLACES.steps[stepName].when(answers));

    // then
    assert.deepEqual(askedStepNames, expectedStepNames);
  });
}

test("should pass when both sides agree on a place that the first question of this side did not find", () => {
  // given
  const answers = { ...CONTRADICTION, whereElseItIsDecided: { samePoint: [1] }, repeatsOrContradicts: createPlaces({ 2: "contradicts" }) };

  // when
  const finding = DECISION_IN_SEVERAL_PLACES.decide(answers, SHIPPING_DECISION_FIELDS, createFinderOfTheAgreeingSide(answers));

  // then
  assert.equal(finding, undefined);
});
