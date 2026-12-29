import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const plugin = path.resolve(here, "../../../../../plugins/laminar/skills");

const { readReviewItems } = await import(path.join(plugin, "design/scripts/check/ReviewItems.mjs"));
const { formatItem } = await import(path.join(plugin, "review/scripts/review/render/sections/ItemText.mjs"));
const { SecondLookOfTheRun } = await import(path.join(plugin, "review/scripts/review/render/verdicts/SecondLookOfTheRun.mjs"));
const { SettledFindings } = await import(path.join(plugin, "review/scripts/review/render/verdicts/SettledFindings.mjs"));
const { buildReaderReport } = await import(path.join(plugin, "review/scripts/review/render/reports/ReaderReport.mjs"));
const { LEFT_OUT_REASONS } = await import(path.join(plugin, "review/scripts/code/index.mjs"));

const LOAN_SERVICE = "lending/src/main/java/com/example/lending/LoanService.java";

const createFinding = fields => ({ checkId: "S2", isJudged: true, file: LOAN_SERVICE, confidence: "high", inChange: true, ...fields });

const classFinding = createFinding({ id: "F1", judgeType: "judge-simplicity-class", line: 12, shownName: "LoanService", scale: "class", summary: "The name promises loans while the class also prices the late fees." });

const methodFinding = createFinding({ id: "F2", judgeType: "judge-simplicity-method", line: 30, shownName: "LoanService#extend", scale: "method", enclosingName: "LoanService", summary: "The method takes 6 loose values of 1 loan." });

const moduleConsideration = createFinding({
  id: "F3", checkId: "S1", judgeType: "judge-simplicity-decision", file: "lending/", line: 0, shownName: "lending/", scale: "module",
  summary: "The due date rule lives in the lending module and in the catalog module.",
  consider: "Must both modules always give the same due date, or is the copy kept on purpose?",
});

const createGroup = (finding, order) => ({ id: `G${order + 1}`, file: finding.file, line: finding.line, shownName: finding.shownName, scale: finding.scale, inChange: true, findings: [finding] });

const renderReview = (findings, leftOutFiles = []) => {
  const secondLook = new SecondLookOfTheRun({});
  const settled = new SettledFindings(findings.map(createGroup), secondLook, { matchingKeyPlacesOf: () => [] });
  return buildReaderReport({ banner: "**Run**", changeSummary: "The change created class `LoanService`, in 1 file.", settled, covered: [], leftOutFiles });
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
