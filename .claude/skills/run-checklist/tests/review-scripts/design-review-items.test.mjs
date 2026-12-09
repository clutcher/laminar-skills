import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const plugin = path.resolve(here, "../../../../../plugins/laminar/skills");

const { readReviewItems } = await import(path.join(plugin, "design/scripts/check/ReviewItems.mjs"));
const { formatItem } = await import(path.join(plugin, "review/scripts/review/render/sections/ItemText.mjs"));
const { SettledFindings } = await import(path.join(plugin, "review/scripts/review/render/verdicts/SettledFindings.mjs"));
const { buildReaderReport } = await import(path.join(plugin, "review/scripts/review/render/reports/ReaderReport.mjs"));
const { LEFT_OUT_REASONS } = await import(path.join(plugin, "review/scripts/code/index.mjs"));

const LOAN_SERVICE = "lending/src/main/java/com/example/lending/LoanService.java";

const classFinding = {
  check: "S2", file: LOAN_SERVICE, line: 12, displayName: "LoanService", scale: "CLASS",
  abstraction: { scale: "CLASS", name: "LoanService", displayName: "LoanService" },
  summary: "The name promises loans while the class also prices the late fees.",
  direction: "Move the fee pricing into its own part.",
  confidence: "high", inChange: true,
};

const methodFinding = {
  check: "S2", file: LOAN_SERVICE, line: 30, displayName: "LoanService#extend", scale: "METHOD",
  abstraction: { scale: "METHOD", name: "extend", displayName: "LoanService#extend", enclosing: "LoanService" },
  summary: "The method takes 6 loose values of 1 loan.",
  direction: "Pass the loan as 1 value.",
  confidence: "high", inChange: true,
};

const moduleConsideration = {
  check: "S1", file: "lending/", line: 0, displayName: "lending/", scale: "MODULE",
  abstraction: { scale: "MODULE", name: "lending/", displayName: "lending/" },
  summary: "The due date rule lives in the lending module and in the catalog module.",
  direction: "Keep the rule in the lending module.",
  confidence: "high", consider: "Must both modules always give the same due date, or is the copy kept on purpose?", inChange: true,
};

const groupsOf = (...findings) => findings.map((finding, order) => ({ id: `G${order + 1}`, file: finding.file, line: finding.line, displayName: finding.displayName, scale: finding.scale, inChange: finding.inChange, possibleFindings: [finding] }));

const keepEvery = groups => new Map(groups.map(group => [group.id, [{ itemId: group.id, check: group.possibleFindings[0].check, decision: "keep" }]]));

const renderReview = (findings, leftOutFiles = []) => {
  const groups = groupsOf(...findings);
  return buildReaderReport({ banner: "**Run**", changeSummary: "The change created class `LoanService`, in 1 file.", settled: new SettledFindings(groups, keepEvery(groups)), covered: [], leftOutFiles });
};

test("should read back the number and the scale of an item when formatItem writes its head", () => {
  // given
  const itemText = formatItem([classFinding], 3);

  // when
  const items = readReviewItems(itemText);

  // then
  assert.deepEqual(items, [{ number: 3, scale: "class" }]);
});

test("should read every item of a rendered review.md with its scale when it holds findings and a consideration", () => {
  // given
  const reviewText = renderReview([classFinding, methodFinding, moduleConsideration]);

  // when
  const items = readReviewItems(reviewText);

  // then
  assert.deepEqual(items.map(item => item.scale).sort(), ["class", "method", "module"]);
  assert.deepEqual(items.map(item => item.number), [1, 2, 3]);
});

test("should read no item when review.md holds no finding", () => {
  // given
  const reviewText = renderReview([]);

  // when
  const items = readReviewItems(reviewText);

  // then
  assert.deepEqual(items, []);
});

test("should read the considerations when review.md holds only items to consider", () => {
  // given
  const reviewText = renderReview([moduleConsideration]);

  // when
  const items = readReviewItems(reviewText);

  // then
  assert.match(reviewText, /^## To consider$/m);
  assert.deepEqual(items, [{ number: 1, scale: "module" }]);
});

test("should read no item from the Not read line when review.md names a file the review cannot read", () => {
  // given
  const reviewText = renderReview([classFinding], [{ path: "lending/build.gradle", reason: LEFT_OUT_REASONS.NO_LANGUAGE_DRIVER }]);

  // when
  const items = readReviewItems(reviewText);

  // then
  assert.match(reviewText, /^\*\*Not read\*\* · /m);
  assert.deepEqual(items, [{ number: 1, scale: "class" }]);
});
