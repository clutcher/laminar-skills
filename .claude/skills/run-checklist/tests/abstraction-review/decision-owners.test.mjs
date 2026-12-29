import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createAbstraction, createAbstractionsFile, createPlace, createRelation, createStatedText, withTheEnrichments } from "./abstractionsFixture.mjs";
import { createRule } from "./matchFixture.mjs";
import { ASK_SCRIPTS_FOLDER, createAnswerBook, readShippedChecks } from "./planFixture.mjs";
import { createComparison } from "./resultsFixture.mjs";
import { createTextsThatCheckARule } from "../../../../../plugins/laminar/skills/review/scripts/enrichments/declarations/TextsThatCheckARule.mjs";

const { createAnswerByStepNameMap, createCallsOfTheStage, createFinderOfTheOtherSide, listStepsOfThePair, matchChecksToAbstractions } = await import("./handBuiltFilesFixture.mjs");

const DECISION_IN_SEVERAL_PLACES = (await readShippedChecks()).find(check => check.id === "IM/decisionInSeveralPlaces");

const LAST_STAGE = 3;

const RULE_ID = "design:/shipping-rule";

const CHECKOUT_ID = "design:/checkout";

const CALCULATOR_ID = "design:/checkout/shipping-calculator";

const COST_ID = "design:/shipping-cost";

const createThing = (id, name, overrides) => createAbstraction({ id, name, ...overrides });

const createActingRelation = fromId => createRelation({ kind: "writes", fromId, toId: COST_ID, place: createPlace(5), text: "works out the shipping cost" });

function createShopFile({ things, rules, checkingTexts = [] }) {
  const actingIds = things.map(thing => thing.id);
  const abstractions = [...rules, ...things, createThing(COST_ID, "Shipping cost")];
  return withTheEnrichments(createAbstractionsFile(abstractions, actingIds.map(createActingRelation)), createTextsThatCheckARule(checkingTexts));
}

function decideOnTheRule(file, createAnswerOfTheQuestion) {
  const { pairs } = matchChecksToAbstractions(file, [DECISION_IN_SEVERAL_PLACES], []);
  const book = createAnswerBook();
  const createAnswer = call => createAnswerOfTheQuestion[call.label.split(" ")[0]](call);
  for (let stage = 1; stage <= LAST_STAGE; stage += 1) {
    book.answerTheCalls(createCallsOfTheStage(pairs, book.findAnswerByHash, stage), createAnswer);
  }
  const pair = pairs.find(each => each.target.ids[0] === RULE_ID);
  const answers = createAnswerByStepNameMap(listStepsOfThePair(pair, book.findAnswerByHash));
  return DECISION_IN_SEVERAL_PLACES.decide(answers, pair.fields, createFinderOfTheOtherSide(pair, book.findAnswerByHash));
}

const createDecider = name => ({ isNamed: name !== undefined, who: name ?? "" });

const createCheckedFile = () => createShopFile({
  things: [],
  rules: [createRule(RULE_ID, "Shipping rule", 3, "an order above 50 euros ships free")],
  checkingTexts: [createStatedText("an order of 55 euros pays shipping", createPlace(9))],
});

const createAnswersOfTheCheck = tells => ({
  IM2: () => ({ differing: [1] }),
  IM4: () => ({ checks: [{ check: 1, byDecision: "ships free", isAnotherResult: true }] }),
  IM5: () => ({ tells }),
});

test("should pass a check with another result when the decision tells how it is today", () => {
  // when
  const decision = decideOnTheRule(createCheckedFile(), createAnswersOfTheCheck("today"));

  // then
  assert.equal(decision, undefined);
});

test("should find a check with another result when the decision is a rule in force", () => {
  // when
  const decision = decideOnTheRule(createCheckedFile(), createAnswersOfTheCheck("rule"));

  // then
  assert.deepEqual(decision.cites, { decision: [1], checkingTexts: [1] });
});

const createAnswersOfTheRepeat = (here, elsewhere) => ({
  IM1: () => ({ samePoint: [1] }),
  IM3: () => createComparison([1], "repeats"),
  IM5: () => ({ tells: "rule" }),
  IM7: call => (call.shownFields.abstractionId === RULE_ID
    ? { here: [createDecider(here)], elsewhere: [{ place: 1, ...createDecider(elsewhere) }] }
    : { here: [createDecider(elsewhere)], elsewhere: [{ place: 1, ...createDecider(here) }] }),
});

const createRepeatingFile = things => createShopFile({
  things,
  rules: [
    createRule(RULE_ID, "Shipping rule", 3, "it works out free shipping"),
    createRule("design:/checking-rule", "Checking rule", 7, "it checks free shipping"),
  ],
});

const createPartOfTheCheckout = (id, name) => createThing(id, name, { enclosingAbstractionId: CHECKOUT_ID });

const createCheckout = partIds => createThing(CHECKOUT_ID, "Checkout", { innerAbstractionIds: partIds });

test("should pass when the deciders are a whole and its part", () => {
  // given
  const file = createRepeatingFile([createCheckout([CALCULATOR_ID]), createPartOfTheCheckout(CALCULATOR_ID, "Shipping calculator")]);

  // when
  const decision = decideOnTheRule(file, createAnswersOfTheRepeat("Checkout", "the shipping calculator"));

  // then
  assert.equal(decision, undefined);
});

test("should still find 2 deciders when they are 2 parts of 1 whole", () => {
  // given
  const tillId = "design:/checkout/till";
  const file = createRepeatingFile([createCheckout([CALCULATOR_ID, tillId]), createPartOfTheCheckout(CALCULATOR_ID, "Shipping calculator"), createPartOfTheCheckout(tillId, "Till")]);

  // when
  const decision = decideOnTheRule(file, createAnswersOfTheRepeat("Till", "Shipping calculator"));

  // then
  assert.match(decision.why, /^Till and Shipping calculator each decide on their own /);
});

const createSentenceFile = () => createShopFile({
  things: [createThing("design:/basket-page", "Basket page"), createThing(CHECKOUT_ID, "Checkout")],
  rules: [createRule(RULE_ID, "Shipping rule", 3, "The basket page and the checkout each work out the shipping cost")],
});

const createAnswersOfTheSentence = tells => ({
  IM5: () => ({ tells }),
  IM7: () => ({ here: [createDecider("basket page"), createDecider("checkout")] }),
});

test("should find 2 deciders when 1 sentence names both and no other decision repeats it", () => {
  // when
  const decision = decideOnTheRule(createSentenceFile(), createAnswersOfTheSentence("rule"));

  // then
  assert.deepEqual(decision, {
    why: "basket page and checkout each decide on their own what this rule says: \"The basket page and the checkout each work out the shipping cost\". A change of 1 leaves the others as they are.",
    cites: { decision: [1] },
    shown: { rank: 1 },
  });
});

test("should pass 2 deciders of 1 sentence when the sentence only compares a choice", () => {
  // when
  const decision = decideOnTheRule(createSentenceFile(), createAnswersOfTheSentence("option"));

  // then
  assert.equal(decision, undefined);
});

test("should ask nothing about the deciders of 1 sentence when it names 1 thing that acts", () => {
  // given
  const file = createShopFile({
    things: [createThing(CHECKOUT_ID, "Checkout")],
    rules: [createRule(RULE_ID, "Shipping rule", 3, "The checkout works out the shipping cost")],
  });

  // when
  const { pairs } = matchChecksToAbstractions(file, [DECISION_IN_SEVERAL_PLACES], []);
  const calls = createCallsOfTheStage(pairs, createAnswerBook().findAnswerByHash, 1);

  // then
  assert.deepEqual(calls, []);
});
