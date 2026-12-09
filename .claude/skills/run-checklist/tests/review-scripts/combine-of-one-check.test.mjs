import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { MergeStep } = await import(path.join(scripts, "review/merge/MergeStep.mjs"));
const { RenderStep } = await import(path.join(scripts, "review/render/RenderStep.mjs"));
const { formatCodeUnderReviewText } = await import(path.join(scripts, "review/prepare/formats/CodeUnderReviewText.mjs"));
const { readJudgeType } = await import(path.join(scripts, "checks/JudgeType.mjs"));
const { UNMATCHED_REASONS } = await import(path.join(scripts, "review/render/verdicts/SettledFindings.mjs"));

const ORDER_FILE = "shop/src/main/java/com/shop/orders/OrderHistoryService.java";

const ORDER_LINES = [
  "30: List<Order> listOrdersOfCustomer(CustomerId customerId) {",
  "31: List<Order> orders = orderRepository.findAll();",
  "32: orders.forEach(order -> order.lines().size());",
  "33: return orders.stream().filter(order -> order.customerId().equals(customerId)).toList();",
  "34: }",
];

const THE_DISPLAY_NAME = "OrderHistoryService#listOrdersOfCustomer";

const codeUnderReviewOf = track => ({
  id: "U1",
  abstractionId: "A1",
  displayName: THE_DISPLAY_NAME,
  name: "listOrdersOfCustomer",
  enclosing: "OrderHistoryService",
  path: ORDER_FILE,
  lines: null,
  scale: "METHOD",
  track,
  judgeType: readJudgeType({ track, scale: "METHOD" }),
  checks: ["P3", "CP3", "CP4", "CP7"].map(check => ({ id: check, name: check, fields: [] })),
});

const possibleFindingOf = (check, group, line, summary) => ({
  codeUnderReviewId: "U1",
  check,
  abstraction: { scale: "METHOD", name: "listOrdersOfCustomer", displayName: THE_DISPLAY_NAME, enclosing: "OrderHistoryService" },
  file: ORDER_FILE,
  line,
  summary,
  sentence: summary,
  evidence: [{ file: ORDER_FILE, lines: [line] }],
  group,
  direction: "",
  confidence: "high",
  whatWouldConfirm: "",
});

const PERFORMANCE = "Performance";
const PREVENTION = "Correctness · Prevention";

const EVERY_ORDER_READ = possibleFindingOf("P3", PERFORMANCE, 31, "The method reads every order of the shop to answer for 1 customer.");
const EVERY_ORDER_FILTERED = possibleFindingOf("P3", PERFORMANCE, 33, "The method filters the orders of 1 customer in memory after it read them all.");

const ORDER_LIST_HANDED_OUT = possibleFindingOf("CP3", PREVENTION, 31, "The method hands out the list it read, so a caller can change it.");
const ORDER_LINES_TOUCHED = possibleFindingOf("CP3", PREVENTION, 32, "The method touches the lines of each order of that list.");
const ORDER_LIST_RETURNED = possibleFindingOf("CP3", PREVENTION, 33, "The method returns a list built from that list.");
const MISSING_CUSTOMER = possibleFindingOf("CP4", PREVENTION, 33, "The method treats a missing customer id as a normal result.");
const SILENT_CUSTOMER = possibleFindingOf("CP7", PREVENTION, 33, "The method returns in silence when the customer id is missing.");

const THE_SHARED_SUMMARY = "The method reads every order of the shop and keeps those of 1 customer, where the store could read only those.";

