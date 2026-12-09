import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");
const workflows = path.resolve(here, "../../../../../plugins/laminar/workflows");
const grader = path.resolve(here, "../../../../../plugins/laminar/evals/grade.mjs");

const { MergeStep } = await import(path.join(scripts, "review/merge/MergeStep.mjs"));
const { RenderStep } = await import(path.join(scripts, "review/render/RenderStep.mjs"));
const { formatCodeUnderReviewText } = await import(path.join(scripts, "review/prepare/formats/CodeUnderReviewText.mjs"));
const { readJudgeType } = await import(path.join(scripts, "checks/JudgeType.mjs"));
const { BOOK_FIXES } = await import("./book-fixes.mjs");

const CART_FILE = "storefront/src/main/java/com/shop/checkout/CheckoutController.java";

const CART_LINES = [
  "20: Cart cartFor(HttpSession session) {",
  "21: Cart cart = (Cart) session.getAttribute(CART_KEY);",
  "22: return cart;",
  "23: }",
];

const THE_DISPLAY_NAME = "CheckoutController#cartFor";

const THE_CODE_UNDER_REVIEW = {
  id: "U1",
  abstractionId: "A1",
  displayName: THE_DISPLAY_NAME,
  name: "cartFor",
  enclosing: "CheckoutController",
  path: CART_FILE,
  lines: null,
  scale: "METHOD",
  track: "PREVENTION",
  judgeType: readJudgeType({ track: "PREVENTION", scale: "METHOD" }),
  checks: ["CP4", "CP5", "CP7"].map(check => ({ id: check, name: check, fields: [] })),
};

const preventionFinding = (check, summary, direction, confidence) => ({
  codeUnderReviewId: "U1",
  check,
  abstraction: { scale: "METHOD", name: "cartFor", displayName: THE_DISPLAY_NAME, enclosing: "CheckoutController" },
  file: CART_FILE,
  line: 21,
  summary,
  sentence: summary,
  evidence: [{ file: CART_FILE, lines: [21] }],
  group: "Correctness · Prevention",
  direction,
  confidence,
  whatWouldConfirm: confidence === "high" ? "" : "whether a session can reach checkout with no cart",
});

const EDGE_CASE = preventionFinding("CP4", "The cart read treats a missing cart as a normal result.", "define the missing cart out with an empty cart", "moderate");
const FAIL_FAST = preventionFinding("CP7", "The cart read returns in silence when the session holds no cart.", "fail with a clear signal when the cart is missing", "low");
const HIDDEN_DEPENDENCY = preventionFinding("CP5", "The cart read depends on session state the signature never names.", "take the cart as a parameter", "high");

const THE_SHARED_SUMMARY = "The cart is read from the session and cast with no check, so a missing or wrong value has no decided behavior.";
const THE_RAISE_FACT = "line 21 casts the session value with no check, so every caller of cartFor meets the missing cart";

const runFolderWith = (findings, verdicts) => {
  const folder = createTemporaryFolder("laminar-verifier-test-");
  fs.mkdirSync(path.join(folder, "returns"), { recursive: true });
  fs.mkdirSync(path.join(folder, "code-under-review"), { recursive: true });
  fs.writeFileSync(path.join(folder, "review-abstractions.json"), JSON.stringify({
    mode: "REPOSITORY",
    modeReason: "the tree holds every path of the change",
    counts: { files: 1, abstractions: 1 },
    excluded: [],
    abstractions: [{ id: "A1", path: CART_FILE, children: [], slice: { need: "OWN", sections: [{ section: "ownLines", lines: CART_LINES }] } }],
    abstractionsOfTheChange: [],
  }));
  fs.writeFileSync(path.join(folder, "prepare.json"), JSON.stringify({ mode: "REPOSITORY", target: "/tmp/laminar-review/target", notAnswered: [], counts: { codeUnderReview: 1 }, codeUnderReview: [THE_CODE_UNDER_REVIEW] }));
  fs.writeFileSync(path.join(folder, `code-under-review/U1-${THE_CODE_UNDER_REVIEW.judgeType}.md`), formatCodeUnderReviewText({ ...THE_CODE_UNDER_REVIEW, slice: { sections: [{ section: "ownLines", lines: CART_LINES }] } }));
  fs.writeFileSync(path.join(folder, "returns", "possible-findings.json"), JSON.stringify({ findings, notRun: [] }));
  fs.writeFileSync(path.join(folder, "returns", "verdicts.json"), JSON.stringify({ verifierVerdict: "The change adds a checkout controller. It reads the cart from the session.", verdicts }));
  return folder;
};

