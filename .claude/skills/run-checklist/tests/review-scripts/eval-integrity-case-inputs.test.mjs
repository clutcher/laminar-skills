import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const { getHashOfCaseInputs, isStoredHashCurrent, removeOutputsOfCase } = await import(path.resolve(here, "../../../../../.claude/skills/run-eval/scripts/eval-integrity/case-inputs.mjs"));

const BASE_DIFF = "--- /dev/null\n+++ b/src/LoanCharges.java\n@@ -0,0 +1 @@\n+class LoanCharges {}\n";
const CHANGE_DIFF = "--- a/src/LoanCharges.java\n+++ b/src/LoanCharges.java\n@@ -1 +1 @@\n-class LoanCharges {}\n+class LoanCharges { int calculateLateFee() { return 0; } }\n";

const createCase = files => {
  const caseDir = createTemporaryFolder("eval-integrity-case-");
  for (const [fileName, text] of Object.entries(files)) fs.writeFileSync(path.join(caseDir, fileName), text);
  return caseDir;
};

const createStoredHashFile = hash => {
  const hashFile = path.join(createTemporaryFolder("eval-integrity-hash-"), "late-fee-rule.inputs");
  fs.writeFileSync(hashFile, `${hash}\n`);
  return hashFile;
};

test("should reuse the fixture when no input of the case changed", () => {
  const caseDir = createCase({ "base.diff": BASE_DIFF, "change.diff": CHANGE_DIFF, "expected.md": "# late-fee-rule\n" });
  const hashFile = createStoredHashFile(getHashOfCaseInputs(caseDir));

  assert.equal(isStoredHashCurrent(hashFile, getHashOfCaseInputs(caseDir)), true);
});

test("should rebuild the fixture when the change diff of the case changed", () => {
  const caseDir = createCase({ "base.diff": BASE_DIFF, "change.diff": CHANGE_DIFF });
  const hashFile = createStoredHashFile(getHashOfCaseInputs(caseDir));
  fs.writeFileSync(path.join(caseDir, "change.diff"), CHANGE_DIFF.replace("calculateLateFee", "getLateFee"));

  assert.equal(isStoredHashCurrent(hashFile, getHashOfCaseInputs(caseDir)), false);
});

test("should rebuild the fixture when the judges of the case changed", () => {
  const caseDir = createCase({ "base.diff": BASE_DIFF, "change.diff": CHANGE_DIFF });
  const hashFile = createStoredHashFile(getHashOfCaseInputs(caseDir));
  fs.writeFileSync(path.join(caseDir, "judges.txt"), "simplicity-method\n");

  assert.equal(isStoredHashCurrent(hashFile, getHashOfCaseInputs(caseDir)), false);
});

test("should rebuild the fixture when the case moves its diff from base to change", () => {
  const baseOnlyCase = createCase({ "base.diff": BASE_DIFF });
  const changeOnlyCase = createCase({ "change.diff": BASE_DIFF });

  assert.notEqual(getHashOfCaseInputs(baseOnlyCase), getHashOfCaseInputs(changeOnlyCase));
});

test("should reuse the fixture when only a file the build does not read changed", () => {
  const caseDir = createCase({ "base.diff": BASE_DIFF, "change.diff": CHANGE_DIFF, "expected.md": "# late-fee-rule\n" });
  const hashFile = createStoredHashFile(getHashOfCaseInputs(caseDir));
  fs.writeFileSync(path.join(caseDir, "expected.md"), "# late-fee-rule\n\n## Must not appear\n");

  assert.equal(isStoredHashCurrent(hashFile, getHashOfCaseInputs(caseDir)), true);
});

test("should rebuild the fixture when no hash is stored", () => {
  const caseDir = createCase({ "base.diff": BASE_DIFF, "change.diff": CHANGE_DIFF });
  const missingHashFile = path.join(createTemporaryFolder("eval-integrity-hash-"), "late-fee-rule.inputs");

  assert.equal(isStoredHashCurrent(missingHashFile, getHashOfCaseInputs(caseDir)), false);
});

test("should remove only the outputs of the case when they stand under the output folder", () => {
  const outputFolder = createTemporaryFolder("eval-integrity-output-");
  const fixture = path.join(outputFolder, "fixtures", "late-fee-rule");
  const otherFixture = path.join(outputFolder, "fixtures", "boarding-pass");
  const runFolder = path.join(outputFolder, "runs", "rep-1", "late-fee-rule");
  for (const folder of [fixture, otherFixture, runFolder]) fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(`${fixture}.target`, "main...change\n");

  removeOutputsOfCase(outputFolder, "late-fee-rule", [fixture, `${fixture}.target`, `${fixture}.inputs`, runFolder]);

  assert.deepEqual([fs.existsSync(fixture), fs.existsSync(`${fixture}.target`), fs.existsSync(runFolder), fs.existsSync(otherFixture)], [false, false, false, true]);
});

test("should remove nothing when the case name is empty", () => {
  const outputFolder = createTemporaryFolder("eval-integrity-output-");
  const fixtures = path.join(outputFolder, "fixtures");
  fs.mkdirSync(fixtures);

  assert.throws(() => removeOutputsOfCase(outputFolder, "", [fixtures]), /no case name/);
  assert.equal(fs.existsSync(fixtures), true);
});

test("should remove nothing when an output stands outside the output folder", () => {
  const outputFolder = createTemporaryFolder("eval-integrity-output-");
  const outsideFolder = path.join(createTemporaryFolder("eval-integrity-outside-"), "late-fee-rule");
  fs.mkdirSync(outsideFolder);

  assert.throws(() => removeOutputsOfCase(outputFolder, "late-fee-rule", [outsideFolder]), /is no output of late-fee-rule/);
  assert.equal(fs.existsSync(outsideFolder), true);
});
