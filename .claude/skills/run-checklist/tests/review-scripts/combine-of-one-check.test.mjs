import test from "node:test";
import assert from "node:assert/strict";
import { answerTheReview } from "./answered-review-fixture.mjs";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";
import { removeScratchRepositories } from "./scratch-change.mjs";

const UNMATCHED_REASONS = {
  NO_POSSIBLE_FINDING: "no possible finding has this number",
  COMBINE_OF_ONE_POSSIBLE_FINDING: "the combine joins fewer than 2 possible findings of the item, so each stays on its own",
  COMBINE_WITH_NO_SUMMARY: "the combine carries no shared summary, so each possible finding stays on its own",
};

test.after(removeScratchRepositories);

const ORDER_FILE = "shop/src/main/java/com/shop/orders/OrderHistoryService.java";

const LINES_BEFORE_THE_METHOD = [
  "package com.shop.orders;", "", "import java.util.List;", "", "public class OrderHistoryService {", "    private final OrderRepository orderRepository;", "",
  "    public OrderHistoryService(OrderRepository orderRepository) {", "        this.orderRepository = orderRepository;", "    }",
];

const LINE_OF_THE_METHOD = 30;

const ORDER_HISTORY = [
  ...LINES_BEFORE_THE_METHOD,
  ...Array(LINE_OF_THE_METHOD - 1 - LINES_BEFORE_THE_METHOD.length).fill(""),
  "    List<Order> listOrdersOfCustomer(CustomerId customerId) {",
  "        List<Order> orders = orderRepository.findAll();",
  "        orders.forEach(order -> order.lines().size());",
  "        return orders.stream().filter(order -> order.customerId().equals(customerId)).toList();",
  "    }",
  "}",
];

const THE_DISPLAY_NAME = "OrderHistoryService#listOrdersOfCustomer";

const possibleFindingOf = (check, line, summary) => ({ check, summary, evidence: [{ file: ORDER_FILE, lines: [line] }], confidence: "high" });

const PERFORMANCE = "judge-performance-abstraction";
const PREVENTION = "judge-correctness-prevention";

const EVERY_ORDER_READ = possibleFindingOf("P3", 31, "The method reads every order of the shop to answer for 1 customer.");
const EVERY_ORDER_FILTERED = possibleFindingOf("P3", 33, "The method filters the orders of 1 customer in memory after it read them all.");

const ORDER_LIST_HANDED_OUT = possibleFindingOf("CP3", 31, "The method hands out the list it read, so a caller can change it.");
const ORDER_LINES_TOUCHED = possibleFindingOf("CP3", 32, "The method touches the lines of each order of that list.");
const ORDER_LIST_RETURNED = possibleFindingOf("CP3", 33, "The method returns a list built from that list.");
const MISSING_CUSTOMER = possibleFindingOf("CP4", 33, "The method treats a missing customer id as a normal result.");
const SILENT_CUSTOMER = possibleFindingOf("CP7", 33, "The method returns in silence when the customer id is missing.");

const THE_SHARED_SUMMARY = "The method reads every order of the shop and keeps those of 1 customer, where the store could read only those.";

const rendered = (judgeType, findings, verdicts) => {
  const planned = planTheReviewOfAChange({ "README.md": ["shop"] }, { [ORDER_FILE]: ORDER_HISTORY }, { judges: [judgeType] });
  const { id: judgeCallId } = planned.findJudgeCall(judgeType, THE_DISPLAY_NAME);
  return answerTheReview(planned, { findings: findings.map(finding => ({ ...finding, judgeCallId })), verdicts });
};

const aCombineOn = (possibleFinding, checks, fields) => ({ possibleFinding, decision: "combine", checks, summary: THE_SHARED_SUMMARY, fact: "line 31 reads every order", ...(fields || {}) });

const readVerdictsWithNoItem = evidence => evidence.split("## Verdicts with no item")[1].split("\n## ")[0].trim();

test("should keep 1 finding with the shared summary when the verifier combines 2 possible findings of 1 check", async () => {
  // given
  const verdicts = [aCombineOn(1, ["P3"])];

  // when
  const out = await rendered(PERFORMANCE, [EVERY_ORDER_READ, EVERY_ORDER_FILTERED], verdicts);

  // then
  assert.equal(out.counts.items, 1);
  assert.equal(out.counts.kept, 1);
  assert.equal(out.counts.unmatchedVerdicts, 0);
  const results = out.sarif.runs[0].results;
  assert.equal(results.length, 1);
  assert.equal(results[0].ruleId, "P3");
  assert.match(out.review, new RegExp(`   - Excess Retrieval: ${THE_SHARED_SUMMARY}`));
  assert.ok(out.evidence.includes("Combined by the verifier: P3 Excess Retrieval"));
});

