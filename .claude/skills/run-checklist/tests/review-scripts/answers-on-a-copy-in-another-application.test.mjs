import test from "node:test";
import assert from "node:assert/strict";
import { answerTheReview } from "./answered-review-fixture.mjs";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";
import { removeScratchRepositories } from "./scratch-change.mjs";

test.after(removeScratchRepositories);

const BACKEND_CHECK = "order-api/src/main/java/com/shop/order/OrderCheck.java";

const FRONTEND_CHECK = "shop-web/src/order/orderCheck.ts";

const CHECKOUT_CHECK = "order-api/src/main/java/com/shop/checkout/CheckoutCheck.java";

const LIMITS_DOCUMENT = "docs/order-limits.md";

const THE_BACKEND_LIMIT = "return order.itemCount() <= 20;";

const THE_FRONTEND_LIMIT = "return order.items.length <= 20;";

const THEY_MUST_AGREE = "The web shop and the order service must always allow the same number of items in 1 order.";

const THE_COPY_IS_ON_PURPOSE = "The web shop checks the item limit itself on purpose, so the buyer sees the message at once.";

const createJavaCheck = (packageName, className) => [`package com.shop.${packageName};`, "", `public class ${className} {`, "    boolean holdsAtMostTwentyItems(Order order) {", `        ${THE_BACKEND_LIMIT}`, "    }", "}"];

const THE_BASE = {
  "order-api/pom.xml": ["<project><artifactId>order-api</artifactId></project>"],
  "shop-web/package.json": ["{ \"name\": \"shop-web\" }"],
  [LIMITS_DOCUMENT]: ["# Order limits", "", THEY_MUST_AGREE, THE_COPY_IS_ON_PURPOSE],
  [FRONTEND_CHECK]: ["export function holdsAtMostTwentyItems(order: Order): boolean {", `  ${THE_FRONTEND_LIMIT}`, "}"],
  [CHECKOUT_CHECK]: createJavaCheck("checkout", "CheckoutCheck"),
};

const DECISION_JUDGE = "judge-simplicity-decision";

const THE_FRONTEND_PLACE = { file: FRONTEND_CHECK, lines: [2], sameDecision: true };

const THE_CHECKOUT_PLACE = { file: CHECKOUT_CHECK, lines: [5], sameDecision: true };

const THE_QUESTION = "Must the web shop and the order service always allow the same number of items, or is the copy kept on purpose?";

const THE_COPY = {
  check: "S1", evidence: [{ file: BACKEND_CHECK, lines: [5] }], fact: "how many items an order may hold", confidence: "low", consider: THE_QUESTION,
  summary: "The limit of 20 items is decided in the order service and again in the web shop.",
};

const createCase = (name, result, [file, line, text]) => ({ case: name, asks: "what holds", proof: "stated rule", result, line: { file, line, text } });

const BOTH_DECIDE_IT = createCase("both applications decide the limit", "proved", [FRONTEND_CHECK, 2, THE_FRONTEND_LIMIT]);

const BOTH_MUST_AGREE = createCase("both applications must agree", "proved", [LIMITS_DOCUMENT, 3, THEY_MUST_AGREE]);

function reviewTheLimit(places, cases) {
  const planned = planTheReviewOfAChange(THE_BASE, { [BACKEND_CHECK]: createJavaCheck("order", "OrderCheck") }, { judges: [DECISION_JUDGE] });
  const { id: judgeCallId } = planned.findJudgeCall(DECISION_JUDGE, "OrderCheck#holdsAtMostTwentyItems");
  return answerTheReview(planned, { findings: [{ ...THE_COPY, places, judgeCallId }], answers: [{ question: 1, cases, openQuestion: "" }] });
}

test("should keep the question to the author when the only copy stands in another application and lines prove that both must agree", () => {
  // when
  const review = reviewTheLimit([THE_FRONTEND_PLACE], [BOTH_DECIDE_IT, BOTH_MUST_AGREE]);

  // then
  assert.deepEqual([review.counts.kept, review.counts.considered], [0, 1]);
  assert.ok(review.review.includes(`Incomplete Mental Model: ${THE_QUESTION}`), review.review);
  assert.ok(review.evidence.includes([
    "Answer: answered, and a copy in another application stays a question to the author",
    `- both applications decide the limit: proved · \`${FRONTEND_CHECK}:2\`: ${THE_FRONTEND_LIMIT}`,
    `- both applications must agree: proved · \`${LIMITS_DOCUMENT}:3\`: ${THEY_MUST_AGREE}`,
  ].join("\n")), review.evidence);
  assert.equal(review.countCallsOf("refuter"), 0);
});

test("should take the question out of the report when a line says that the copy in another application is on purpose", () => {
  // when
  const { counts } = reviewTheLimit([THE_FRONTEND_PLACE], [createCase("the copy is an oversight", "ruled out", [LIMITS_DOCUMENT, 4, THE_COPY_IS_ON_PURPOSE])]);

  // then
  assert.deepEqual([counts.kept, counts.considered, counts.answered], [0, 0, 1]);
});

test("should make the question a finding when 1 of the copies stands in the same application and lines prove each case", () => {
  // when
  const { counts } = reviewTheLimit([THE_FRONTEND_PLACE, THE_CHECKOUT_PLACE], [BOTH_DECIDE_IT, BOTH_MUST_AGREE]);

  // then
  assert.deepEqual([counts.kept, counts.considered], [1, 0]);
});
