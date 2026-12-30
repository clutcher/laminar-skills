import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createAbstractionsFile, createChange, createRelation, createStatedText, withTheEnrichments } from "./abstractionsFixture.mjs";
import {
  CHECKOUT_ID,
  COUPON_RULE_ID,
  DISCOUNT_ID,
  NO_NARROWINGS,
  ORDER_ID,
  PARTY_ORDER_ID,
  PRICING_ID,
  SHIPPING_RULE_ID,
  createNarrowing,
  createOrder,
  createPartyFile,
  createRule,
  createShopFile,
  createWritesRelation,
} from "./matchFixture.mjs";
import { ASK_SCRIPTS_FOLDER, createAnswerBook, createPlanFilter, readChecksOfTheSetup } from "./planFixture.mjs";
import { CHECKS_OF_THE_COGNITIVE_FAILURES } from "./resultsFixture.mjs";
import { createTextsThatCheckARule } from "../../../../../plugins/laminar/skills/review/scripts/enrichments/declarations/TextsThatCheckARule.mjs";

const { StepState, NotCheckedCause, matchChecksToAbstractions, listStepsOfThePair, createCallsOfTheStage, countCallsByStage } = await import("./handBuiltFilesFixture.mjs");

const findShippedCheck = checkId => CHECKS_OF_THE_COGNITIVE_FAILURES.find(({ id }) => id === checkId);

const DECISION_IN_SEVERAL_PLACES = findShippedCheck("IM/decisionInSeveralPlaces");

const CHANGE_IN_SEVERAL_PLACES = findShippedCheck("IM/changeInSeveralPlaces");

const MISLEADING_NAME = findShippedCheck("PF/misleadingName");

const DETAILS_AMONG_PARTS = findShippedCheck("UP/detailsAmongParts");

const listLabels = calls => calls.map(call => call.label);

const matchTheShop = (checks = CHECKS_OF_THE_COGNITIVE_FAILURES, filter = createPlanFilter({})) => matchChecksToAbstractions(createShopFile(), checks, NO_NARROWINGS, filter);

const listPairKeys = pairs => pairs.map(pair => `${pair.check.id} ${pair.target.ids[0]}`);

test("should pair each check only with the abstractions that hold what it needs", () => {
  // given
  const checks = CHECKS_OF_THE_COGNITIVE_FAILURES;

  // when
  const { pairs, unsent } = matchTheShop(checks);

  // then
  assert.deepEqual(listPairKeys(pairs), [
    `IM/decisionInSeveralPlaces ${COUPON_RULE_ID}`,
    `IM/decisionInSeveralPlaces ${SHIPPING_RULE_ID}`,
    `IM/changeInSeveralPlaces ${DISCOUNT_ID}`,
    `PF/misleadingName ${ORDER_ID}`,
    `PF/misleadingName ${DISCOUNT_ID}`,
  ]);
  const unsentOfPF1 = unsent.filter(pair => pair.checkId === "PF/misleadingName");
  assert.deepEqual(unsentOfPF1.map(pair => pair.target.ids[0]), [CHECKOUT_ID, PRICING_ID, COUPON_RULE_ID, SHIPPING_RULE_ID]);
  assert.ok(unsentOfPF1.every(pair => pair.notCheckedReason.cause === NotCheckedCause.LESS_THAN_THE_CHECK_NEEDS));
});

test("should leave a partial abstraction out of a check that asks only about a whole one", () => {
  // given
  const order = createOrder({ decision: createStatedText("1 order has 1 customer") });
  const change = createChange(ORDER_ID, "modified", createStatedText("adds a gift note"), { isStatedOnlyInPart: true });

  // when
  const { pairs, unsent } = matchChecksToAbstractions(createAbstractionsFile([order], [], [change]), CHECKS_OF_THE_COGNITIVE_FAILURES, NO_NARROWINGS);

  // then
  assert.deepEqual(listPairKeys(pairs), [`PF/misleadingName ${ORDER_ID}`]);
  assert.deepEqual(unsent.filter(pair => pair.notCheckedReason.cause === NotCheckedCause.STATED_ONLY_IN_PART).map(pair => pair.checkId), ["IM/decisionInSeveralPlaces", "PF/misplacedInnerPart", "UP/detailsAmongParts"]);
});

