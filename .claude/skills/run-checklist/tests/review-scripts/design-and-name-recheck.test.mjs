import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findAndNameThatJoinsActionsDefects } = await import(path.join(scripts, "check/AndNamesThatJoinActions.mjs"));

const LOANS = "src/main/java/com/example/library/loan";

const LOAN_TESTS = "src/test/java/com/example/library/loan";

const createTheModel = (classes, kind) => createDesignModel({
  version: 1,
  folders: [
    { path: LOANS, kind: "modified", innerAbstractions: classes.filter(theClass => theClass.file.startsWith(LOANS)).map(theClass => ({ name: path.basename(theClass.file), kind })) },
    { path: LOAN_TESTS, kind: "created", innerAbstractions: classes.filter(theClass => theClass.file.startsWith(LOAN_TESTS)).map(theClass => ({ name: path.basename(theClass.file), kind: "created" })) },
  ],
  classes,
  decisions: {},
});

const createTheMethod = (name, more = {}) => ({ visibility: "public", name, parameters: [{ name: "loanId", type: "String" }], returns: "void", ...more });

const createTheDesk = (methods, more = {}) => ({ file: `${LOANS}/LoanDesk.java`, kindWord: "class", name: "LoanDesk", methods, ...more });

const listCodes = defects => defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path}`);

test("should report a recheck case when a method of a created file joins 2 actions with and", () => {
  // given
  const model = createTheModel([createTheDesk([createTheMethod("renewLoanAndNotifyMember")])], "created");

  // when
  const defects = findAndNameThatJoinsActionsDefects(model, null);

  // then
  assert.deepEqual(listCodes(defects), ["and-name-joins-actions true classes[0].methods[0].name"]);
});

test("should report a recheck case when a method of a modified file is renamed to a name that joins 2 actions", () => {
  // given
  const model = createTheModel([createTheDesk([createTheMethod("renewAndConfirmLoan", { oldName: "renewLoan" })])], "modified");

  // when
  const defects = findAndNameThatJoinsActionsDefects(model, null);

  // then
  assert.deepEqual(listCodes(defects), ["and-name-joins-actions true classes[0].methods[0].name"]);
});

test("should report a method with a snake case name that joins 2 actions", () => {
  // given
  const model = createTheModel([createTheDesk([createTheMethod("read_and_remember_title")])], "created");

  // when
  const defects = findAndNameThatJoinsActionsDefects(model, null);

  // then
  assert.equal(defects.length, 1);
});

test("should report nothing when a noun follows and", () => {
  // given
  const model = createTheModel([createTheDesk([createTheMethod("findOrdersAndReturns"), createTheMethod("getBreadAndButter"), createTheMethod("mapLoanRenewalAndNotice")])], "created");

  // when
  const defects = findAndNameThatJoinsActionsDefects(model, null);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when the method is marked unchanged", () => {
  // given
  const model = createTheModel([createTheDesk([createTheMethod("renewLoanAndNotifyMember", { unchanged: true })])], "modified");

  // when
  const defects = findAndNameThatJoinsActionsDefects(model, null);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when a method of a modified file keeps a name the current code declares", () => {
  // given
  const model = createTheModel([createTheDesk([createTheMethod("renewLoanAndNotifyMember")])], "modified");
  const currentTree = {
    describe: () => "a fake tree",
    holdsTheFile: () => true,
    readFileText: () => "public class LoanDesk {\n  public void renewLoanAndNotifyMember(String loanId) {\n  }\n}\n",
  };

  // when
  const defects = findAndNameThatJoinsActionsDefects(model, currentTree);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing for a test method that names 2 outcomes", () => {
  // given
  const testClass = { file: `${LOAN_TESTS}/LoanDeskTest.java`, kindWord: "class", name: "LoanDeskTest", methods: [createTheMethod("shouldRenewTheLoanAndSendTheMailWhenTheMemberMayRenew")] };
  const model = createTheModel([testClass], "created");

  // when
  const defects = findAndNameThatJoinsActionsDefects(model, null);

  // then
  assert.deepEqual(defects, []);
});
