import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const designScripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");
const reviewScripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { resolveDecidedList } = await import(path.join(designScripts, "plan/DecidedList.mjs"));
const { listFindingEntries } = await import(path.join(designScripts, "plan/FindingList.mjs"));
const { findDecidedDefects } = await import(path.join(designScripts, "check/DecidedCheck.mjs"));
const { readRunFolder } = await import(path.join(designScripts, "round/RunFolder.mjs"));
const { createDesignModel } = await import(path.join(designScripts, "model/DesignModel.mjs"));
const { DecidedResults } = await import(path.join(reviewScripts, "review/render/verdicts/DecidedResults.mjs"));

// A bakery run whose merge combined S2 and S5 on 1 line of OrderDesk#takeOrder, and on 1 line of the class OvenSchedule.
const BAKERY_FOLDER = "src/main/java/org/example/bakery";
const DESK_FILE = `${BAKERY_FOLDER}/OrderDesk.java`;
const OVEN_FILE = `${BAKERY_FOLDER}/OvenSchedule.java`;

const combinedResult = (displayName, scale, file) => ({
  ruleId: "S2", level: "warning", message: { text: `S2 and S5 on ${displayName}` },
  locations: [{ physicalLocation: { artifactLocation: { uri: file }, region: { startLine: 12 } } }],
  properties: { abstraction: displayName, scale, check: "S2", rule_ids: ["S2", "S5"], test_code: false },
});

const REVIEW_TEXT = ["**Run** · repository mode", "## Simplicity", "### Production code", "1. Method `takeOrder` in `OrderDesk`", "   - Prediction Failure / Unnamed Part Failure: takeOrder also counts loaves.", "2. Class `OvenSchedule`", "   - Prediction Failure / Unnamed Part Failure: OvenSchedule also books slots.", "## Limits", ""].join("\n");

const createBakeryRun = () => {
  const folder = createTemporaryFolder("decided-carry-combined-");
  fs.writeFileSync(path.join(folder, "prepare.json"), JSON.stringify({ codeUnderReview: [] }));
  fs.writeFileSync(path.join(folder, "review.md"), REVIEW_TEXT);
  fs.writeFileSync(path.join(folder, "review.sarif"), JSON.stringify({ runs: [{ results: [combinedResult("OrderDesk#takeOrder", "method", DESK_FILE), combinedResult("OvenSchedule", "class", OVEN_FILE)] }] }));
  return readRunFolder(folder, false);
};

const BAKERY_MODEL = {
  version: 1,
  folders: [{ path: BAKERY_FOLDER, kind: "modified", children: [{ name: "OrderDesk.java", kind: "modified" }, { name: "OvenSchedule.java", kind: "modified" }] }],
  classes: [
    { file: DESK_FILE, name: "OrderDesk", methods: [{ name: "takeOrder", parameters: [], returns: "void", body: "same body" }] },
    { file: OVEN_FILE, name: "OvenSchedule", methods: [] },
  ],
  decisions: {},
};

const entry = (displayName, check) => ({ displayName, check, reason: "fix apart", says: "fixed apart" });

const decideOn = (...decided) => resolveDecidedList({ round: null, decided }, createBakeryRun());

test("should read every check of a result the merge combined", () => {
  // given
  const run = createBakeryRun();

  // when
  const checks = run.findings.map(finding => finding.checks);

  // then
  assert.deepEqual(checks, [["S2", "S5"], ["S2", "S5"]]);
});

test("should meet a combined result by its second check and still leave it undecided as a whole", () => {
  // given
  const decided = [entry("OrderDesk#takeOrder", "S5")];

  // when
  const { decisionOfFindingMap, decisionOfFindingCheckMap, defects } = decideOn(...decided);

  // then
  assert.equal(defects.length, 0);
  assert.equal(decisionOfFindingCheckMap.size, 1);
  assert.equal(decisionOfFindingMap.size, 0);
});

test("should decide a combined result as a whole when every check of it holds a decision", () => {
  // given
  const decided = [entry("OrderDesk#takeOrder", "S2"), entry("OrderDesk#takeOrder", "S5")];

  // when
  const { decisionOfFindingMap } = decideOn(...decided);

  // then
  assert.equal(decisionOfFindingMap.size, 1);
});

test("should give a combined result decided on 1 check 1 finding entry per check, with the decision only on that check", () => {
  // given
  const run = createBakeryRun();
  const { decisionOfFindingMap, decisionOfFindingCheckMap } = resolveDecidedList({ round: null, decided: [entry("OrderDesk#takeOrder", "S5")] }, run);

  // when
  const entries = listFindingEntries(createDesignModel(BAKERY_MODEL), run, decisionOfFindingMap, decisionOfFindingCheckMap);

  // then
  assert.deepEqual(entries.map(found => [found.check, found.reason || ""]), [["S2", ""], ["S5", "fix apart"]]);
});

test("should name the check of a combined result in the decided-not-carried sentence", () => {
  // given
  const run = createBakeryRun();
  const { decisionOfFindingCheckMap } = resolveDecidedList({ round: null, decided: [entry("OvenSchedule", "S5")] }, run);

  // when
  const defects = findDecidedDefects(createDesignModel(BAKERY_MODEL), run, decisionOfFindingCheckMap);

  // then
  assert.deepEqual(defects.map(defect => defect.sentence), ["item 2 with the check S5 is decided as fix apart by caller, and decisions.findings holds no object of it"]);
});

// The render: the self-check of a plan whose merge combined S2 and S5 on LoanRenewalController#renewLoan, as run-004 group 2 did, in the bakery.
const renderResult = { check: "S2", combined: { checks: ["S2", "S5"] }, scale: "method", displayName: "OrderDesk#takeOrder", abstraction: { displayName: "OrderDesk#takeOrder" }, file: DESK_FILE, line: 12, inChange: true, reviewedKind: "modified", evidence: [] };

const renderDecision = check => ({ check, scale: "method", displayName: "OrderDesk#takeOrder", formerNames: [], file: DESK_FILE, reason: "fix apart", says: "fixed apart", decidedBy: "caller", plan: 1, source: "findings.json", plannedKind: "modified", classDisplayName: "", classFormerNames: [], linesFingerprint: "", renameMask: [] });

const CHANGE_KINDS = { readKindOfTheFinding: given => given.reviewedKind };

const renderWith = decisions => new DecidedResults({ filePath: "decided-review.json", decisions, overrides: [] }, [renderResult], CHANGE_KINDS);

test("should leave a combined result in the items when only 1 of its checks holds a decision", () => {
  // given
  const decisions = [renderDecision("S5")];

  // when
  const decided = renderWith(decisions);

  // then
  assert.equal(decided.listDecidedFindings().length, 0);
  assert.deepEqual(decided.combinedLeftOpen.map(inPart => inPart.openChecks), [["S2"]]);
});

test("should set a combined result apart as decided when every check of it holds a decision", () => {
  // given
  const decisions = [renderDecision("S2"), renderDecision("S5")];

  // when
  const decided = renderWith(decisions);

  // then
  assert.equal(decided.listDecidedFindings().length, 1);
  assert.equal(decided.combinedLeftOpen.length, 0);
});
