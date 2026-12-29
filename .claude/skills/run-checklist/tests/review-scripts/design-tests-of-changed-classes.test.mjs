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
const { findCreatedClassWithoutTestDefects, findTestOfChangedClassDefects } = await import(path.join(scripts, "check/TestsOfChangedClasses.mjs"));

const LOANS = "src/main/java/library/loans";

const LOAN_TESTS = "src/test/java/library/loans";

const LOAN_DESK_FILE = `${LOANS}/LoanDesk.java`;

const LOAN_DESK_TEST_FILE = `${LOAN_TESTS}/LoanDeskTest.java`;

const LOAN_DESK_REFUSAL_TEST_FILE = `${LOAN_TESTS}/LoanDeskRefusalTest.java`;

const LOAN_DESK_CLOCK_TEST_FILE = `${LOAN_TESTS}/LoanDeskClockTest.java`;

const LOAN_DESK_CLOCK_FILE = `${LOANS}/LoanDeskClock.java`;

const UNCHANGED_TEST_MESSAGE_END = "and the model gives the file no place; list it as an `unchanged` inner abstraction of its folder where every test in it still holds, or give it a class with its changed tests, or name its broken tests under `tests.removed`";

const createTheTree = files => ({ describe: () => "a fake tree", listSourceFiles: () => [...files] });

const createTheLoanDesk = methods => ({ file: LOAN_DESK_FILE, kindWord: "class", name: "LoanDesk", exposed: true, methods });

const RENEW_LOAN = { visibility: "public", name: "renewLoan", parameters: [{ name: "loanId", type: "LoanId" }], returns: "Loan", body: "return loans.renew(loanId);" };

const BORROW_COPY = { visibility: "public", name: "borrowCopy", parameters: [{ name: "copyId", type: "CopyId" }], returns: "Loan", unchanged: true };

const createTheModel = (classes, testInnerAbstractions = [], tests = {}) => createDesignModel({
  version: 1,
  folders: [
    { path: LOANS, kind: "modified", innerAbstractions: [{ name: "LoanDesk.java", kind: "modified" }] },
    ...(testInnerAbstractions.length ? [{ path: LOAN_TESTS, kind: "modified", innerAbstractions: testInnerAbstractions }] : []),
  ],
  classes,
  decisions: { tests },
});