test("should keep only the chosen checks and the abstractions under the chosen prefix", () => {
  // given
  const filter = createPlanFilter({ checkIds: ["PF/misleadingName"], idPrefixes: [ORDER_ID] });

  // when
  const { pairs, unsent } = matchTheShop(CHECKS_OF_THE_COGNITIVE_FAILURES, filter);

  // then
  assert.deepEqual(listPairKeys(pairs), [`PF/misleadingName ${ORDER_ID}`, `PF/misleadingName ${DISCOUNT_ID}`]);
  assert.deepEqual(unsent, []);
});

test("should list the pair that a narrowing leaves out with its conventions file and line", () => {
  // given
  const narrowing = createNarrowing("PF/misleadingName", ORDER_ID);

  // when
  const { unsent } = matchChecksToAbstractions(createShopFile(), [MISLEADING_NAME], [narrowing]);

  // then
  assert.deepEqual(JSON.parse(JSON.stringify(unsent[0])), {
    checkId: "PF/misleadingName",
    target: { ids: [ORDER_ID] },
    notCheckedReason: { cause: NotCheckedCause.NARROWED_BY_THE_PROJECT, narrowedAt: { text: narrowing.line, place: { source: narrowing.conventionsFile } } },
  });
});

test("should give a call of the first stage the label, the agent, the model, the schema and the fields", () => {
  // given
  const { pairs } = matchTheShop([MISLEADING_NAME]);

  // when
  const [call] = createCallsOfTheStage(pairs, () => undefined, 1);

  // then
  assert.equal(call.label, `PF1 ${ORDER_ID}`);
  assert.equal(call.agentType, "laminar:abstraction-review-pf1-what-the-name-predicts");
  assert.deepEqual([call.model, call.effort], ["haiku", "low"]);
  assert.deepEqual(call.createSchema().required, ["prediction"]);
  assert.equal(call.answerForm, MISLEADING_NAME.steps.whatTheNamePredicts.answer);
  assert.equal(call.shownFields.name, "Order");
});

test("should ask the second step only about the decisions whose point another place settles too", () => {
  // given
  const { pairs } = matchTheShop([DECISION_IN_SEVERAL_PLACES]);
  const book = createAnswerBook();
  book.answerTheCalls(createCallsOfTheStage(pairs, book.findAnswerByHash, 1), call => ({ samePoint: call.label.endsWith(COUPON_RULE_ID) ? [1] : [] }));

  // when
  const calls = createCallsOfTheStage(pairs, book.findAnswerByHash, 2);
  const pairOfTheShippingRule = pairs.find(pair => pair.fields.abstractionId === SHIPPING_RULE_ID);
  const stepOfTheShippingRule = listStepsOfThePair(pairOfTheShippingRule, book.findAnswerByHash).get("repeatsOrContradicts");

  // then
  assert.deepEqual(listLabels(calls), [`IM3 ${COUPON_RULE_ID}`]);
  assert.equal(stepOfTheShippingRule.state, StepState.NOT_ASKED);
  assert.deepEqual(stepOfTheShippingRule.answersRead, { whereElseItIsDecided: { samePoint: [] } });
});

test("should leave a later step unanswered and without calls when the step it sees has no answer", () => {
  // given
  const { pairs } = matchTheShop([MISLEADING_NAME]);

  // when
  const stepByNameMap = listStepsOfThePair(pairs[0], () => undefined);

  // then
  assert.deepEqual([...stepByNameMap.values()].map(step => [step.state, step.calls.length]), [
    [StepState.UNANSWERED, 1],
    [StepState.UNANSWERED, 0],
    [StepState.UNANSWERED, 0],
    [StepState.UNANSWERED, 0],
  ]);
});

