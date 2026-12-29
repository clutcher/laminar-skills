import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findCollectionNameDefects } = await import(path.join(scripts, "check/CollectionNames.mjs"));

const LOANS = "src/library/loans";

const LOAN_LEDGER_FILE = `${LOANS}/LoanLedger.java`;

const LOAN_LEDGER_TEXT = "public class LoanLedger {\n  private final LoanStore loanStore;\n\n  public Map<MemberId, List<Loan>> findLoansByMember(List<MemberId> memberIds) {\n    return loanStore.findOpenLoans(memberIds);\n  }\n}\n";

const createTheTree = textOfFileMap => ({
  describe: () => "a fake tree",
  holdsTheFile: file => textOfFileMap.has(file),
  readFileText: file => textOfFileMap.get(file) ?? null,
});

const createTheModel = (theClass, kind, overrides = []) => createDesignModel({
  version: 1,
  folders: [{ path: LOANS, kind: "modified", innerAbstractions: [{ name: path.basename(theClass.file), kind }] }],
  classes: [theClass],
  decisions: { conventions: { overrides } },
});

const createTheLedger = (method, file = LOAN_LEDGER_FILE) => ({ file, kindWord: "class", name: "LoanLedger", methods: [method] });

const createTheMethod = (name, returns, more = {}) => ({ visibility: "public", name, parameters: [{ name: "memberIds", type: "List<MemberId>" }], returns, ...more });

const listSentences = defects => defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path}`);

const LOANS_BY_MEMBER = "Map<MemberId, List<Loan>>";

test("should report a defect when a method of a created file returns a map and its name does not end in map", () => {
  // given
  const model = createTheModel(createTheLedger(createTheMethod("findLoansByMember", LOANS_BY_MEMBER)), "created");

  // when
  const defects = findCollectionNameDefects(model, null);

  // then
  assert.deepEqual(defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path} ${defect.sentence}`), ["map-name-without-map-ending false classes[0].methods[0].name LoanLedger#findLoansByMember returns Map<MemberId, List<Loan>>, values held by a key, and its last name word does not end in map; keep the words that say what it holds, and name the values, then the key, and end with the word map, by code-style naming.md §10"]);
});

test("should report nothing when the name of a map-returning method ends in map", () => {
  // given
  const model = createTheModel(createTheLedger(createTheMethod("findLoanListByMemberMap", LOANS_BY_MEMBER)), "created");

  // when
  const defects = findCollectionNameDefects(model, null);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when the map-returning method is marked unchanged", () => {
  // given
  const model = createTheModel(createTheLedger(createTheMethod("findLoansByMember", LOANS_BY_MEMBER, { unchanged: true })), "modified");

  // when
  const defects = findCollectionNameDefects(model, null);

  // then
  assert.deepEqual(defects, []);
});

test("should report a defect when a method renamed by oldName returns a map and its new name does not end in map", () => {
  // given
  const model = createTheModel(createTheLedger(createTheMethod("collectOpenLoansByMember", LOANS_BY_MEMBER, { oldName: "toLoansByMember" })), "modified");

  // when
  const defects = findCollectionNameDefects(model, null);

  // then
  assert.deepEqual(listSentences(defects), ["map-name-without-map-ending false classes[0].methods[0].name"]);
});

test("should report a defect when a TypeScript method returns a Record and its name does not end in map", () => {
  // given
  const model = createTheModel(createTheLedger(createTheMethod("findLoansByMember", "Record<MemberId, Loan[]>"), `${LOANS}/LoanLedger.ts`), "created");

  // when
  const defects = findCollectionNameDefects(model, null);

  // then
  assert.deepEqual(listSentences(defects), ["map-name-without-map-ending false classes[0].methods[0].name"]);
});

test("should report a defect when a Python method returns a dict and its name does not end in map", () => {
  // given
  const model = createTheModel(createTheLedger(createTheMethod("count_loans_by_member", "dict[str, int]"), `${LOANS}/loan_ledger.py`), "created");

  // when
  const defects = findCollectionNameDefects(model, null);

  // then
  assert.deepEqual(listSentences(defects), ["map-name-without-map-ending false classes[0].methods[0].name"]);
});

test("should report nothing when a method of a created file returns a list", () => {
  // given
  const model = createTheModel(createTheLedger(createTheMethod("findOverdueLoans", "List<Loan>")), "created");

  // when
  const defects = findCollectionNameDefects(model, null);

  // then
  assert.deepEqual(defects, []);
});

test("should report a recheck case when a method of a modified file has no oldName and no current tree is given", () => {
  // given
  const model = createTheModel(createTheLedger(createTheMethod("findLoansByMember", LOANS_BY_MEMBER)), "modified");

  // when
  const defects = findCollectionNameDefects(model, null);

  // then
  assert.deepEqual(defects.map(defect => `${defect.code} ${defect.recheck} ${defect.sentence.split("; ").pop()}`), ["map-name-without-map-ending true the name may stand in the current code, which the check did not read"]);
});

test("should report nothing when the current file of a modified class declares the map-returning method", () => {
  // given
  const model = createTheModel(createTheLedger(createTheMethod("findLoansByMember", LOANS_BY_MEMBER)), "modified");
  const tree = createTheTree(new Map([[LOAN_LEDGER_FILE, LOAN_LEDGER_TEXT]]));

  // when
  const defects = findCollectionNameDefects(model, tree);

  // then
  assert.deepEqual(defects, []);
});

test("should report a defect when the current file of a modified class does not declare the map-returning method", () => {
  // given
  const model = createTheModel(createTheLedger(createTheMethod("countLoansByMember", "Map<MemberId, Integer>")), "modified");
  const tree = createTheTree(new Map([[LOAN_LEDGER_FILE, LOAN_LEDGER_TEXT]]));

  // when
  const defects = findCollectionNameDefects(model, tree);

  // then
  assert.deepEqual(listSentences(defects), ["map-name-without-map-ending false classes[0].methods[0].name"]);
});

test("should report nothing when a project override names naming section 10 of the skill code-style", () => {
  // given
  const override = { kind: "override", project: "project naming.md §2", codeStyle: "code-style naming.md §10", says: "end with the word map" };
  const model = createTheModel(createTheLedger(createTheMethod("findLoansByMember", LOANS_BY_MEMBER)), "created", [override]);

  // when
  const defects = findCollectionNameDefects(model, null);

  // then
  assert.deepEqual(defects, []);
});