test("should keep 1 finding when the verifier combines 3 possible findings of 1 check", async () => {
  // given
  const verdicts = [aCombineOn(2, ["CP3"])];

  // when
  const out = await rendered(PREVENTION, [ORDER_LIST_HANDED_OUT, ORDER_LINES_TOUCHED, ORDER_LIST_RETURNED], verdicts);

  // then
  assert.equal(out.counts.kept, 1);
  assert.equal(out.sarif.runs[0].results.length, 1);
  assert.equal(out.counts.unmatchedVerdicts, 0);
});

test("should keep 1 finding that names both checks when the verifier combines 2 possible findings of 2 checks", async () => {
  // given
  const verdicts = [aCombineOn(1, ["CP4", "CP7"])];

  // when
  const out = await rendered(PREVENTION, [MISSING_CUSTOMER, SILENT_CUSTOMER], verdicts);

  // then
  assert.equal(out.counts.kept, 1);
  assert.deepEqual(out.sarif.runs[0].results[0].properties.rule_ids, ["CP4", "CP7"]);
  assert.match(out.review, new RegExp(`   - Remove Edge Cases / Fail Fast: ${THE_SHARED_SUMMARY}`));
});

test("should report a combine of 1 possible finding and keep each possible finding on its own", async () => {
  // given
  const verdicts = [aCombineOn(1, ["CP4"]), { possibleFinding: 2, decision: "keep", fact: "line 33 returns in silence" }];

  // when
  const out = await rendered(PREVENTION, [MISSING_CUSTOMER, SILENT_CUSTOMER], verdicts);

  // then
  assert.equal(out.counts.kept, 2);
  assert.equal(out.counts.unmatchedVerdicts, 1);
  assert.equal(readVerdictsWithNoItem(out.evidence), `- 1, CP4: ${UNMATCHED_REASONS.COMBINE_OF_ONE_POSSIBLE_FINDING}`);
});

test("should report a combine with no shared summary and keep each possible finding on its own", async () => {
  // given
  const verdicts = [aCombineOn(1, ["P3"], { summary: "" })];

  // when
  const out = await rendered(PERFORMANCE, [EVERY_ORDER_READ, EVERY_ORDER_FILTERED], verdicts);

  // then
  assert.equal(out.counts.kept, 2);
  assert.equal(out.counts.unmatchedVerdicts, 1);
  assert.equal(readVerdictsWithNoItem(out.evidence), `- 1, P3: ${UNMATCHED_REASONS.COMBINE_WITH_NO_SUMMARY}`);
});

test("should still report a combine that names a possible finding no item holds", async () => {
  // given
  const verdicts = [aCombineOn(9, ["P3"])];

  // when
  const out = await rendered(PERFORMANCE, [EVERY_ORDER_READ, EVERY_ORDER_FILTERED], verdicts);

  // then
  assert.equal(out.counts.kept, 2);
  assert.equal(out.counts.unmatchedVerdicts, 1);
  assert.equal(readVerdictsWithNoItem(out.evidence), `- 9, P3: ${UNMATCHED_REASONS.NO_POSSIBLE_FINDING}`);
});

const THE_STORE_QUESTION = "Does the store hold an index by customer that a read of 1 customer could use?";

const EVERY_ORDER_CONSIDERED = { ...possibleFindingOf("P3", 31, "The method reads every order where an index by customer may exist."), consider: THE_STORE_QUESTION };

const readSarifConsiderations = sarif => sarif.runs[0].results.filter(result => result.level === "note");

test("should keep a consideration of the combined check to consider when the verifier combines 2 possible findings of that check", async () => {
  // given
  const verdicts = [aCombineOn(1, ["P3"])];

  // when
  const out = await rendered(PERFORMANCE, [EVERY_ORDER_READ, EVERY_ORDER_FILTERED, EVERY_ORDER_CONSIDERED], verdicts);

  // then
  assert.equal(out.counts.kept, 1);
  assert.equal(out.counts.considered, 1);
  assert.equal(out.counts.unmatchedVerdicts, 0);
  const considerations = readSarifConsiderations(out.sarif);
  assert.equal(considerations.length, 1);
  assert.equal(considerations[0].message.text, `Excess Retrieval: ${THE_STORE_QUESTION}`);
  assert.equal(out.sarif.runs[0].results.length, 2);
});

test("should report a combine of 1 possible finding and 1 consideration and keep the consideration to consider", async () => {
  // given
  const verdicts = [aCombineOn(1, ["P3"])];

  // when
  const out = await rendered(PERFORMANCE, [EVERY_ORDER_READ, EVERY_ORDER_CONSIDERED], verdicts);

  // then
  assert.equal(out.counts.kept, 1);
  assert.equal(out.counts.considered, 1);
  assert.equal(out.counts.unmatchedVerdicts, 1);
  assert.equal(readVerdictsWithNoItem(out.evidence), `- 1, P3: ${UNMATCHED_REASONS.COMBINE_OF_ONE_POSSIBLE_FINDING}`);
  assert.equal(readSarifConsiderations(out.sarif)[0].message.text, `Excess Retrieval: ${THE_STORE_QUESTION}`);
});