test("should share 1 call between 2 checks that ask the same question", () => {
  // given
  const sameQuestions = { ...MISLEADING_NAME, id: "PF/misleadingTitle" };
  const { pairs } = matchTheShop([MISLEADING_NAME, sameQuestions]);

  // when
  const calls = createCallsOfTheStage(pairs, () => undefined, 1);

  // then
  assert.equal(pairs.length, 4);
  assert.deepEqual(listLabels(calls), [`PF1 ${ORDER_ID}`, `PF1 ${DISCOUNT_ID}`]);
});

test("should ask 2 questions of 2 agents", () => {
  // given
  const { pairs } = matchChecksToAbstractions(createPartyFile(), [DETAILS_AMONG_PARTS], NO_NARROWINGS);

  // when
  const [, directPart, place] = createCallsOfTheStage(pairs, () => undefined, 1);

  // then
  assert.deepEqual([directPart.agentType, place.agentType], ["laminar:abstraction-review-up2-whether-each-is-a-direct-part", "laminar:abstraction-review-up3-where-each-belongs"]);
});

test("should change the hash of the calls of 1 question alone when the agent of that question changes", () => {
  // given
  const { innerAbstractionsWhetherEachIsADirectPart } = DETAILS_AMONG_PARTS.steps;
  const changedQuestion = { ...innerAbstractionsWhetherEachIsADirectPart, agentText: `${innerAbstractionsWhetherEachIsADirectPart.agentText}Another sentence.\n` };
  const changedCheck = { ...DETAILS_AMONG_PARTS, steps: { ...DETAILS_AMONG_PARTS.steps, innerAbstractionsWhetherEachIsADirectPart: changedQuestion } };
  const listHashes = check => createCallsOfTheStage(matchChecksToAbstractions(createPartyFile(), [check], NO_NARROWINGS).pairs, () => undefined, 1).map(call => call.callHash);

  // when
  const hashes = listHashes(DETAILS_AMONG_PARTS);
  const changedHashes = listHashes(changedCheck);

  // then
  assert.deepEqual(hashes.map((callHash, index) => callHash === changedHashes[index]), [true, false, true, true, true, true]);
});

test("should count the calls of every stage by model before any call is asked", () => {
  // given
  const { pairs } = matchTheShop();

  // when
  const callCounts = countCallsByStage(pairs);

  // then
  assert.deepEqual(callCounts, [
    { stage: 1, callCountByModelMap: { haiku: 5 } },
    { stage: 2, callCountByModelMap: { haiku: 6 } },
    { stage: 3, callCountByModelMap: { haiku: 11 } },
    { stage: 4, callCountByModelMap: {} },
  ]);
});

const OWNERSHIP_OF_THE_PRICING = createRelation({ kind: "owns", fromId: PRICING_ID, toId: DISCOUNT_ID, text: "the pricing keeps the discount" });

const OWNERSHIP_OF_THE_COUPON_RULE = createRelation({ kind: "owns", fromId: COUPON_RULE_ID, toId: DISCOUNT_ID, text: "the coupon rule keeps the discount" });

const createOwnershipOfTheCheckout = fromId => createRelation({ kind: "owns", fromId, toId: CHECKOUT_ID, text: "the checkout belongs to it" });

