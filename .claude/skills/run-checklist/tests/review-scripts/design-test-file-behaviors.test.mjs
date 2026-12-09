import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findTestFileBehaviorDefects } = await import(path.join(scripts, "check/TestFileBehaviors.mjs"));

const HOLD_LIMIT_MODEL = path.resolve(here, "../../../../../plugins/laminar/evals/design/hold-limit-checked-over-a-cached-catalogue/design-model.json");

const LOAN_DESK_TEST_FILE = "src/test/java/library/loans/in/web/LoanDeskTest.java";

const LOAN_DESK_RENEW_TEST_FILE = "src/test/java/library/loans/in/web/LoanDeskRenewLoanTest.java";

const createTheModel = tests => createDesignModel({ version: 1, folders: [], classes: [], decisions: { tests } });

const createTheIntegration = (entry, file, tests) => ({ entry, file, substitutes: ["CatalogueClient#findTitle"], tests });

const BORROW_TESTS = ["shouldLendTheCopyWhenTheMemberHoldsNoOverdueLoan", "shouldRefuseTheLoanWhenTheMemberHoldsAnOverdueLoan"];

const RENEW_TESTS = ["shouldExtendTheDueDateWhenNoHoldWaitsForTheTitle"];

const listSentences = defects => defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path} ${defect.sentence}`);

test("should report a recheck case when 1 test file holds the integration tests of 2 entries", () => {
  // given
  const model = createTheModel({ integration: [createTheIntegration("LoanDesk#borrowCopy", LOAN_DESK_TEST_FILE, BORROW_TESTS), createTheIntegration("LoanDesk#renewLoan", LOAN_DESK_TEST_FILE, RENEW_TESTS)] });

  // when
  const defects = findTestFileBehaviorDefects(model);

  // then
  assert.deepEqual(listSentences(defects), [`test-file-of-several-behaviors true decisions.tests.integration[0].file ${LOAN_DESK_TEST_FILE} holds the tests of LoanDesk#borrowCopy, LoanDesk#renewLoan; split it into 1 file per entry, named with the class and then the entry, or answer which setup serves every test`]);
});

test("should report nothing when 2 integration objects of 1 entry name 1 test file", () => {
  // given
  const model = createTheModel({ integration: [createTheIntegration("LoanDesk#borrowCopy", LOAN_DESK_TEST_FILE, BORROW_TESTS.slice(0, 1)), createTheIntegration("LoanDesk#borrowCopy", LOAN_DESK_TEST_FILE, BORROW_TESTS.slice(1))] });

  // when
  const defects = findTestFileBehaviorDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when each entry has its own test file", () => {
  // given
  const model = createTheModel({ integration: [createTheIntegration("LoanDesk#borrowCopy", LOAN_DESK_TEST_FILE, BORROW_TESTS), createTheIntegration("LoanDesk#renewLoan", LOAN_DESK_RENEW_TEST_FILE, RENEW_TESTS)] });

  // when
  const defects = findTestFileBehaviorDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report a recheck case when 1 test file holds the unit tests of 2 classes", () => {
  // given
  const unitFile = "src/test/java/library/loans/app/DueDateTest.java";
  const model = createTheModel({ unit: [{ class: "DueDatePolicy", file: unitFile, tests: ["shouldAddFourteenDaysWhenTheMemberIsStandard"] }, { class: "FineSchedule", file: unitFile, tests: ["shouldChargeTheDailyFineWhenTheLoanIsOverdue"] }] });

  // when
  const defects = findTestFileBehaviorDefects(model);

  // then
  assert.deepEqual(listSentences(defects), [`test-file-of-several-behaviors true decisions.tests.unit[0].file ${unitFile} holds the tests of DueDatePolicy, FineSchedule; split it into 1 file per class or entry, each named with its class first, or answer which setup serves every test`]);
});

const writeTheModelWithASecondClassInTheTestFile = scriptCases => {
  const model = JSON.parse(fs.readFileSync(HOLD_LIMIT_MODEL, "utf8").replaceAll("readAndRememberTitle", "readTitleThroughCache"));
  const testFile = model.decisions.tests.integration[0].file;
  model.decisions.tests.unit = [{ class: "CommandAnswer", file: testFile, tests: ["shouldAnswerTheRefusedExitCodeWhenTheHoldIsRefused"] }];
  model.decisions.scriptCases = scriptCases(testFile, model.decisions.tests.integration[0].entry);
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "test-file-behaviors-"));
  const modelPath = path.join(folder, "design-model.json");
  fs.writeFileSync(modelPath, JSON.stringify(model));
  return modelPath;
};

const runTheDesignCheck = modelPath => spawnSync(process.execPath, [path.join(scripts, "checkDesign.mjs"), "--model", modelPath], { encoding: "utf8" });

test("should exit 1 with the recheck case open when the test file of an entry also holds the unit tests of a class", () => {
  // given
  const modelPath = writeTheModelWithASecondClassInTheTestFile(() => []);

  // when
  const run = runTheDesignCheck(modelPath);

  // then
  assert.equal(run.status, 1);
  assert.match(run.stdout, /test-file-of-several-behaviors/);
});

test("should exit 0 and mark the case found wrong when scriptCases answers which setup serves every test", () => {
  // given
  const modelPath = writeTheModelWithASecondClassInTheTestFile((testFile, entry) => [{ code: "test-file-of-several-behaviors", name: entry, text: `${testFile} holds the tests of ${entry}, CommandAnswer; split it into 1 file per class or entry, each named with its class first, or answer which setup serves every test`, reason: "the command and its answer share 1 catalogue substitute and 1 member directory, which every test reads" }]);

  // when
  const run = runTheDesignCheck(modelPath);

  // then
  assert.equal(run.status, 0, run.stdout);
  assert.match(run.stdout, /"foundWrong":1/);
});
