import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const designScripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { readItemChecksOfTheReview, readRunFolder } = await import(path.join(designScripts, "round/RunFolder.mjs"));

const HIVE_LOG_FILE = "src/main/java/com/example/apiary/HiveLog.java";

const SCALE_CLASS = "class";

const SCALE_METHOD = "method";

const RULES = [
  { id: "S2", name: "Prediction Failure" },
  { id: "S5", name: "Unnamed Part Failure" },
  { id: "S6", name: "Open Construct Overload" },
  { id: "CP1", name: "Exclude Illegal States" },
  { id: "P3", name: "Excess Retrieval" },
];

const REVIEW_TEXT = [
  "**Run** · repository mode",
  "## Simplicity",
  "### Production code",
  "1. Method `recordInspection` in `HiveLog`",
  "   - Unnamed Part Failure: Weighing the frames is a detail of the inspection with no name of its own.",
  "   - Open Construct Overload: At the save the reader holds a loop over the frames and 2 checks of the brood.",
  "   - Directions:",
  "     - Unnamed Part Failure: Restore single level of abstraction: move the low-level steps into a named method.",
  "     - Open Construct Overload: Restore single level of abstraction: return early, or move the nested block into a named method.",
  "",
  "2. Class `HiveLog`",
  "   - Prediction Failure: HiveLog predicts a log of hives, but it also schedules the next visit.",
  "   - Direction: Encapsulate: change the code to do what the name says, or rename it where the code is right.",
  "",
  "## Correctness · Prevention",
  "### Production code",
  "3. Method `recordInspection` in `HiveLog`",
  "   - Exclude Illegal States: The queen status is free text, so a caller can store any other word.",
  "   - Direction: Encapsulate: use 1 closed set of values; a type for each case only where a business rule forbids a field.",
  "",
  "## Performance",
  "### Production code",
  "4. Method `recordInspection` in `HiveLog`",
  "   - Excess Retrieval: Every inspection of the apiary is read to use the last one of 1 hive.",
  "   - Direction: Encapsulate: select only the fields or rows the operation uses.",
  "",
  "## Limits",
  "",
].join("\n");

const createSarifResult = (displayName, scale, check, line, summary) => ({
  ruleId: check, level: "warning", baselineState: "new", message: { text: `${RULES.find(rule => rule.id === check).name}: ${summary}` },
  locations: [{ physicalLocation: { artifactLocation: { uri: HIVE_LOG_FILE }, region: { startLine: line } } }],
  properties: { abstraction: displayName, scale, check, test_code: false },
});

// review.sarif lists its results by check, so the class result of item 2 stands before the 2 checks of item 1.
const RESULTS_IN_CHECK_ORDER = [
  createSarifResult("HiveLog", SCALE_CLASS, "S2", 8, "HiveLog predicts a log of hives, but it also schedules the next visit."),
  createSarifResult("HiveLog#recordInspection", SCALE_METHOD, "S5", 21, "Weighing the frames is a detail of the inspection with no name of its own."),
  createSarifResult("HiveLog#recordInspection", SCALE_METHOD, "S6", 24, "At the save the reader holds a loop over the frames and 2 checks of the brood."),
  createSarifResult("HiveLog#recordInspection", SCALE_METHOD, "CP1", 30, "The queen status is free text, so a caller can store any other word."),
  createSarifResult("HiveLog#recordInspection", SCALE_METHOD, "P3", 19, "Every inspection of the apiary is read to use the last one of 1 hive."),
];

const createRunFolder = () => {
  const folder = createTemporaryFolder("design-join-by-check-");
  fs.writeFileSync(path.join(folder, "prepare.json"), JSON.stringify({ codeUnderReview: [{ displayName: "HiveLog", scale: "CLASS", checks: [{ id: "S2" }] }, { displayName: "HiveLog#recordInspection", scale: "METHOD", checks: ["S5", "S6", "CP1", "P3"].map(id => ({ id })) }] }));
  fs.writeFileSync(path.join(folder, "review.md"), REVIEW_TEXT);
  fs.writeFileSync(path.join(folder, "review.sarif"), JSON.stringify({ runs: [{ tool: { driver: { name: "laminar-review", rules: RULES } }, results: RESULTS_IN_CHECK_ORDER }] }));
  return folder;
};

const readChecksOfEveryItem = run => run.items.map(item => [item.number, item.findings.map(finding => finding.check)]);

test("should join each finding to the item that holds its check when review.sarif lists the findings by check", () => {
  // given
  const folder = createRunFolder();

  // when
  const run = readRunFolder(folder, false);

  // then
  assert.deepEqual(readChecksOfEveryItem(run), [[1, ["S5", "S6"]], [2, ["S2"]], [3, ["CP1"]], [4, ["P3"]]]);
});

test("should say that an item holds a check only where a point of the item names that check", () => {
  // given
  const folder = createRunFolder();

  // when
  const itemChecks = readItemChecksOfTheReview(path.join(folder, "review.md"));

  // then
  assert.deepEqual([itemChecks.holdsTheCheck(1, "S6"), itemChecks.holdsTheCheck(3, "CP1"), itemChecks.holdsTheCheck(3, "P3"), itemChecks.holdsTheCheck(4, "CP1"), itemChecks.hasTheItem(9)], [true, true, false, false, false]);
});

test("should join no finding whose check no item of its name holds", () => {
  // given
  const folder = createRunFolder();
  const reviewWithoutThePerformanceItem = REVIEW_TEXT.slice(0, REVIEW_TEXT.indexOf("## Performance"));
  fs.writeFileSync(path.join(folder, "review.md"), reviewWithoutThePerformanceItem);

  // when
  const run = readRunFolder(folder, false);

  // then
  assert.deepEqual(readChecksOfEveryItem(run), [[1, ["S5", "S6"]], [2, ["S2"]], [3, ["CP1"]]]);
});
