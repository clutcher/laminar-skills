import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const designScripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { readItemChecksOfTheReview, readRunFolder } = await import(path.join(designScripts, "round/RunFolder.mjs"));
const { resolveDecidedList } = await import(path.join(designScripts, "plan/DecidedList.mjs"));
const { listFindingEntries } = await import(path.join(designScripts, "plan/FindingList.mjs"));
const { findDecidedDefects } = await import(path.join(designScripts, "check/DecidedCheck.mjs"));
const { listFindingSteps } = await import(path.join(designScripts, "migration/FindingSteps.mjs"));
const { createDesignModel } = await import(path.join(designScripts, "model/DesignModel.mjs"));

const APIARY_FOLDER = "src/main/java/com/example/apiary";

const HIVE_LOG_FILE = `${APIARY_FOLDER}/HiveLog.java`;

const SCALE_CLASS = "class";

const SCALE_METHOD = "method";

const RULES = [
  { id: "S2", name: "Prediction Failure" },
  { id: "S5", name: "Unnamed Part Failure" },
  { id: "CP1", name: "Exclude Illegal States" },
  { id: "P3", name: "Excess Retrieval" },
];

// The review folds the class results of HiveLog into the method items whose claim they share: item 1 names the class under Also in for its S5, item 3 names the method setQueenStatus under Also in for its CP1, and item 4 names the class under Also in for its P3. The class HiveLog keeps its own item 2 for S2.
const REVIEW_TEXT = [
  "**Run** · repository mode",
  "## Simplicity",
  "### Production code",
  "1. Method `recordInspection` in `HiveLog`",
  "   - Unnamed Part Failure: Weighing the frames is a detail of the inspection with no name of its own.",
  "   - Direction: Restore single level of abstraction: move the low-level steps into a named method.",
  "   - Also in `HiveLog`.",
  "",
  "2. Class `HiveLog`",
  "   - Prediction Failure: HiveLog predicts a log of hives, but it also schedules the next visit.",
  "   - Direction: Encapsulate: change the code to do what the name says, or rename it where the code is right.",
  "",
  "## Correctness · Prevention",
  "### Production code",
  "3. Class `QueenRecord`",
  "   - Exclude Illegal States: The queen status is free text, so a caller can store any other word.",
  "   - Direction: Encapsulate: use 1 closed set of values; a type for each case only where a business rule forbids a field.",
  "   - Also in `HiveLog#setQueenStatus`.",
  "",
  "## Performance",
  "### Production code",
  "4. Method `recordInspection` in `HiveLog`",
  "   - Excess Retrieval: Every inspection of the apiary is read to use the last one of 1 hive.",
  "   - Direction: Encapsulate: select only the fields or rows the operation uses.",
  "   - Also in `HiveLog`.",
  "",
  "5. Method `listVisits` in `HiveLog`",
  "   - Excess Retrieval: Every visit of the apiary is read to count the visits of 1 hive.",
  "   - Direction: Encapsulate: select only the fields or rows the operation uses.",
  "   - Also in `HiveLog#listQueens`.",
  "",
  "## Limits",
  "",
].join("\n");

const createSarifResult = (displayName, scale, check, line, summary) => ({
  ruleId: check, level: "warning", baselineState: "new", message: { text: `${RULES.find(rule => rule.id === check).name}: ${summary}` },
  locations: [{ physicalLocation: { artifactLocation: { uri: HIVE_LOG_FILE }, region: { startLine: line } } }],
  properties: { abstraction: displayName, scale, check, test_code: false },
});

// Each folded result says its claim in its own words, so no item prints its message.
const RESULTS = [
  createSarifResult("HiveLog", SCALE_CLASS, "S2", 8, "HiveLog predicts a log of hives, but it also schedules the next visit."),
  createSarifResult("HiveLog", SCALE_CLASS, "S5", 8, "The class weighs frames among the steps of the log."),
  createSarifResult("HiveLog#recordInspection", SCALE_METHOD, "S5", 21, "Weighing the frames is a detail of the inspection with no name of its own."),
  createSarifResult("QueenRecord", SCALE_CLASS, "CP1", 3, "The queen status is free text, so a caller can store any other word."),
  createSarifResult("HiveLog#setQueenStatus", SCALE_METHOD, "CP1", 40, "The setter takes any text as the queen status."),
  createSarifResult("HiveLog", SCALE_CLASS, "P3", 8, "Recording 1 inspection reads all inspections of the apiary."),
  createSarifResult("HiveLog#recordInspection", SCALE_METHOD, "P3", 19, "Every inspection of the apiary is read to use the last one of 1 hive."),
  createSarifResult("HiveLog#listVisits", SCALE_METHOD, "P3", 50, "Every visit of the apiary is read to count the visits of 1 hive."),
  createSarifResult("HiveLog#listQueens", SCALE_METHOD, "P3", 60, "The queens of every hive are read to list those of 1 hive."),
];

const createRunFolder = () => {
  const folder = createTemporaryFolder("design-join-scales-");
  fs.writeFileSync(path.join(folder, "prepare.json"), JSON.stringify({ codeUnderReview: [] }));
  fs.writeFileSync(path.join(folder, "review.md"), REVIEW_TEXT);
  fs.writeFileSync(path.join(folder, "review.sarif"), JSON.stringify({ runs: [{ tool: { driver: { name: "laminar-review", rules: RULES } }, results: RESULTS }] }));
  return folder;
};