for (const [writerCondition, writerIds, ownerships, expectedLabels] of [
  ["the only writer is not the stated owner", [CHECKOUT_ID], [OWNERSHIP_OF_THE_PRICING], [`IM9 ${DISCOUNT_ID}`, `IM10 ${DISCOUNT_ID}`]],
  ["another writer stands beside the stated owner", [CHECKOUT_ID, PRICING_ID], [OWNERSHIP_OF_THE_PRICING], [`IM9 ${DISCOUNT_ID}`, `IM10 ${DISCOUNT_ID}`]],
  ["the only writer is the stated owner", [PRICING_ID], [OWNERSHIP_OF_THE_PRICING], []],
  ["the only writer has no stated owner", [CHECKOUT_ID], [], []],
  ["the only writer belongs to the stated owner", [CHECKOUT_ID], [OWNERSHIP_OF_THE_PRICING, createOwnershipOfTheCheckout(PRICING_ID)], []],
  ["the only writer belongs to another abstraction", [CHECKOUT_ID], [OWNERSHIP_OF_THE_PRICING, createOwnershipOfTheCheckout(COUPON_RULE_ID)], [`IM9 ${DISCOUNT_ID}`, `IM10 ${DISCOUNT_ID}`]],
  ["1 writer has 2 stated owners", [CHECKOUT_ID], [OWNERSHIP_OF_THE_PRICING, OWNERSHIP_OF_THE_COUPON_RULE], []],
  ["2 writers have 2 stated owners", [CHECKOUT_ID, PRICING_ID], [OWNERSHIP_OF_THE_PRICING, OWNERSHIP_OF_THE_COUPON_RULE], []],
]) {
  test(`should plan ${expectedLabels.length} call(s) of IM/changeInSeveralPlaces in the first stage when ${writerCondition}`, () => {
    // given
    const relations = [...writerIds.map((writerId, index) => createWritesRelation(writerId, DISCOUNT_ID, 12 + index)), ...ownerships];
    const { pairs } = matchChecksToAbstractions({ ...createShopFile(), relations }, [CHANGE_IN_SEVERAL_PLACES], NO_NARROWINGS);

    // when
    const calls = createCallsOfTheStage(pairs, () => undefined, 1);
    const callCounts = countCallsByStage(pairs).map(({ callCountByModelMap }) => callCountByModelMap.haiku ?? 0);

    // then
    assert.deepEqual(listLabels(calls), expectedLabels);
    assert.deepEqual(callCounts, [expectedLabels.length, expectedLabels.length === 0 ? 0 : 1, 0, 0]);
  });
}

for (const [mark, namedByAStandard, expectedReason] of [["with", true, NotCheckedCause.NAMED_BY_A_STANDARD], ["without", undefined, undefined]]) {
  test(`should ${namedByAStandard ? "not ask" : "ask"} PF/misleadingName about a name ${mark} the mark of a standard`, () => {
    // given
    const abstractionsFile = createAbstractionsFile([createOrder({ name: "200", ...(namedByAStandard && { naming: { isGivenByAStandard: true } }) })]);

    // when
    const { pairs, unsent } = matchChecksToAbstractions(abstractionsFile, [MISLEADING_NAME], NO_NARROWINGS);

    // then
    assert.equal(pairs.length, namedByAStandard ? 0 : 1);
    assert.equal(unsent[0]?.notCheckedReason.cause, expectedReason);
  });
}

for (const [name, isAnId] of [["R-12", true], ["REQ 7", true], ["KM3", true], ["Order 12", false], ["ORDER", false], ["ORDERS-12", false], ["R-12 refund", false]]) {
  test(`should ${isAnId ? "not ask" : "ask"} PF/misleadingName about the name ${name}`, () => {
    // when
    const { pairs, unsent } = matchChecksToAbstractions(createAbstractionsFile([createOrder({ name })]), [MISLEADING_NAME], NO_NARROWINGS);

    // then
    assert.equal(pairs.length, isAnId ? 0 : 1);
    assert.equal(unsent[0]?.notCheckedReason.cause, isAnId ? NotCheckedCause.NAMED_BY_AN_ID : undefined);
  });
}

test("should still ask UP/detailsAmongParts about a name that a standard gives", () => {
  // given
  const { abstractions, ...file } = createPartyFile();
  const abstractionsFile = { ...file, abstractions: abstractions.map(abstraction => ({ ...abstraction, naming: { isGivenByAStandard: true } })) };

  // when
  const { pairs } = matchChecksToAbstractions(abstractionsFile, [DETAILS_AMONG_PARTS], NO_NARROWINGS);

  // then
  assert.deepEqual(listPairKeys(pairs), [`UP/detailsAmongParts ${PARTY_ORDER_ID}`]);
});