const runFolderWith = (track, findings, verdicts) => {
  const folder = createTemporaryFolder("laminar-combine-of-one-check-test-");
  const codeUnderReview = codeUnderReviewOf(track);
  fs.mkdirSync(path.join(folder, "returns"), { recursive: true });
  fs.mkdirSync(path.join(folder, "code-under-review"), { recursive: true });
  fs.writeFileSync(path.join(folder, "review-abstractions.json"), JSON.stringify({
    mode: "REPOSITORY",
    modeReason: "the tree holds every path of the change",
    counts: { files: 1, abstractions: 1 },
    excluded: [],
    abstractions: [{ id: "A1", path: ORDER_FILE, children: [], slice: { need: "OWN", sections: [{ section: "ownLines", lines: ORDER_LINES }] } }],
    abstractionsOfTheChange: [],
  }));
  fs.writeFileSync(path.join(folder, "prepare.json"), JSON.stringify({ mode: "REPOSITORY", target: "/tmp/laminar-review/target", notAnswered: [], counts: { codeUnderReview: 1 }, codeUnderReview: [codeUnderReview] }));
  fs.writeFileSync(path.join(folder, `code-under-review/U1-${codeUnderReview.judgeType}.md`), formatCodeUnderReviewText({ ...codeUnderReview, slice: { sections: [{ section: "ownLines", lines: ORDER_LINES }] } }));
  fs.writeFileSync(path.join(folder, "returns", "possible-findings.json"), JSON.stringify({ findings, notRun: [] }));
  fs.writeFileSync(path.join(folder, "returns", "verdicts.json"), JSON.stringify({ verifierVerdict: "The change adds the order history of a customer.", verdicts }));
  return folder;
};

const rendered = (track, findings, verdicts) => {
  const folder = runFolderWith(track, findings, verdicts);
  const merged = new MergeStep(folder, path.join(folder, "returns", "possible-findings.json")).run().writeTo();
  const written = new RenderStep(folder, path.join(folder, "returns", "verdicts.json")).run().writeTo();
  const out = {
    merged,
    written,
    review: fs.readFileSync(path.join(folder, "review.md"), "utf8"),
    evidence: fs.readFileSync(path.join(folder, "review-evidence.md"), "utf8"),
    sarif: JSON.parse(fs.readFileSync(path.join(folder, "review.sarif"), "utf8")),
  };
  fs.rmSync(folder, { recursive: true, force: true });
  return out;
};

const aCombineOn = (possibleFinding, checks, fields) => ({ possibleFinding, decision: "combine", checks, summary: THE_SHARED_SUMMARY, fact: "line 31 reads every order", ...(fields || {}) });

const readVerdictsWithNoItem = evidence => evidence.split("## Verdicts with no item")[1].split("\n## ")[0].trim();

test("should keep 1 finding with the shared summary when the verifier combines 2 possible findings of 1 check", () => {
  // given
  const verdicts = [aCombineOn(1, ["P3"])];

  // when
  const out = rendered("PERFORMANCE", [EVERY_ORDER_READ, EVERY_ORDER_FILTERED], verdicts);

  // then
  assert.equal(out.merged.counts.items, 1);
  assert.equal(out.written.counts.kept, 1);
  assert.equal(out.written.counts.unmatchedVerdicts, 0);
  const results = out.sarif.runs[0].results;
  assert.equal(results.length, 1);
  assert.equal(results[0].ruleId, "P3");
  assert.match(out.review, new RegExp(`   - Excess Retrieval: ${THE_SHARED_SUMMARY}`));
  assert.ok(out.evidence.includes("Combined by the verifier: P3 Excess Retrieval"));
});

test("should keep 1 finding when the verifier combines 3 possible findings of 1 check", () => {
  // given
  const verdicts = [aCombineOn(2, ["CP3"])];

  // when
  const out = rendered("PREVENTION", [ORDER_LIST_HANDED_OUT, ORDER_LINES_TOUCHED, ORDER_LIST_RETURNED], verdicts);

  // then
  assert.equal(out.written.counts.kept, 1);
  assert.equal(out.sarif.runs[0].results.length, 1);
  assert.equal(out.written.counts.unmatchedVerdicts, 0);
});

test("should keep 1 finding that names both checks when the verifier combines 2 possible findings of 2 checks", () => {
  // given
  const verdicts = [aCombineOn(1, ["CP4", "CP7"])];

  // when
  const out = rendered("PREVENTION", [MISSING_CUSTOMER, SILENT_CUSTOMER], verdicts);

  // then
  assert.equal(out.written.counts.kept, 1);
  assert.deepEqual(out.sarif.runs[0].results[0].properties.rule_ids, ["CP4", "CP7"]);
  assert.match(out.review, new RegExp(`   - Remove Edge Cases / Fail Fast: ${THE_SHARED_SUMMARY}`));
});

