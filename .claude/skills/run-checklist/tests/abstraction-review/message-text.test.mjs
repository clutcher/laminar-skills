import test from "node:test";
import { createAbstractionsFile } from "./abstractionsFixture.mjs";
import assert from "node:assert/strict";
import path from "node:path";
import { createPlace, createRelation, createStatedText, withTheEnrichments, listRecords } from "./abstractionsFixture.mjs";
import { CHECKOUT_ID, COUPON_RULE_ID, DISCOUNT_ID, PARTY_ORDER_ID, PRICING_ID, createPartyFile, createRule, createShopFile } from "./matchFixture.mjs";
import { ASK_SCRIPTS_FOLDER, readShippedChecks } from "./planFixture.mjs";
import { createTextsThatCheckARule } from "../../../../../plugins/laminar/skills/review/scripts/enrichments/declarations/TextsThatCheckARule.mjs";

const { listAbstractionFields } = await import("./handBuiltFilesFixture.mjs");
const { formatMessage } = await import(path.join(ASK_SCRIPTS_FOLDER, "MessageText.mjs"));

const SHIPPED_CHECKS = await readShippedChecks();

const findShippedCheck = checkId => SHIPPED_CHECKS.find(({ id }) => id === checkId);

const DECISION_IN_SEVERAL_PLACES = findShippedCheck("IM/decisionInSeveralPlaces");

const CHANGE_IN_SEVERAL_PLACES = findShippedCheck("IM/changeInSeveralPlaces");

const MISLEADING_NAME = findShippedCheck("PF/misleadingName");

const createMessageOfTheStep = (check, stepName, abstractionsFile, abstractionId, answers = {}) =>
  formatMessage(check.steps[stepName], listAbstractionFields(abstractionsFile, abstractionId), answers, check.steps);

const createExpectedMessage = textLines => `${textLines.join("\n")}\n`;

test("should start the message with the first field and hold no question and no heading", () => {
  // given
  const [questionLine] = MISLEADING_NAME.steps.whatTheNamePredicts.questionText.split("\n");

  // when
  const message = createMessageOfTheStep(MISLEADING_NAME, "whatTheNamePredicts", createShopFile(), DISCOUNT_ID);

  // then
  assert.ok(message.startsWith("Source word: "));
  assert.ok(!message.includes(questionLine) && !message.includes("## "));
});

test("should show the first step of PF/misleadingName only the source word and the 2 names when the field states internals", () => {
  // given
  const abstractionsFile = createShopFile();

  // when
  const message = createMessageOfTheStep(MISLEADING_NAME, "whatTheNamePredicts", abstractionsFile, DISCOUNT_ID);

  // then
  assert.equal(message, createExpectedMessage(["Source word: field", "Name: discountValue", "Enclosing abstraction: Order"]));
});

test("should print the answer of the first step and the numbered statements in the second step of PF/misleadingName", () => {
  // given
  const answers = { whatTheNamePredicts: { prediction: "Holds the discount of an order." } };

  // when
  const message = createMessageOfTheStep(MISLEADING_NAME, "whatEachStatementDoes", createShopFile(), DISCOUNT_ID, answers);

  // then
  assert.equal(message, createExpectedMessage([
    "Name: discountValue",
    "Enclosing abstraction: Order",
    "Prediction: Holds the discount of an order.",
    "Statements:",
    "1. the percentage off the order total, or a fixed amount in cents when the coupon type is FIXED",
  ]));
});

test("should print the list of an answer below the inner abstractions when a later step sees it", () => {
  // given
  const check = { steps: {
    whichStandApart: { answer: { apart: { type: "list", item: { thing: { type: "text", words: 4 }, members: { type: "numbers", of: "innerAbstractions" } } } } },
    lastJudge: { sees: ["name", "innerAbstractions", "answers.whichStandApart.apart"] },
  } };
  const answers = { whichStandApart: { apart: [{ thing: "decoration", members: [3, 4] }] } };

  // when
  const message = createMessageOfTheStep(check, "lastJudge", createPartyFile(), PARTY_ORDER_ID, answers);

  // then
  assert.equal(message, createExpectedMessage([
    "Name: Party order",
    "Inner abstractions:",
    "1. Guest list",
    "2. Menu",
    "3. Balloon size",
    "4. Balloon colour",
    "Apart:",
    "thing: decoration | members: 3, 4",
  ]));
});

test("should print each writer with the text that states its write", () => {
  // given
  const abstractionsFile = createShopFile();

  // when
  const message = createMessageOfTheStep(CHANGE_IN_SEVERAL_PLACES, "whoWritesTheSameData", abstractionsFile, DISCOUNT_ID);

  // then
  assert.ok(message.includes(`Writers:\n1. Checkout service | stated as: the service sets the data of ${DISCOUNT_ID}\n2. Pricing service | stated as: `));
});