const rendered = (findings, verdicts) => {
  const folder = runFolderWith(findings, verdicts);
  const merged = new MergeStep(folder, path.join(folder, "returns", "possible-findings.json")).run().writeTo();
  const written = new RenderStep(folder, path.join(folder, "returns", "verdicts.json")).run().writeTo();
  const out = {
    merged,
    written,
    draft: fs.readFileSync(path.join(folder, "draft.md"), "utf8"),
    review: fs.readFileSync(path.join(folder, "review.md"), "utf8"),
    evidence: fs.readFileSync(path.join(folder, "review-evidence.md"), "utf8"),
    sarif: JSON.parse(fs.readFileSync(path.join(folder, "review.sarif"), "utf8")),
  };
  fs.rmSync(folder, { recursive: true, force: true });
  return out;
};

const aCombineOf = (checks, fields) => ({ itemId: "G1", check: checks[0], decision: "combine", checks, summary: THE_SHARED_SUMMARY, ...(fields || {}) });

test("should show the checks of 1 item side by side in the draft, so the verifier can combine them", () => {
  // given
  const findings = [EDGE_CASE, FAIL_FAST];

  // when
  const out = rendered(findings, []);

  // then
  assert.equal(out.merged.counts.items, 1);
  assert.ok(out.draft.includes([
    "1. [G1] Method `cartFor` in `CheckoutController`",
    "   - Remove Edge Cases: The cart read treats a missing cart as a normal result.",
    "   - Fail Fast: The cart read returns in silence when the session holds no cart.",
  ].join("\n")));
});

test("should print 1 lead line that joins both checks and the book's fix of each combined check when the verifier combines 2 checks of 1 item", () => {
  // given
  const verdicts = [aCombineOf(["CP4", "CP7"])];

  // when
  const out = rendered([EDGE_CASE, FAIL_FAST], verdicts);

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
  assert.equal(out.written.counts.kept, 1);
  assert.equal(out.written.counts.notVerified, 0);
});

test("should write 1 SARIF result that names both rule ids and keeps the lowest judged confidence when the verifier combines 2 checks at a higher one", () => {
  // given
  const verdicts = [aCombineOf(["CP7", "CP4"], { confidence: "high" })];

  // when
  const out = rendered([EDGE_CASE, FAIL_FAST], verdicts);

  // then
  const results = out.sarif.runs[0].results;
  assert.equal(results.length, 1);
  assert.equal(results[0].ruleId, "CP4");
  assert.deepEqual(results[0].properties.rule_ids, ["CP4", "CP7"]);
  assert.deepEqual([results[0].rank, results[0].properties.confidence], [0.3, "low"]);
});