test("should report a combine of 1 possible finding and keep each possible finding on its own", () => {
  // given
  const verdicts = [aCombineOn(1, ["CP4"]), { possibleFinding: 2, decision: "keep", fact: "line 33 returns in silence" }];

  // when
  const out = rendered("PREVENTION", [MISSING_CUSTOMER, SILENT_CUSTOMER], verdicts);

  // then
  assert.equal(out.written.counts.kept, 2);
  assert.equal(out.written.counts.unmatchedVerdicts, 1);
  assert.equal(readVerdictsWithNoItem(out.evidence), `- 1, CP4: ${UNMATCHED_REASONS.COMBINE_OF_ONE_POSSIBLE_FINDING}`);
});

test("should report a combine with no shared summary and keep each possible finding on its own", () => {
  // given
  const verdicts = [aCombineOn(1, ["P3"], { summary: "" })];

  // when
  const out = rendered("PERFORMANCE", [EVERY_ORDER_READ, EVERY_ORDER_FILTERED], verdicts);

  // then
  assert.equal(out.written.counts.kept, 2);
  assert.equal(out.written.counts.unmatchedVerdicts, 1);
  assert.equal(readVerdictsWithNoItem(out.evidence), `- 1, P3: ${UNMATCHED_REASONS.COMBINE_WITH_NO_SUMMARY}`);
});

test("should still report a combine that names a possible finding no item holds", () => {
  // given
  const verdicts = [aCombineOn(9, ["P3"])];

  // when
  const out = rendered("PERFORMANCE", [EVERY_ORDER_READ, EVERY_ORDER_FILTERED], verdicts);

  // then
  assert.equal(out.written.counts.kept, 2);
  assert.equal(out.written.counts.unmatchedVerdicts, 1);
  assert.equal(readVerdictsWithNoItem(out.evidence), `- 9, P3: ${UNMATCHED_REASONS.NO_POSSIBLE_FINDING}`);
});

const THE_STORE_QUESTION = "Does the store hold an index by customer that a read of 1 customer could use?";

const EVERY_ORDER_CONSIDERED = { ...possibleFindingOf("P3", PERFORMANCE, 31, "The method reads every order where an index by customer may exist."), consider: THE_STORE_QUESTION };

const readSarifConsiderations = sarif => sarif.runs[0].results.filter(result => result.level === "note");

test("should keep a consideration of the combined check to consider when the verifier combines 2 possible findings of that check", () => {
  // given
  const verdicts = [aCombineOn(1, ["P3"])];

  // when
  const out = rendered("PERFORMANCE", [EVERY_ORDER_READ, EVERY_ORDER_FILTERED, EVERY_ORDER_CONSIDERED], verdicts);

  // then
  assert.equal(out.written.counts.kept, 1);
  assert.equal(out.written.counts.considered, 1);
  assert.equal(out.written.counts.unmatchedVerdicts, 0);
  const considerations = readSarifConsiderations(out.sarif);
  assert.equal(considerations.length, 1);
  assert.equal(considerations[0].message.text, `Excess Retrieval: ${THE_STORE_QUESTION}`);
  assert.equal(out.sarif.runs[0].results.length, 2);
});

test("should report a combine of 1 possible finding and 1 consideration and keep the consideration to consider", () => {
  // given
  const verdicts = [aCombineOn(1, ["P3"])];

  // when
  const out = rendered("PERFORMANCE", [EVERY_ORDER_READ, EVERY_ORDER_CONSIDERED], verdicts);

  // then
  assert.equal(out.written.counts.kept, 1);
  assert.equal(out.written.counts.considered, 1);
  assert.equal(out.written.counts.unmatchedVerdicts, 1);
  assert.equal(readVerdictsWithNoItem(out.evidence), `- 1, P3: ${UNMATCHED_REASONS.COMBINE_OF_ONE_POSSIBLE_FINDING}`);
  assert.equal(readSarifConsiderations(out.sarif)[0].message.text, `Excess Retrieval: ${THE_STORE_QUESTION}`);
});
