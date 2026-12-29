import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { answerTheReview } from "./answered-review-fixture.mjs";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";
import { removeScratchRepositories, scripts } from "./scratch-change.mjs";

const { readAbstractionsWithTheirEnrichments } = await import(path.join(scripts, "run-files/abstractions/AbstractionsWithTheirEnrichments.mjs"));
const { findStandingLines } = await import(path.join(scripts, "review/findings/lines/QuoteChecking.mjs"));

test.after(removeScratchRepositories);

const BASKET_FILE = "shop/src/main/java/com/shop/basket/Basket.java";

const COUPON_FILE = "shop/src/main/java/com/shop/coupon/CouponCheck.java";

const A_COUPON_IS_REFUSED = "if (coupon.isExpired()) throw new CouponRefusedException(coupon);";

const COUPON_CHECK = ["package com.shop.coupon;", "", "public class CouponCheck {", "    void check(Coupon coupon) {", `        ${A_COUPON_IS_REFUSED}`, "    }", "}"];

const BASKET = ["package com.shop.basket;", "", "public class Basket {", "    private int cents;", "", "    void applyCoupon(int couponCents) {", "        cents = cents - couponCents;", "    }", "}"];

const METHOD_JUDGE = "judge-simplicity-method";

const THE_WAY_TO_CONFIRM = "whether an expired coupon reaches the basket";

const THE_OPEN_QUESTION = "Which coupon does the shop refuse?";

const COUPON_FINDING = { check: "S5", confidence: "high", evidence: [{ file: BASKET_FILE, lines: [7] }], summary: "The basket takes a coupon that nobody checked." };

const COUPON_QUESTION = { ...COUPON_FINDING, confidence: "low", consider: "Is an expired coupon refused before this?", whatWouldConfirm: THE_WAY_TO_CONFIRM };

const LOWERED = { shownName: "Basket#applyCoupon", check: "S5", decision: "lower", confidence: "low", fact: "the check may stand elsewhere", whatWouldConfirm: THE_WAY_TO_CONFIRM };

const createCase = (result, line) => ({ case: "an expired coupon", asks: "what holds", proof: "refusal", result, ...(line === undefined ? {} : { line }) });

const THE_LINE_OF_THE_REPOSITORY = { file: COUPON_FILE, line: 5, text: A_COUPON_IS_REFUSED };

const planTheBasket = () => planTheReviewOfAChange({ [COUPON_FILE]: COUPON_CHECK }, { [BASKET_FILE]: BASKET }, { judges: [METHOD_JUDGE] });

const reviewTheBasket = (finding, finderCase, given = {}) => {
  const planned = planTheBasket();
  const { id: judgeCallId } = planned.findJudgeCall(METHOD_JUDGE, "Basket#applyCoupon");
  return answerTheReview(planned, { findings: [{ ...finding, judgeCallId }], answers: [{ question: 1, cases: [finderCase], openQuestion: THE_OPEN_QUESTION }], ...given });
};

test("should clear a question when the answer quotes a line of the repository that no judge was shown", async () => {
  // when
  const { counts, evidence } = await reviewTheBasket(COUPON_QUESTION, createCase("ruled out", THE_LINE_OF_THE_REPOSITORY));

  // then
  assert.deepEqual([counts.answered, counts.considered], [1, 0]);
  assert.ok(evidence.includes(`${COUPON_FILE}:5\`: ${A_COUPON_IS_REFUSED}`), evidence);
});

test("should ask the refuter about a question when a line of the repository that no judge was shown proves it", async () => {
  // when
  const { asked, evidence } = await reviewTheBasket(COUPON_QUESTION, createCase("proved", THE_LINE_OF_THE_REPOSITORY));

  // then
  assert.ok(asked.find(({ role }) => role === "refuter")?.message.includes(`${COUPON_FILE}:5 · ${A_COUPON_IS_REFUSED}`));
  assert.doesNotMatch(evidence, /^Not verified: /m);
});

test("should take no answer when the repository does not hold the line that it quotes", async () => {
  // when
  const { counts, evidence } = await reviewTheBasket(COUPON_QUESTION, createCase("ruled out", { ...THE_LINE_OF_THE_REPOSITORY, text: "if (coupon.isStolen()) callThePolice();" }));

  // then
  assert.equal(counts.considered, 1);
  assert.match(evidence, /^Answer: not used, because the input does not hold each line that it quotes$/m);
});

test("should take no answer that quotes a line when the run judges a planned shape", () => {
  // given
  const planned = planTheBasket();
  const { runFolder, runFacts } = planned;
  const givenOfAShape = { runFolder, runFacts: { ...runFacts, mode: "SHAPE" }, enrichments: planned.enrichments, abstractionsFile: readAbstractionsWithTheirEnrichments(runFolder) };

  // when
  const standingLines = findStandingLines({ outcome: "proved", lines: [{ source: COUPON_FILE, line: 5, text: A_COUPON_IS_REFUSED }] }, runFacts.target, givenOfAShape);

  // then
  assert.equal(standingLines, undefined);
});

test("should keep the way to confirm of the judge when the answer leaves its question open", async () => {
  // when
  const { evidence } = await reviewTheBasket(COUPON_QUESTION, createCase("open"));

  // then
  assert.ok(evidence.includes(`To consider: ${THE_OPEN_QUESTION}\nTo confirm: ${THE_WAY_TO_CONFIRM}\n`), evidence);
});

test("should keep the verdict of the verifier in the evidence when an answer proves the finding that it lowered", async () => {
  // when
  const { sarifResults, evidence } = await reviewTheBasket(COUPON_FINDING, createCase("proved", { file: BASKET_FILE, line: 7, text: "cents = cents - couponCents;" }), { verdicts: [LOWERED] });

  // then
  assert.equal(sarifResults[0].properties.confidence, "high");
  assert.match(evidence, /^Verdict: lower$/m);
});