test("should keep the evidence of each combined check under 1 entry in the evidence file", () => {
  // given
  const verdicts = [aCombineOf(["CP4", "CP7"], { confidence: "high" })];

  // when
  const out = rendered([EDGE_CASE, FAIL_FAST], verdicts);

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

test("should keep a check that names a different problem as its own line beside the combined line", () => {
  // given
  const verdicts = [aCombineOf(["CP4", "CP7"], { confidence: "high" }), { itemId: "G1", check: "CP5", decision: "keep" }];

  // when
  const out = rendered([EDGE_CASE, FAIL_FAST, HIDDEN_DEPENDENCY], verdicts);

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

test("should leave each check on its own when a combine names only 1 check of the item", () => {
  // given
  const verdicts = [aCombineOf(["CP4", "CP6"]), { itemId: "G1", check: "CP7", decision: "keep" }];

  // when
  const out = rendered([EDGE_CASE, FAIL_FAST], verdicts);

  // then
  assert.match(out.review, /   - Remove Edge Cases: The cart read treats a missing cart as a normal result\./);
  assert.match(out.review, /   - Fail Fast: The cart read returns in silence/);
  assert.doesNotMatch(out.review, / \/ /);
  assert.equal(out.written.counts.kept, 2);
  assert.equal(out.written.counts.unmatchedVerdicts, 1);
});

test("should leave each check on its own when a combine carries no shared summary", () => {
  // given
  const verdicts = [aCombineOf(["CP4", "CP7"], { summary: "" })];

  // when
  const out = rendered([EDGE_CASE, FAIL_FAST], verdicts);

  // then
  assert.doesNotMatch(out.review, / \/ /);
  assert.equal(out.written.counts.kept, 2);
  assert.equal(out.sarif.runs[0].results.length, 2);
});

test("should read a raise of an older verifier as a keep in every report", () => {
  // given
  const verdicts = [{ itemId: "G1", check: "CP4", decision: "raise", confidence: "high", fact: THE_RAISE_FACT }];

  // when
  const out = rendered([EDGE_CASE], verdicts);

  // then
  assert.ok(out.review.includes("   - Confidence: Moderate. To confirm: whether a session can reach checkout with no cart."));
  assert.doesNotMatch(out.review, /raised from/);
  assert.doesNotMatch(out.evidence, /Raised because|raised by the verifier/);
  const result = out.sarif.runs[0].results[0];
  assert.deepEqual([result.rank, result.properties.confidence, result.properties.raised_from, result.properties.raise_fact], [0.6, "moderate", undefined, undefined]);
  assert.equal(out.written.counts.notVerified, 0);
});

test("should keep the judge's confidence when a raise carries no fact", () => {
  // given
  const verdicts = [{ itemId: "G1", check: "CP4", decision: "raise", confidence: "high" }];

  // when
  const out = rendered([EDGE_CASE], verdicts);

  // then
  assert.ok(out.review.includes("   - Confidence: Moderate. To confirm: whether a session can reach checkout with no cart."));
  assert.equal(out.sarif.runs[0].results[0].properties.raised_from, undefined);
});

test("should keep the judge's confidence when a raise names a level that is not above it", () => {
  // given
  const verdicts = [{ itemId: "G1", check: "CP5", decision: "raise", confidence: "moderate", fact: THE_RAISE_FACT }];

  // when
  const out = rendered([HIDDEN_DEPENDENCY], verdicts);

  // then
  assert.equal(out.sarif.runs[0].results[0].properties.confidence, "high");
  assert.doesNotMatch(out.review, /raised from/);
});

test("should keep the judge's confidence when a keep names a level of its own", () => {
  // given
  const verdicts = [{ itemId: "G1", check: "CP4", decision: "keep", confidence: "high" }];

  // when
  const out = rendered([EDGE_CASE], verdicts);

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

const VERIFY_BODY = fs.readFileSync(path.join(workflows, "review-verify.js"), "utf8").replace(/^export const meta = \{[\s\S]*?\n\}\n/, "");

const A_MERGE_RESULT_WITH_1_REFUTED_POSSIBLE_FINDING = {
  verify: { fileForms: { refute: "refute/{number}.md", verifier: "verify/{item}.md" }, list: [[1, [1]]] },
};

const spawnedBy = async args => {
  const spawned = [];
  const agent = async (prompt, options) => {
    spawned.push(options);
    if (options.agentType === "laminar:review-refuter") return { answer: "refuted", line: `${CART_FILE}:21`, rule: "", reason: "the cast is checked by the caller" };
    return { verdicts: [{ possibleFinding: 1, decision: "keep", fact: "line 21 casts the session value with no check" }] };
  };
  const parallel = thunks => Promise.all(thunks.map(thunk => thunk()));
  const pipeline = (items, ...stages) => Promise.all(items.map(async item => {
    let carried = item;
    for (const stage of stages) carried = await stage(carried);
    return carried;
  }));
  const made = new Function("args", "agent", "parallel", "pipeline", "phase", "log", `return (async () => { ${VERIFY_BODY} })()`);
  await made({ merged: A_MERGE_RESULT_WITH_1_REFUTED_POSSIBLE_FINDING, ...args }, agent, parallel, pipeline, () => {}, () => {});
  return spawned.filter(options => options.agentType === "laminar:review-verifier");
};

test("should spawn the verifier with its own model and effort and take the word verifier or the older word reader for either", async () => {
  // given
  const verifyWorkflowArgs = [
    { runFolder: "/runs/checkout" },
    { runFolder: "/runs/checkout", models: { verifier: "sonnet" }, effort: { verifier: "high" } },
    { runFolder: "/runs/checkout", models: { reader: "sonnet" }, effort: { reader: "low" } },
  ];

  // when
  const spawned = (await Promise.all(verifyWorkflowArgs.map(spawnedBy))).map(options => options[0]);

  // then
  assert.deepEqual(spawned.map(options => [options.agentType, options.model, options.effort]), [
    ["laminar:review-verifier", "opus", "medium"],
    ["laminar:review-verifier", "sonnet", "high"],
    ["laminar:review-verifier", "sonnet", "low"],
  ]);
  assert.deepEqual(spawned[0].schema.properties.verdicts.items.properties.decision.enum, ["keep", "lower", "combine", "reject"]);
});