const listSentences = defects => defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path} ${defect.sentence}`);

test("should report a recheck case for each test file of a changed class that the model gives no place", () => {
  // given
  const model = createTheModel([createTheLoanDesk([RENEW_LOAN, BORROW_COPY])]);
  const tree = createTheTree([LOAN_DESK_FILE, LOAN_DESK_TEST_FILE, LOAN_DESK_REFUSAL_TEST_FILE]);

  // when
  const defects = findTestOfChangedClassDefects(model, tree);

  // then
  assert.deepEqual(listSentences(defects), [
    `test-of-changed-class-unplaced true classes[0] ${LOAN_DESK_TEST_FILE} tests LoanDesk, whose renewLoan change, ${UNCHANGED_TEST_MESSAGE_END}`,
    `test-of-changed-class-unplaced true classes[0] ${LOAN_DESK_REFUSAL_TEST_FILE} tests LoanDesk, whose renewLoan change, ${UNCHANGED_TEST_MESSAGE_END}`,
  ]);
});

test("should report nothing when the model lists the test file as an unchanged inner abstraction of its folder", () => {
  // given
  const model = createTheModel([createTheLoanDesk([RENEW_LOAN])], [{ name: "LoanDeskTest.java", kind: "unchanged" }]);
  const tree = createTheTree([LOAN_DESK_FILE, LOAN_DESK_TEST_FILE]);

  // when
  const defects = findTestOfChangedClassDefects(model, tree);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when the model names the broken test of the file under tests.removed", () => {
  // given
  const model = createTheModel([createTheLoanDesk([RENEW_LOAN])], [], { removed: [{ class: "LoanDesk", file: LOAN_DESK_TEST_FILE, test: "shouldRenewTheLoanWhenNoHoldWaits", why: "renewLoan now refuses a loan with a hold" }] });
  const tree = createTheTree([LOAN_DESK_FILE, LOAN_DESK_TEST_FILE]);

  // when
  const defects = findTestOfChangedClassDefects(model, tree);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when every method of the changed class is marked unchanged", () => {
  // given
  const model = createTheModel([createTheLoanDesk([BORROW_COPY])]);
  const tree = createTheTree([LOAN_DESK_FILE, LOAN_DESK_TEST_FILE]);

  // when
  const defects = findTestOfChangedClassDefects(model, tree);

  // then
  assert.deepEqual(defects, []);
});

test("should give a test file to the longest class name that starts its name", () => {
  // given
  const model = createTheModel([createTheLoanDesk([RENEW_LOAN])]);
  const tree = createTheTree([LOAN_DESK_FILE, LOAN_DESK_CLOCK_FILE, LOAN_DESK_CLOCK_TEST_FILE]);

  // when
  const defects = findTestOfChangedClassDefects(model, tree);

  // then
  assert.deepEqual(defects, []);
});

test("should give a test file to the class of its name in the folder it shares the most folders with", () => {
  // given
  const otherLoanDeskFile = "src/main/java/archive/loans/LoanDesk.java";
  const model = createTheModel([createTheLoanDesk([RENEW_LOAN])]);
  const tree = createTheTree([LOAN_DESK_FILE, otherLoanDeskFile, "src/test/java/archive/loans/LoanDeskTest.java"]);

  // when
  const defects = findTestOfChangedClassDefects(model, tree);

  // then
  assert.deepEqual(defects, []);
});

test("should read a script test file that names its class before a dot", () => {
  // given
  const scriptFile = "src/loans/LoanDesk.ts";
  const scriptTestFile = "src/loans/LoanDesk.test.ts";
  const model = createDesignModel({ version: 1, folders: [{ path: "src/loans", kind: "modified", innerAbstractions: [{ name: "LoanDesk.ts", kind: "modified" }] }], classes: [{ ...createTheLoanDesk([RENEW_LOAN]), file: scriptFile }], decisions: {} });
  const tree = createTheTree([scriptFile, scriptTestFile]);

  // when
  const defects = findTestOfChangedClassDefects(model, tree);

  // then
  assert.deepEqual(listSentences(defects), [`test-of-changed-class-unplaced true classes[0] ${scriptTestFile} tests LoanDesk, whose renewLoan change, ${UNCHANGED_TEST_MESSAGE_END}`]);
});

const writeTheRepository = () => {
  const repositoryRoot = createTemporaryFolder("tests-of-changed-classes-");
  for (const [file, text] of [[LOAN_DESK_FILE, "public class LoanDesk {\n  public Loan renewLoan(LoanId loanId) {\n    return null;\n  }\n}\n"], [LOAN_DESK_TEST_FILE, "class LoanDeskTest {\n}\n"]]) {
    fs.mkdirSync(path.join(repositoryRoot, path.dirname(file)), { recursive: true });
    fs.writeFileSync(path.join(repositoryRoot, file), text);
  }
  return repositoryRoot;
};

const writeTheModel = scriptCases => {
  const model = { version: 1, folders: [{ path: LOANS, kind: "modified", innerAbstractions: [{ name: "LoanDesk.java", kind: "modified" }] }], classes: [{ ...createTheLoanDesk([RENEW_LOAN]), does: "computes", fields: [] }], decisions: { scriptCases } };
  const modelPath = path.join(createTemporaryFolder("tests-of-changed-classes-model-"), "design-model.json");
  fs.writeFileSync(modelPath, JSON.stringify(model));
  return modelPath;
};

const runTheDesignCheck = (modelPath, repositoryRoot) => spawnSync(process.execPath, [path.join(scripts, "checkDesign.mjs"), "--model", modelPath, "--repo", repositoryRoot], { encoding: "utf8" });

test("should print the recheck case of the unplaced test file in the design check with --repo", () => {
  // given
  const repositoryRoot = writeTheRepository();
  const modelPath = writeTheModel([]);

  // when
  const run = runTheDesignCheck(modelPath, repositoryRoot);

  // then
  assert.match(run.stdout, new RegExp(`recheck\ttest-of-changed-class-unplaced\tLoanDesk\t${LOAN_DESK_TEST_FILE} tests LoanDesk`));
});

test("should mark the case found wrong when scriptCases answers that every test of the file still holds", () => {
  // given
  const repositoryRoot = writeTheRepository();
  const modelPath = writeTheModel([{ code: "test-of-changed-class-unplaced", name: "LoanDesk", text: `${LOAN_DESK_TEST_FILE} tests LoanDesk, whose renewLoan change, ${UNCHANGED_TEST_MESSAGE_END}`, reason: "LoanDeskTest checks only borrowCopy, which the change leaves as it is" }]);

  // when
  const run = runTheDesignCheck(modelPath, repositoryRoot);

  // then
  assert.match(run.stdout, /found-wrong\ttest-of-changed-class-unplaced\tLoanDesk/);
});

const HOLD_SHELF_FILE = `${LOANS}/HoldShelf.java`;

const HOLD_SHELF_TEST_FILE = `${LOAN_TESTS}/HoldShelfTest.java`;

const RELEASE_EXPIRED_HOLD = { visibility: "public", name: "releaseExpiredHold", parameters: [{ name: "hold", type: "Hold" }], returns: "void", body: "if (hold.isExpired()) {\n  holds.release(hold);\n}" };

const PICK_SHELF_SLOT = { visibility: "public", name: "pickShelfSlot", parameters: [{ name: "hold", type: "Hold" }], returns: "ShelfSlot", body: "List<? extends ShelfSlot> slots = shelf.listFreeSlots();\nreturn slots.get(0);" };

const createTheHoldShelf = methods => ({ file: HOLD_SHELF_FILE, kindWord: "class", name: "HoldShelf", does: "coordinates", methods });

const createTheModelWithTheHoldShelf = (classes, tests = {}, entries = []) => createDesignModel({
  version: 1,
  folders: [
    { path: LOANS, kind: "modified", innerAbstractions: [{ name: "HoldShelf.java", kind: "created" }, { name: "LoanDesk.java", kind: "modified" }] },
    { path: LOAN_TESTS, kind: "modified", innerAbstractions: [{ name: "HoldShelfTest.java", kind: "created" }] },
  ],
  classes,
  decisions: { entries, tests },
});

const BRANCH_MESSAGE_END = "and no test of the model names it; give each branch a test at the scale it needs, a unit test where the branch reads only its inputs and an integration test of its entry where it reads the database or the container, also where the framework runs it at start, or answer under scriptCases with the test that reaches each branch";

test("should report a recheck case for a created class with a branch that no test of the model names", () => {
  // given
  const model = createTheModelWithTheHoldShelf([createTheHoldShelf([RELEASE_EXPIRED_HOLD, PICK_SHELF_SLOT])]);

  // when
  const defects = findCreatedClassWithoutTestDefects(model);

  // then
  assert.deepEqual(listSentences(defects), [`created-class-branch-untested true classes[0] HoldShelf is created with a branch in releaseExpiredHold, ${BRANCH_MESSAGE_END}`]);
});

test("should report nothing when a unit test object of the model names the created class with a branch", () => {
  // given
  const model = createTheModelWithTheHoldShelf([createTheHoldShelf([RELEASE_EXPIRED_HOLD])], { unit: [{ class: "HoldShelf", file: HOLD_SHELF_TEST_FILE, tests: ["shouldReleaseTheHoldWhenItHasExpired"] }] });

  // when
  const defects = findCreatedClassWithoutTestDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when the entry of an integration test reaches the created class with a branch", () => {
  // given
  const releaseHolds = { visibility: "public", name: "releaseHolds", parameters: [{ name: "hold", type: "Hold" }], returns: "void", calls: ["HoldShelf#releaseExpiredHold"] };
  const loanDesk = { ...createTheLoanDesk([releaseHolds]), does: "coordinates" };
  const model = createTheModelWithTheHoldShelf([createTheHoldShelf([RELEASE_EXPIRED_HOLD]), loanDesk], { integration: [{ entry: "LoanDesk#releaseHolds", file: `${LOAN_TESTS}/LoanDeskReleaseTest.java`, substitutes: [], tests: ["shouldReleaseTheHoldWhenItHasExpired"] }] });

  // when
  const defects = findCreatedClassWithoutTestDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing for a created class whose bodies hold no branch", () => {
  // given
  const model = createTheModelWithTheHoldShelf([createTheHoldShelf([PICK_SHELF_SLOT])]);

  // when
  const defects = findCreatedClassWithoutTestDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing for a created class with a branch in a test file", () => {
  // given
  const holdShelfTest = { file: HOLD_SHELF_TEST_FILE, kindWord: "class", name: "HoldShelfTest", methods: [{ visibility: "public", name: "shouldReleaseTheHoldWhenItHasExpired", returns: "void", body: "if (hold == null) {\n  return;\n}" }] };
  const model = createTheModelWithTheHoldShelf([holdShelfTest]);

  // when
  const defects = findCreatedClassWithoutTestDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should read a joined return, a ternary and a catch as a branch of a created class", () => {
  // given
  const isReleasable = { visibility: "public", name: "isReleasable", parameters: [{ name: "hold", type: "Hold" }], returns: "boolean", body: "return hold.isExpired() || hold.isCancelled();" };
  const pickLabel = { visibility: "public", name: "pickLabel", parameters: [{ name: "hold", type: "Hold" }], returns: "String", body: "return hold.isExpired() ? EXPIRED_LABEL : WAITING_LABEL;" };
  const countHolds = { visibility: "public", name: "countHolds", returns: "int", body: "try {\n  return holds.count();\n} catch (StorageException failure) {\n  throw new ShelfUnavailableException(failure);\n}" };
  const model = createTheModelWithTheHoldShelf([createTheHoldShelf([isReleasable, pickLabel, countHolds, PICK_SHELF_SLOT])]);

  // when
  const defects = findCreatedClassWithoutTestDefects(model);

  // then
  assert.deepEqual(listSentences(defects), [`created-class-branch-untested true classes[0] HoldShelf is created with a branch in isReleasable, pickLabel, countHolds, ${BRANCH_MESSAGE_END}`]);
});