const readNumberOfFindingMap = run => new Map(run.items.flatMap(item => item.findings.map(finding => [`${finding.check} ${finding.displayName}`, item.number])));

const APIARY_MODEL = {
  version: 1,
  folders: [{ path: APIARY_FOLDER, kind: "modified", innerAbstractions: [{ name: "HiveLog.java", kind: "modified" }] }],
  classes: [{ file: HIVE_LOG_FILE, name: "HiveLog", methods: [{ name: "setQueenStatus", parameters: [], returns: "void", body: "same body" }] }],
  decisions: { findings: [] },
};

const decideOn = (run, ...keys) => resolveDecidedList({ round: null, decided: keys.map(([displayName, check]) => ({ displayName, check, reason: "fix apart", says: "fixed apart" })) }, run);

test("should give no number to a class finding that the review folds under the Also in of a method item", () => {
  // given
  const folder = createRunFolder();

  // when
  const run = readRunFolder(folder, false);

  // then
  const numberOfFindingMap = readNumberOfFindingMap(run);
  assert.deepEqual([numberOfFindingMap.get("P3 HiveLog#recordInspection"), numberOfFindingMap.has("P3 HiveLog")], [4, false]);
});

test("should give a class finding whose name a method item prints under Also in neither that item nor the class item of another check", () => {
  // given
  const folder = createRunFolder();

  // when
  const run = readRunFolder(folder, false);

  // then
  const numberOfFindingMap = readNumberOfFindingMap(run);
  assert.deepEqual([numberOfFindingMap.get("S2 HiveLog"), numberOfFindingMap.get("S5 HiveLog#recordInspection"), numberOfFindingMap.has("S5 HiveLog")], [2, 1, false]);
});

test("should give no number to a method finding that the review folds under the Also in of a class item", () => {
  // given
  const folder = createRunFolder();

  // when
  const run = readRunFolder(folder, false);

  // then
  const numberOfFindingMap = readNumberOfFindingMap(run);
  assert.deepEqual([numberOfFindingMap.get("CP1 QueenRecord"), numberOfFindingMap.has("CP1 HiveLog#setQueenStatus")], [3, false]);
});

test("should join a method finding to the 1 method item of its check that names it under Also in", () => {
  // given
  const folder = createRunFolder();

  // when
  const run = readRunFolder(folder, false);

  // then
  assert.equal(readNumberOfFindingMap(run).get("P3 HiveLog#listQueens"), 5);
});

test("should ask no object of decisions.findings for a decided class finding that no item of its scale shows", () => {
  // given
  const run = readRunFolder(createRunFolder(), false);
  const { decisionOfFindingCheckMap } = decideOn(run, ["HiveLog", "P3"]);

  // when
  const defects = findDecidedDefects(createDesignModel(APIARY_MODEL), run, decisionOfFindingCheckMap);

  // then
  assert.deepEqual(defects, []);
});

test("should carry a decided class finding that no item of its scale shows in findings.json by its finding key", () => {
  // given
  const run = readRunFolder(createRunFolder(), false);
  const { decisionOfFindingMap, decisionOfFindingCheckMap } = decideOn(run, ["HiveLog", "P3"]);

  // when
  const entries = listFindingEntries(createDesignModel(APIARY_MODEL), run, decisionOfFindingMap, decisionOfFindingCheckMap);

  // then
  const classEntries = entries.filter(entry => entry.scale === SCALE_CLASS).map(({ number, check, displayName, reason }) => ({ number, check, displayName, reason }));
  assert.deepEqual(classEntries, [{ number: null, check: "S5", displayName: "HiveLog", reason: undefined }, { number: null, check: "P3", displayName: "HiveLog", reason: "fix apart" }]);
});

test("should still ask the object of its item for a decided class finding that an item of its scale shows", () => {
  // given
  const run = readRunFolder(createRunFolder(), false);
  const { decisionOfFindingCheckMap } = decideOn(run, ["HiveLog", "S2"]);

  // when
  const defects = findDecidedDefects(createDesignModel(APIARY_MODEL), run, decisionOfFindingCheckMap);

  // then
  assert.deepEqual(defects.map(defect => [defect.code, defect.name]), [["decided-not-carried", "HiveLog"]]);
});

test("should give a finding that no item of its scale shows a no-step line and no defect of another item", () => {
  // given
  const folder = createRunFolder();
  const run = readRunFolder(folder, false);
  const model = createDesignModel(APIARY_MODEL);
  const entries = listFindingEntries(model, run, new Map()).filter(entry => entry.displayName === "HiveLog#setQueenStatus" || entry.displayName === "HiveLog");

  // when
  const { findingSteps, noStepLines, defects } = listFindingSteps(model, [], entries, readItemChecksOfTheReview(path.join(folder, "review.md")));

  // then
  assert.deepEqual([findingSteps.length, defects.length, noStepLines.map(line => [line.check, line.displayName, line.why])], [0, 0, [
    ["S5", "HiveLog", "no item of its scale in review.md"],
    ["CP1", "HiveLog#setQueenStatus", "no item of its scale in review.md"],
    ["P3", "HiveLog", "no item of its scale in review.md"],
  ]]);
});
