import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { answerTheReview } from "./answered-review-fixture.mjs";
import { BOOK_FIXES } from "./book-fixes.mjs";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";
import { removeScratchRepositories } from "./scratch-change.mjs";
import { formatEveryItem } from "./settled-findings-fixture.mjs";

const grader = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../../plugins/laminar/evals/grade.mjs");

test.after(removeScratchRepositories);

const CART_FILE = "storefront/src/main/java/com/shop/checkout/CheckoutController.java";

const LINES_BEFORE_THE_METHOD = ["package com.shop.checkout;", "", "import jakarta.servlet.http.HttpSession;", "", "public class CheckoutController {", "    private static final String CART_KEY = \"cart\";"];

const LINE_OF_THE_METHOD = 20;

const CHECKOUT_CONTROLLER = [
  ...LINES_BEFORE_THE_METHOD,
  ...Array(LINE_OF_THE_METHOD - 1 - LINES_BEFORE_THE_METHOD.length).fill(""),
  "    Cart cartFor(HttpSession session) {",
  "        Cart cart = (Cart) session.getAttribute(CART_KEY);",
  "        return cart.readAt(Instant.now());",
  "    }",
  "}",
];

const PREVENTION_JUDGE = "judge-correctness-prevention";

const THE_DISPLAY_NAME = "CheckoutController#cartFor";

const preventionFinding = (check, summary, confidence) => ({
  check,
  summary,
  evidence: [{ file: CART_FILE, lines: [21] }],
  confidence,
  whatWouldConfirm: confidence === "high" ? "" : "whether a session can reach checkout with no cart",
});

const EDGE_CASE = preventionFinding("CP4", "The cart read treats a missing cart as a normal result.", "moderate");
const FAIL_FAST = preventionFinding("CP7", "The cart read returns in silence when the session holds no cart.", "low");
const HIDDEN_DEPENDENCY = preventionFinding("CP5", "The cart read depends on session state the signature never names.", "high");

const THE_SHARED_SUMMARY = "The cart is read from the session and cast with no check, so a missing or wrong value has no decided behavior.";

const rendered = (findings, verdicts) => {
  const planned = planTheReviewOfAChange({ "README.md": ["shop"] }, { [CART_FILE]: CHECKOUT_CONTROLLER }, { judges: [PREVENTION_JUDGE] });
  const { id: judgeCallId } = planned.findJudgeCall(PREVENTION_JUDGE, THE_DISPLAY_NAME);
  return answerTheReview(planned, { findings: findings.map(finding => ({ ...finding, judgeCallId })), verdicts });
};

const aCombineOf = (checks, fields) => ({ shownName: THE_DISPLAY_NAME, check: checks[0], decision: "combine", checks, summary: THE_SHARED_SUMMARY, ...(fields || {}) });

test("should show the checks of 1 item side by side in the draft, so the verifier can combine them", async () => {
  // given
  const findings = [EDGE_CASE, FAIL_FAST];

  // when
  const out = await rendered(findings, []);

  // then
  assert.equal(out.counts.items, 1);
  assert.ok(formatEveryItem(out.groups).includes([
    "1. [G1] Method `cartFor` in `CheckoutController`",
    "   - Remove Edge Cases: The cart read treats a missing cart as a normal result.",
    "   - Fail Fast: The cart read returns in silence when the session holds no cart.",
  ].join("\n")));
});

test("should print 1 lead line that joins both checks and the book's fix of each combined check when the verifier combines 2 checks of 1 item", async () => {
  // given
  const verdicts = [aCombineOf(["CP4", "CP7"])];

  // when
  const out = await rendered([EDGE_CASE, FAIL_FAST], verdicts);

  // then
  assert.ok(out.review.includes([
    "1. Method `cartFor` in `CheckoutController`",
    `   - Remove Edge Cases / Fail Fast: ${THE_SHARED_SUMMARY}`,
    "   - Directions:",
    `     - Remove Edge Cases: ${BOOK_FIXES.CP4}`,
    `     - Fail Fast: ${BOOK_FIXES.CP7}`,
    "   - Confidence: Low. To confirm: whether a session can reach checkout with no cart.",
  ].join("\n")));
  assert.doesNotMatch(out.review, /^   - Fail Fast:|^   - Remove Edge Cases:/m);
  assert.equal(out.counts.kept, 1);
  assert.equal(out.counts.notVerified, 0);
});

