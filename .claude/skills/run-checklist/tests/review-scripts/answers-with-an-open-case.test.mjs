import test from "node:test";
import assert from "node:assert/strict";
import { answerTheReview } from "./answered-review-fixture.mjs";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";
import { removeScratchRepositories } from "./scratch-change.mjs";

test.after(removeScratchRepositories);

const BASKET_FILE = "shop/src/main/java/com/shop/basket/Basket.java";

const THE_DISCOUNT_LINE = "cents = cents - couponCents;";

const BASKET = ["package com.shop.basket;", "", "public class Basket {", "    private int cents;", "", "    void applyCoupon(int couponCents) {", `        ${THE_DISCOUNT_LINE}`, "    }", "}"];

const THE_BASE = { "README.md": ["# Shop"] };

const METHOD_JUDGE = "judge-simplicity-method";

const THE_OPEN_QUESTION = "Who refuses a coupon that is used twice?";

const THE_WAY_TO_CONFIRM = "whether a coupon is checked before the basket";

const COUPON_FINDING = { check: "S5", confidence: "high", evidence: [{ file: BASKET_FILE, lines: [7] }], summary: "The basket takes a coupon that nobody checked." };

const COUPON_QUESTION = { ...COUPON_FINDING, confidence: "low", consider: "Is a coupon checked before this?", whatWouldConfirm: THE_WAY_TO_CONFIRM };

const LOWERED = { shownName: "Basket#applyCoupon", check: "S5", decision: "lower", confidence: "low", fact: "the check may stand elsewhere", whatWouldConfirm: THE_WAY_TO_CONFIRM };

const PROVED_CASE = { case: "a coupon above the total", asks: "what holds", proof: "constraint", result: "proved", line: { file: BASKET_FILE, line: 7, text: THE_DISCOUNT_LINE } };

const OPEN_CASE = { case: "a coupon that is used twice", asks: "what enforces it", proof: "none", result: "open" };

function reviewTheBasket(finding, cases, given = {}) {
  const planned = planTheReviewOfAChange(THE_BASE, { [BASKET_FILE]: BASKET }, { judges: [METHOD_JUDGE] });
  const { id: judgeCallId } = planned.findJudgeCall(METHOD_JUDGE, "Basket#applyCoupon");
  return answerTheReview(planned, { findings: [{ ...finding, judgeCallId }], answers: [{ question: 1, cases, openQuestion: THE_OPEN_QUESTION }], ...given });
}

test("should keep the question and ask about the open case when a line proves only the other case", () => {
  // when
  const { counts, review, evidence } = reviewTheBasket(COUPON_QUESTION, [PROVED_CASE, OPEN_CASE]);

  // then
  assert.deepEqual([counts.kept, counts.considered], [0, 1]);
  assert.ok(review.includes(THE_OPEN_QUESTION), review);
  assert.ok(evidence.includes(`- a coupon above the total: proved · \`${BASKET_FILE}:7\`: ${THE_DISCOUNT_LINE}`), evidence);
});

test("should make the question a finding when a line proves 1 case and no case is open", () => {
  // given
  const ruledOut = { ...PROVED_CASE, case: "a coupon of 0 cents", result: "ruled out" };

  // when
  const { counts } = reviewTheBasket(COUPON_QUESTION, [PROVED_CASE, ruledOut]);

  // then
  assert.deepEqual([counts.kept, counts.considered], [1, 0]);
});

test("should leave a lowered finding lowered and ask about the open case when a line proves only the other case", () => {
  // when
  const { sarifResults, review } = reviewTheBasket(COUPON_FINDING, [PROVED_CASE, OPEN_CASE], { verdicts: [LOWERED] });

  // then
  assert.equal(sarifResults[0].properties.confidence, "low");
  assert.ok(review.includes(`To confirm: ${THE_OPEN_QUESTION}`), review);
});