test("should print the calls of a writer on its line as asks", () => {
  // given
  const abstractionsFile = createShopFile();
  abstractionsFile.relations.push(createRelation({ fromId: CHECKOUT_ID, toId: PRICING_ID, text: "asks for the price" }));

  // when
  const message = createMessageOfTheStep(CHANGE_IN_SEVERAL_PLACES, "whoWritesTheSameData", abstractionsFile, DISCOUNT_ID);

  // then
  assert.ok(message.includes(`1. Checkout service | stated as: the service sets the data of ${DISCOUNT_ID} | asks: Pricing service: asks for the price\n2. Pricing service | stated as: `));
});

test("should leave out the label of a field that has no value", () => {
  // given
  const abstractionsFile = createShopFile();

  // when
  const message = createMessageOfTheStep(DECISION_IN_SEVERAL_PLACES, "whereElseItIsDecided", abstractionsFile, DISCOUNT_ID);

  // then
  assert.equal(message.includes("Decision:\n"), false);
  assert.equal(message.includes("\nDecision: "), false);
});

test("should print the heading path on its own line and a numbered line that starts with the decision when a decision has no path", () => {
  // given
  const decisionText = "a parcel ships within 2 days";
  const rule = { ...createRule("design:/parcel", decisionText, 24, decisionText) };
  const shopFile = createShopFile();
  const abstractionsFile = createAbstractionsFile([...listRecords(shopFile).filter(({ id }) => id === COUPON_RULE_ID), rule], shopFile.relations);

  // when
  const message = createMessageOfTheStep(DECISION_IN_SEVERAL_PLACES, "whereElseItIsDecided", abstractionsFile, COUPON_RULE_ID);

  // then
  assert.equal(message, createExpectedMessage([
    "Heading path: Delivery Service",
    "Path: Coupon rule",
    "Decision: a coupon of type FIXED is an amount in cents",
    "Other decisions:",
    "Heading path: Delivery Service",
    `1. decision: ${decisionText}`,
  ]));
});

test("should print each stated owner on a numbered line with what the text states of it", () => {
  // given
  const abstractionsFile = createShopFile();
  abstractionsFile.relations.push(createRelation({ kind: "owns", fromId: CHECKOUT_ID, toId: DISCOUNT_ID, text: "the checkout keeps the discount" }));

  // when
  const message = createMessageOfTheStep(CHANGE_IN_SEVERAL_PLACES, "whoChangesTheOwnedData", abstractionsFile, DISCOUNT_ID);

  // then
  assert.ok(message.endsWith("Owners:\n1. Checkout service | stated as: the checkout keeps the discount\n"));
});

test("should print each checking text on a numbered line", () => {
  // given
  const abstractionsFile = withTheEnrichments(createShopFile(), createTextsThatCheckARule([createStatedText("an order of 2 loaves gets 5 percent off", createPlace(20))]));

  // when
  const message = createMessageOfTheStep(DECISION_IN_SEVERAL_PLACES, "whichTestsContradictIt", abstractionsFile, DISCOUNT_ID);

  // then
  assert.ok(message.includes("Checking texts:\nHeading path: Delivery Service\n1. an order of 2 loaves gets 5 percent off\n"));
});

const createCheckUnder = (heading, text, line) => createStatedText(text, createPlace(line, line, heading));

test("should print a heading path once for the checking texts that follow each other under 1 heading", () => {
  // given
  const checkingTexts = [createCheckUnder("Bread", "2 loaves cost 5 euros", 20), createCheckUnder("Bread", "3 loaves cost 7 euros", 21), createCheckUnder("Cakes", "1 cake costs 9 euros", 25)];
  const abstractionsFile = withTheEnrichments(createShopFile(), createTextsThatCheckARule(checkingTexts));

  // when
  const message = createMessageOfTheStep(DECISION_IN_SEVERAL_PLACES, "whichTestsContradictIt", abstractionsFile, COUPON_RULE_ID);

  // then
  assert.ok(message.endsWith("Checking texts:\nHeading path: Bread\n1. 2 loaves cost 5 euros\n2. 3 loaves cost 7 euros\nHeading path: Cakes\n3. 1 cake costs 9 euros\n"), message);
});

test("should put a statement in quotes when it holds numbers of its own list", () => {
  // given
  const rule = createRule(COUPON_RULE_ID, "Lamp test", 20, "a lamp test");
  const internals = createStatedText("1: the lamp stays dark; 5: the lamp shines", createPlace(21));
  const abstractionsFile = { ...createShopFile(), abstractions: [{ ...rule, decision: undefined, internals, furtherStatements: [createStatedText("takes 5 minutes", createPlace(22))] }] };

  // when
  const message = createMessageOfTheStep(MISLEADING_NAME, "whatEachStatementDoes", abstractionsFile, COUPON_RULE_ID);

  // then
  assert.ok(message.includes('1. "1: the lamp stays dark; 5: the lamp shines"\n2. takes 5 minutes\n'), message);
});