test("should write 1 SARIF result that names both rule ids and keeps the lowest judged confidence when the verifier combines 2 checks at a higher one", async () => {
  // given
  const verdicts = [aCombineOf(["CP7", "CP4"], { confidence: "high" })];

  // when
  const out = await rendered([EDGE_CASE, FAIL_FAST], verdicts);

  // then
  const results = out.sarif.runs[0].results;
  assert.equal(results.length, 1);
  assert.equal(results[0].ruleId, "CP4");
  assert.deepEqual(results[0].properties.rule_ids, ["CP4", "CP7"]);
  assert.deepEqual([results[0].rank, results[0].properties.confidence], [0.3, "low"]);
});

test("should keep the evidence of each combined check under 1 entry in the evidence file", async () => {
  // given
  const verdicts = [aCombineOf(["CP4", "CP7"], { confidence: "high" })];

  // when
  const out = await rendered([EDGE_CASE, FAIL_FAST], verdicts);

  // then
  assert.ok(out.evidence.includes([
    "Combined by the verifier: CP4 Remove Edge Cases / CP7 Fail Fast",
    "Cause: in the change",
    "Confidence: low",
    "To confirm: whether a session can reach checkout with no cart",
    `Direction: ${BOOK_FIXES.CP4} ${BOOK_FIXES.CP7}`,
  ].join("\n")));
  assert.ok(out.evidence.includes("The cart read treats a missing cart as a normal result."));
  assert.ok(out.evidence.includes("The cart read returns in silence when the session holds no cart."));
});

test("should keep a check that names a different problem as its own line beside the combined line", async () => {
  // given
  const verdicts = [aCombineOf(["CP4", "CP7"], { confidence: "high" }), { shownName: THE_DISPLAY_NAME, check: "CP5", decision: "keep" }];

  // when
  const out = await rendered([EDGE_CASE, FAIL_FAST, HIDDEN_DEPENDENCY], verdicts);

  // then
  assert.ok(out.review.includes([
    `   - Remove Edge Cases / Fail Fast: ${THE_SHARED_SUMMARY}`,
    "   - Remove Hidden Dependencies: The cart read depends on session state the signature never names.",
    "   - Directions:",
    `     - Remove Edge Cases / Fail Fast: ${BOOK_FIXES.CP4} ${BOOK_FIXES.CP7}`,
    `     - Remove Hidden Dependencies: ${BOOK_FIXES.CP5}`,
  ].join("\n")));
  assert.deepEqual(out.sarif.runs[0].results.map(result => result.ruleId), ["CP4", "CP5"]);
  assert.deepEqual(out.sarif.runs[0].results.map(result => result.properties.direction), [`Remove Edge Cases: ${BOOK_FIXES.CP4} Fail Fast: ${BOOK_FIXES.CP7}`, BOOK_FIXES.CP5]);
});