test("should ask all 6 questions on a list at once when the check starts", () => {
  // given
  const { pairs } = matchChecksToAbstractions(createPartyFile(), [DETAILS_AMONG_PARTS], NO_NARROWINGS);

  // when
  const calls = createCallsOfTheStage(pairs, () => undefined, 1);

  // then
  assert.deepEqual(listLabels(calls), ["UP1", "UP2", "UP3", "UP4", "UP5", "UP20"].map(questionId => `${questionId} ${PARTY_ORDER_ID}`));
});

for (const [condition, scale, expectedCallCount] of [
  ["the step names the scale of the abstraction", ["class", "method"], 1],
  ["the step names another scale", ["method"], 0],
  ["the step names no scale", undefined, 1],
]) {
  test(`should ask a step of a class ${expectedCallCount} time(s) when ${condition}`, () => {
    // given
    const [stepName, step] = Object.entries(MISLEADING_NAME.steps)[0];
    const check = { ...MISLEADING_NAME, steps: { [stepName]: { ...step, scale } } };
    const { pairs } = matchChecksToAbstractions(createAbstractionsFile([createOrder({ scale: "class", innerAbstractionIds: [] })]), [check], NO_NARROWINGS);

    // when
    const calls = createCallsOfTheStage(pairs, () => undefined, 1);

    // then
    assert.equal(calls.length, expectedCallCount);
    assert.equal(countCallsByStage(pairs)[0].callCountByModelMap.haiku ?? 0, expectedCallCount);
  });
}

test("should ask PF/misleadingName as 1 question with the statements in its only stage", async () => {
  // given
  const checks = await readChecksOfTheSetup("setup-pf-as-1-question");

  // when
  const { pairs } = matchTheShop(checks);
  const calls = createCallsOfTheStage(pairs, () => undefined, 1);

  // then
  assert.deepEqual(listLabels(calls), [`PF1 ${ORDER_ID}`, `PF1 ${DISCOUNT_ID}`]);
  assert.ok(calls[0].message.includes("Statements:\n1. 1 order of a customer"));
});

const createFileWithACheck = () => withTheEnrichments(
  createAbstractionsFile([createRule(COUPON_RULE_ID, "Coupon rule", 20, "a coupon is an amount")]),
  createTextsThatCheckARule([createStatedText("a coupon of 5 takes 5 off")]),
);

test("should ask only about the checking texts when no other place states a decision", () => {
  // given
  const { pairs } = matchChecksToAbstractions(createFileWithACheck(), [DECISION_IN_SEVERAL_PLACES], NO_NARROWINGS);

  // when
  const calls = createCallsOfTheStage(pairs, () => undefined, 1);

  // then
  assert.deepEqual(listLabels(calls), [`IM2 ${COUPON_RULE_ID}`]);
  assert.ok(calls[0].message.includes("Checking texts:\nHeading path: Delivery Service\n1. a coupon of 5 takes 5 off"), calls[0].message);
  assert.deepEqual(countCallsByStage(pairs).map(({ callCountByModelMap }) => callCountByModelMap), [{ haiku: 1 }, { haiku: 2 }, {}]);
});

test("should ask no call when 1 decision stands alone and the text holds no check", () => {
  // given
  const abstractionsFile = createAbstractionsFile([createRule(COUPON_RULE_ID, "Coupon rule", 20, "a coupon is an amount")]);

  // when
  const { pairs } = matchChecksToAbstractions(abstractionsFile, [DECISION_IN_SEVERAL_PLACES], NO_NARROWINGS);
  const stepByNameMap = listStepsOfThePair(pairs[0], () => undefined);

  // then
  assert.deepEqual([...new Set([...stepByNameMap.values()].map(step => step.state))], [StepState.NOT_ASKED]);
});
