import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findNameFindingOnKeptNameDefects } = await import(path.join(scripts, "check/NameFindingsOnKeptNames.mjs"));

const LOAN_DESK_TEST_FILE = "src/test/java/library/loans/LoanDeskTest.java";

const KEPT_NAME_MESSAGE_END = "says the name predicts behavior the code does not have, and the model keeps the name countOpenLoans, so a writer can only change the body; give the new name by `oldName`, or answer with the change of the body that makes the name true";

const COUNT_OPEN_LOANS = { visibility: "private", name: "countOpenLoans", parameters: [], returns: "int", body: "return loans.countWithStatus(OPEN) + loans.countWithStatus(OVERDUE);" };

const createTheModel = (methods, extra = {}) => createDesignModel({
  version: 1,
  folders: [{ path: "src/test/java/library/loans", kind: "modified", innerAbstractions: [{ name: "LoanDeskTest.java", kind: "modified" }] }],
  classes: [{ file: LOAN_DESK_TEST_FILE, kindWord: "class", name: "LoanDeskTest", exposed: false, methods, ...extra }],
  decisions: {},
});

const createTheEntry = (displayName, given = {}) => ({ number: 41, check: "S2", displayName, scale: "method", file: LOAN_DESK_TEST_FILE, testCode: true, group: 2, ...given });

const listSentences = defects => defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path} ${defect.sentence}`);

test("should report a recheck case when a prediction failure on a method gets a step and the model keeps its name", () => {
  // given
  const model = createTheModel([COUNT_OPEN_LOANS]);

  // when
  const defects = findNameFindingOnKeptNameDefects(model, [createTheEntry("LoanDeskTest#countOpenLoans")]);

  // then
  assert.deepEqual(listSentences(defects), [`name-finding-on-kept-name true classes[0].methods[0] finding 41 (S2) on LoanDeskTest#countOpenLoans ${KEPT_NAME_MESSAGE_END}`]);
});

test("should report nothing when the model renames the method by oldName", () => {
  // given
  const model = createTheModel([{ ...COUNT_OPEN_LOANS, name: "countUnreturnedLoans", oldName: "countOpenLoans" }]);

  // when
  const defects = findNameFindingOnKeptNameDefects(model, [createTheEntry("LoanDeskTest#countOpenLoans")]);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when the decided list gives the finding a reason", () => {
  // given
  const model = createTheModel([COUNT_OPEN_LOANS]);

  // when
  const defects = findNameFindingOnKeptNameDefects(model, [createTheEntry("LoanDeskTest#countOpenLoans", { reason: "fix apart", says: "the test helper is renamed with its test class", decidedBy: "user" })]);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when a finished group of the plan before fixed the finding", () => {
  // given
  const model = createTheModel([COUNT_OPEN_LOANS]);

  // when
  const defects = findNameFindingOnKeptNameDefects(model, [createTheEntry("LoanDeskTest#countOpenLoans", { fixedBy: { plan: 1, group: 2 } })]);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing for a finding of another check on the kept name", () => {
  // given
  const model = createTheModel([COUNT_OPEN_LOANS]);

  // when
  const defects = findNameFindingOnKeptNameDefects(model, [createTheEntry("LoanDeskTest#countOpenLoans", { check: "S5" })]);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing for a prediction failure on a local variable, which no key of the model names", () => {
  // given
  const model = createTheModel([COUNT_OPEN_LOANS]);

  // when
  const defects = findNameFindingOnKeptNameDefects(model, [createTheEntry("open in LoanDeskTest#countOpenLoans", { scale: "variable" })]);

  // then
  assert.deepEqual(defects, []);
});

test("should report a recheck case on a kept field at the variable scale", () => {
  // given
  const model = createTheModel([], { fields: [{ name: "openLoans", type: "int" }] });

  // when
  const defects = findNameFindingOnKeptNameDefects(model, [createTheEntry("LoanDeskTest#openLoans", { scale: "variable" })]);

  // then
  assert.deepEqual(listSentences(defects).map(sentence => sentence.split(" says ")[0]), ["name-finding-on-kept-name true classes[0].fields[0] finding 41 (S2) on LoanDeskTest#openLoans"]);
});

const REVIEW_TEXT = [
  "**Run** · repository mode",
  "## Simplicity",
  "### Test code",
  "1. Method `countOpenLoans` in `LoanDeskTest`",
  "   - Prediction Failure: countOpenLoans also counts the overdue loans.",
  "   - Direction: Encapsulate: change the code to do what the name says, or rename it where the code is right.",
  "",
  "## Limits",
  "",
].join("\n");

const writeTheRunFolder = () => {
  const folder = createTemporaryFolder("design-name-findings-on-kept-names-");
  fs.writeFileSync(path.join(folder, "prepare.json"), JSON.stringify({ codeUnderReview: [{ displayName: "LoanDeskTest#countOpenLoans", scale: "METHOD", checks: [{ id: "S2" }] }] }));
  fs.writeFileSync(path.join(folder, "review.md"), REVIEW_TEXT);
  const result = { ruleId: "S2", level: "warning", baselineState: "new", message: { text: "Prediction Failure: countOpenLoans also counts the overdue loans." }, locations: [{ physicalLocation: { artifactLocation: { uri: LOAN_DESK_TEST_FILE }, region: { startLine: 12 } } }], properties: { abstraction: "LoanDeskTest#countOpenLoans", scale: "method", check: "S2", test_code: true } };
  fs.writeFileSync(path.join(folder, "review.sarif"), JSON.stringify({ runs: [{ tool: { driver: { name: "laminar-review", rules: [{ id: "S2", name: "Prediction Failure" }] } }, results: [result] }] }));
  return folder;
};

const writeTheModel = () => {
  const modelPath = path.join(createTemporaryFolder("design-name-findings-on-kept-names-model-"), "design-model.json");
  fs.writeFileSync(modelPath, JSON.stringify({ version: 1, folders: [{ path: "src/test/java/library/loans", kind: "modified", innerAbstractions: [{ name: "LoanDeskTest.java", kind: "modified" }] }], classes: [{ file: LOAN_DESK_TEST_FILE, kindWord: "class", name: "LoanDeskTest", exposed: false, does: "computes", fields: [], methods: [COUNT_OPEN_LOANS] }], decisions: {} }));
  return modelPath;
};

test("should print the recheck case of the kept name when the finish command passes the findings of the run folder of --review", () => {
  // given
  const runFolder = writeTheRunFolder();
  const modelPath = writeTheModel();

  // when
  const run = spawnSync(process.execPath, [path.join(scripts, "finishModel.mjs"), "--model", modelPath, "--review", path.join(runFolder, "review.md"), "--results", path.dirname(modelPath)], { encoding: "utf8" });

  // then
  assert.match(run.stdout, /recheck\tname-finding-on-kept-name\tLoanDeskTest#countOpenLoans\tfinding 1 \(S2\) on LoanDeskTest#countOpenLoans/, run.stdout + run.stderr);
});