test("should leave each check on its own when a combine names only 1 check of the item", async () => {
  // given
  const verdicts = [aCombineOf(["CP4", "CP6"]), { shownName: THE_DISPLAY_NAME, check: "CP7", decision: "keep" }];

  // when
  const out = await rendered([EDGE_CASE, FAIL_FAST], verdicts);

  // then
  assert.match(out.review, /   - Remove Edge Cases: The cart read treats a missing cart as a normal result\./);
  assert.match(out.review, /   - Fail Fast: The cart read returns in silence/);
  assert.doesNotMatch(out.review, / \/ /);
  assert.equal(out.counts.kept, 2);
  assert.equal(out.counts.unmatchedVerdicts, 1);
  assert.match(out.evidence, /^Verdict: keep$/m);
  assert.match(out.evidence, /## Not verified\n\nEvery possible finding/);
});

test("should join the checks that are left for a second combine when the first one took the check of its finding", async () => {
  // given
  const illegalState = preventionFinding("CP1", "The cart is held as a bare object.", "high");
  const verdicts = [aCombineOf(["CP4", "CP7"]), aCombineOf(["CP7", "CP5", "CP1"], { summary: "The signature names no cart." })];

  // when
  const out = await rendered([EDGE_CASE, FAIL_FAST, HIDDEN_DEPENDENCY, illegalState], verdicts);

  // then
  assert.match(out.review, /^   - Remove Edge Cases \/ Fail Fast: /m);
  assert.match(out.review, /^   - Exclude Illegal States \/ Remove Hidden Dependencies: The signature names no cart\.$/m);
  assert.equal(out.counts.kept, 2);
});

test("should leave each check on its own when a combine carries no shared summary", async () => {
  // given
  const verdicts = [aCombineOf(["CP4", "CP7"], { summary: "" })];

  // when
  const out = await rendered([EDGE_CASE, FAIL_FAST], verdicts);

  // then
  assert.doesNotMatch(out.review, / \/ /);
  assert.equal(out.counts.kept, 2);
  assert.equal(out.sarif.runs[0].results.length, 2);
});

test("should keep the judge's confidence when a keep names a level of its own", async () => {
  // given
  const verdicts = [{ shownName: THE_DISPLAY_NAME, check: "CP4", decision: "keep", confidence: "high" }];

  // when
  const out = await rendered([EDGE_CASE], verdicts);

  // then
  assert.equal(out.sarif.runs[0].results[0].properties.confidence, "moderate");
});

const A_COMBINED_REVIEW = [
  "## Correctness · Prevention",
  "",
  "### Production code",
  "",
  "1. Method `cartFor` in `CheckoutController`",
  `   - Remove Edge Cases / Fail Fast: ${THE_SHARED_SUMMARY}`,
  "   - Directions:",
  `     - Remove Edge Cases: ${BOOK_FIXES.CP4}`,
  `     - Fail Fast: ${BOOK_FIXES.CP7}`,
  "   - Confidence: Low. To confirm: whether a session can reach checkout with no cart.",
  "",
].join("\n");

const graded = (expectation, review) => {
  const folder = createTemporaryFolder("laminar-grade-combined-test-");
  const caseDir = path.join(folder, "cart-read-with-no-check");
  fs.mkdirSync(caseDir);
  fs.writeFileSync(path.join(caseDir, "expected.md"), expectation);
  fs.writeFileSync(path.join(folder, "review.md"), review);
  const run = spawnSync(process.execPath, [grader, caseDir, path.join(folder, "review.md")], { encoding: "utf8" });
  fs.rmSync(folder, { recursive: true, force: true });
  return { status: run.status, lines: run.stdout.trim().split("\n") };
};

const expectationOf = (lead, mustNot) => [
  "# cart-read-with-no-check",
  "",
  "## Correctness · Prevention",
  "",
  "### Production code",
  "",
  "1. Method `CheckoutController#cartFor`",
  `   - ${lead}`,
  "",
  "## Must not appear",
  "",
  mustNot,
  "",
].join("\n");

test("should match an expected lead word against either name of a combined line", () => {
  // given
  const expectations = ["Remove Edge Cases", "Fail Fast"].map(lead => expectationOf(lead, "Any other finding, except Remove Edge Cases and Fail Fast, because the case plants 1 missing decision"));

  // when
  const results = expectations.map(expectation => graded(expectation, A_COMBINED_REVIEW));

  // then
  assert.deepEqual(results.map(result => result.status), [0, 0]);
  assert.match(results[0].lines[0], /^PASS  Method CheckoutController#cartFor, Remove Edge Cases — raised at confidence low/);
  assert.match(results[1].lines[0], /^PASS  Method CheckoutController#cartFor, Fail Fast — raised at confidence low/);
});

test("should fail any other finding on the second name of a combined line when the case does not except it", () => {
  // given
  const expectation = expectationOf("Remove Edge Cases", "Any other finding, because the case plants 1 missing decision");

  // when
  const result = graded(expectation, A_COMBINED_REVIEW);

  // then
  assert.equal(result.status, 1);
  assert.ok(result.lines.some(line => line.startsWith("FAIL") && line.includes("Fail Fast")));
});
