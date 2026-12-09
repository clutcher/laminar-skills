import { createTemporaryFolder } from "../../../run-checklist/tests/review-scripts/temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const WRITER = path.resolve(here, "../../scripts/one-shot/write-decided.mjs");
const REVIEW_SCRIPTS = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const PLANTED_NAME = "LoanDesk";
const UNPLANTED_NAME = "RenewalNotice";
const ACCEPTED_NAME = "LoanDesk#renewLoan";

const EXPECTED = `# a case

## Simplicity

### Production code

1. Class \`${PLANTED_NAME}\`
   - Unnamed Part Failure
   - Judge: simplicity-class
2. Class \`RenewedLoan\`
   - Exclude Illegal States
   - Also accepted on: Method \`${ACCEPTED_NAME}\`
   - Judge: correctness-prevention
`;

const createResult = ({ displayName, check, combinedChecks }) => ({
  ruleId: check,
  level: "warning",
  properties: { abstraction: displayName, check, ...(combinedChecks ? { rule_ids: combinedChecks } : {}) },
});

const CASE_DECIDED_ENTRY = { displayName: "MemberService#getMember", check: "CP4", reason: "decided by the case", says: "the case rules the 404 of a missing member", decidedBy: "the case" };

const runWriter = (results, { fixEntries = [], caseDecided = [] } = {}) => {
  const folder = createTemporaryFolder("laminar-decided-list-");
  const sarifFile = path.join(folder, "review.sarif");
  const expectedFile = path.join(folder, "expected.md");
  const decidedFile = path.join(folder, "decided.json");
  const fixFile = path.join(folder, "fix.json");
  const caseDecidedFile = path.join(folder, "decided-by-the-case.json");
  fs.writeFileSync(sarifFile, JSON.stringify({ runs: [{ results }] }));
  fs.writeFileSync(expectedFile, EXPECTED);
  fs.writeFileSync(fixFile, JSON.stringify(fixEntries));
  fs.writeFileSync(caseDecidedFile, JSON.stringify(caseDecided));
  try {
    execFileSync("node", [WRITER, sarifFile, expectedFile, REVIEW_SCRIPTS, decidedFile, fixFile, caseDecidedFile], { stdio: ["ignore", "pipe", "pipe"] });
    return { status: 0, decided: JSON.parse(fs.readFileSync(decidedFile, "utf8")), written: true };
  } catch (failure) {
    return { status: failure.status, decided: null, written: fs.existsSync(decidedFile) };
  }
};

test("a combined result whose other check is planted on its name is not decided", () => {
  const { status, decided } = runWriter([createResult({ displayName: PLANTED_NAME, check: "S2", combinedChecks: ["S2", "S5"] })]);

  assert.equal(status, 0);
  assert.deepEqual(decided, []);
});

test("should stop and write no list when a kept result on a name no planted defect names has no ruling", () => {
  const { status, written } = runWriter([createResult({ displayName: UNPLANTED_NAME, check: "S2" })]);

  assert.equal(status, 1);
  assert.equal(written, false);
});

test("a result with the check of a planted line on the abstraction the line accepts is not decided", () => {
  const { status, decided } = runWriter([createResult({ displayName: ACCEPTED_NAME, check: "CP1" })]);

  assert.equal(status, 0);
  assert.deepEqual(decided, []);
});

test("should stop when a kept result has another check on the abstraction a planted line accepts and no ruling", () => {
  const { status } = runWriter([createResult({ displayName: ACCEPTED_NAME, check: "CP3" })]);

  assert.equal(status, 1);
});

test("should send a kept result that is not planted to the fix and decide nothing when the fix file holds its key", () => {
  const fixEntries = [{ displayName: UNPLANTED_NAME, check: "S2", says: "kept on code of the planted change" }];

  const { status, decided } = runWriter([createResult({ displayName: UNPLANTED_NAME, check: "S2" })], { fixEntries });

  assert.equal(status, 0);
  assert.deepEqual(decided, []);
});

test("should decide a kept result as the case gives it when the decided list of the case holds its key", () => {
  const { status, decided } = runWriter([createResult({ displayName: CASE_DECIDED_ENTRY.displayName, check: CASE_DECIDED_ENTRY.check })], { caseDecided: [CASE_DECIDED_ENTRY] });

  assert.equal(status, 0);
  assert.deepEqual(decided, [CASE_DECIDED_ENTRY]);
});

test("should write no entry for a key of the decided list of the case that the review does not keep", () => {
  const { status, decided } = runWriter([createResult({ displayName: PLANTED_NAME, check: "S5" })], { caseDecided: [CASE_DECIDED_ENTRY] });

  assert.equal(status, 0);
  assert.deepEqual(decided, []);
});

const SENT_METHOD_NAME = "LoanRenewalRestController#renewLoan";
const SENT_CLASS_NAME = "LoanDesk#renewLoan";
const FIX_ENTRIES = [{
  displayName: SENT_METHOD_NAME,
  check: "CD4",
  says: "no test renews a loan the member does not hold",
  alsoAcceptedOn: [{ displayName: SENT_CLASS_NAME, check: "CD5", why: "the same claim moved to this key between 2 reviews" }],
}];
const GRADER = path.resolve(here, "../../scripts/one-shot/grade-sent-to-a-fix.mjs");

const runWriterWithTheFixFile = results => runWriter(results, { fixEntries: FIX_ENTRIES });

const gradeSentToAFix = results => {
  const folder = createTemporaryFolder("laminar-sent-to-a-fix-");
  const sarifFile = path.join(folder, "review.sarif");
  const fixFile = path.join(folder, "fix.json");
  fs.writeFileSync(sarifFile, JSON.stringify({ runs: [{ results }] }));
  fs.writeFileSync(fixFile, JSON.stringify(FIX_ENTRIES));
  return execFileSync("node", [GRADER, sarifFile, fixFile], { encoding: "utf8" }).trim().split("\n").at(-1);
};

test("should pass the stop and decide neither key when the review keeps the sent finding on its also accepted key only", () => {
  const { status, decided } = runWriterWithTheFixFile([createResult({ displayName: SENT_CLASS_NAME, check: "CD5" })]);

  assert.equal(status, 0);
  assert.deepEqual(decided, []);
});

test("should decide neither key when the review keeps the sent finding on both keys", () => {
  const { decided } = runWriterWithTheFixFile([createResult({ displayName: SENT_METHOD_NAME, check: "CD4" }), createResult({ displayName: SENT_CLASS_NAME, check: "CD5" })]);

  assert.deepEqual(decided, []);
});

test("should stop when the review keeps the sent finding on none of its keys", () => {
  const { status } = runWriterWithTheFixFile([createResult({ displayName: PLANTED_NAME, check: "S5" })]);

  assert.equal(status, 1);
});

test("should grade the sent finding as left when the closing review keeps it on the also accepted key", () => {
  const summary = gradeSentToAFix([createResult({ displayName: SENT_CLASS_NAME, check: "CD5" })]);

  assert.equal(summary, "sent to a fix: closed 0 · left 1");
});

test("should grade the sent finding as closed when the closing review keeps it on neither key", () => {
  const summary = gradeSentToAFix([createResult({ displayName: SENT_CLASS_NAME, check: "CD4" })]);

  assert.equal(summary, "sent to a fix: closed 1 · left 0");
});
