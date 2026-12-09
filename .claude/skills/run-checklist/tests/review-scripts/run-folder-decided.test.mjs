import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const designScripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { readRunFolder } = await import(path.join(designScripts, "round/RunFolder.mjs"));
const { listFindingEntries } = await import(path.join(designScripts, "plan/FindingList.mjs"));
const { createDesignModel } = await import(path.join(designScripts, "model/DesignModel.mjs"));

const HALL_FILE = "src/main/java/com/example/venue/HallBooking.java";

const REVIEW_TEXT = [
  "**Run** · repository mode",
  "## Simplicity",
  "### Production code",
  "1. Method `reserve` in `HallBooking`",
  "   - Prediction Failure: The name reserve does not say that it also bills the deposit.",
  "## Decided by the design",
  "- Unnamed Part Failure · Method `HallBooking#release` (S5) · question to the author, decided by user in plan 1: the user keeps the release in 1 method",
  "   - Releasing a hall also refunds the deposit, a part with no name.",
  "## Limits",
  "",
].join("\n");

const sarifResult = (displayName, check, fields = {}) => ({
  ruleId: check, level: "warning", baselineState: "new", message: { text: `${check} on ${displayName}` },
  locations: [{ physicalLocation: { artifactLocation: { uri: HALL_FILE }, region: { startLine: 12 } } }],
  properties: { abstraction: displayName, scale: "method", check, test_code: false },
  ...fields,
});

const ACCEPTED = [{ kind: "external", status: "accepted", justification: "question to the author: the user keeps the release in 1 method", properties: { reason: "question to the author", decidedBy: "user", plan: 1, source: "input run item 4", matchedBy: "displayName" } }];

const createRunFolder = () => {
  const folder = createTemporaryFolder("run-folder-decided-");
  fs.writeFileSync(path.join(folder, "prepare.json"), JSON.stringify({ codeUnderReview: [{ displayName: "HallBooking#reserve", scale: "METHOD", checks: [{ id: "S2" }] }, { displayName: "HallBooking#release", scale: "METHOD", checks: [{ id: "S5" }] }] }));
  fs.writeFileSync(path.join(folder, "review.md"), REVIEW_TEXT);
  fs.writeFileSync(path.join(folder, "review.sarif"), JSON.stringify({ runs: [{ results: [sarifResult("HallBooking#reserve", "S2"), sarifResult("HallBooking#release", "S5", { suppressions: ACCEPTED })] }] }));
  return folder;
};

test("should read a result the design decided apart from the findings and join it to no item", () => {
  // given
  const folder = createRunFolder();

  // when
  const run = readRunFolder(folder, false);

  // then
  assert.deepEqual(run.findings.map(finding => finding.displayName), ["HallBooking#reserve"]);
  assert.deepEqual(run.decidedFindings.map(finding => finding.displayName), ["HallBooking#release"]);
  assert.deepEqual(run.items.map(item => item.findings.map(finding => finding.displayName)), [["HallBooking#reserve"]]);
});

test("should write no findings.json entry for a result the design decided", () => {
  // given
  const run = readRunFolder(createRunFolder(), false);
  const model = createDesignModel({ version: 1, folders: [], classes: [], decisions: {} });

  // when
  const entries = listFindingEntries(model, run, new Map());

  // then
  assert.deepEqual(entries.map(entry => entry.displayName), ["HallBooking#reserve"]);
});

const { listSelfCheckItems } = await import(path.join(designScripts, "round/SelfCheckItems.mjs"));

const ACCEPTED_BY_THE_S5_HALF = [{ ...ACCEPTED[0], properties: { check: "S5", displayName: "HallBooking#release", ...ACCEPTED[0].properties } }];

const createRunFolderWithACombinedDecidedResult = suppressions => {
  const folder = createRunFolder();
  const combined = sarifResult("HallBooking#release", "S2", { suppressions });
  combined.properties.rule_ids = ["S2", "S5"];
  fs.writeFileSync(path.join(folder, "review.sarif"), JSON.stringify({ runs: [{ results: [sarifResult("HallBooking#reserve", "S2"), combined] }] }));
  return folder;
};

test("should take the check of the decided self-check record from the suppression when the suppression names the check of the decision", () => {
  // given
  const run = readRunFolder(createRunFolderWithACombinedDecidedResult(ACCEPTED_BY_THE_S5_HALF), false);

  // when
  const items = listSelfCheckItems(run);

  // then
  assert.deepEqual(items.decided, [{ check: "S5", displayName: "HallBooking#release", reason: "question to the author" }]);
});

test("should take the check of the decided self-check record from the result when the suppression names no check", () => {
  // given
  const run = readRunFolder(createRunFolderWithACombinedDecidedResult(ACCEPTED), false);

  // when
  const items = listSelfCheckItems(run);

  // then
  assert.deepEqual(items.decided, [{ check: "S2", displayName: "HallBooking#release", reason: "question to the author" }]);
});

const UNDER_REVIEW = [{ kind: "external", status: "underReview", justification: "fix apart: the mail is sent apart; the method changed since the decision", properties: { check: "S5", displayName: "HallBooking#release", reason: "fix apart", decidedBy: "user", plan: 1, source: "findings.json", matchedBy: "displayName", linesFingerprint: "0a1b2c3d4e5f", linesFingerprintNow: "5f4e3d2c1b0a" } }];

const createRunFolderWithAResultChangedSince = () => {
  const folder = createRunFolder();
  fs.writeFileSync(path.join(folder, "review.sarif"), JSON.stringify({ runs: [{ results: [sarifResult("HallBooking#reserve", "S2"), sarifResult("HallBooking#release", "S5", { suppressions: UNDER_REVIEW })] }] }));
  return folder;
};

test("should read a result decided but changed since apart from the findings and from the decided results, and join it to no item", () => {
  // given
  const folder = createRunFolderWithAResultChangedSince();

  // when
  const run = readRunFolder(folder, false);

  // then
  assert.deepEqual(run.findings.map(finding => finding.displayName), ["HallBooking#reserve"]);
  assert.deepEqual(run.decidedFindings, []);
  assert.deepEqual(run.changedSinceFindings.map(finding => finding.displayName), ["HallBooking#release"]);
  assert.deepEqual(run.items.map(item => item.findings.map(finding => finding.displayName)), [["HallBooking#reserve"]]);
});

test("should write no findings.json entry for a result decided but changed since", () => {
  // given
  const run = readRunFolder(createRunFolderWithAResultChangedSince(), false);
  const model = createDesignModel({ version: 1, folders: [], classes: [], decisions: {} });

  // when
  const entries = listFindingEntries(model, run, new Map());

  // then
  assert.deepEqual(entries.map(entry => entry.displayName), ["HallBooking#reserve"]);
});

test("should list a result decided but changed since apart in the self-check items, with the check of its decision, and never as kept", () => {
  // given
  const run = readRunFolder(createRunFolderWithAResultChangedSince(), false);

  // when
  const items = listSelfCheckItems(run);

  // then
  assert.deepEqual(items.changedSince, [{ check: "S5", displayName: "HallBooking#release", reason: "fix apart" }]);
  assert.deepEqual(items.decided, []);
  assert.deepEqual(items.kept.map(item => item.displayName), ["HallBooking#reserve"]);
});

const { resolveDecidedList } = await import(path.join(designScripts, "plan/DecidedList.mjs"));

test("should find an entry of the decided list that names a result decided but changed since by its finding key", () => {
  // given
  const run = readRunFolder(createRunFolderWithAResultChangedSince(), false);

  // when
  const resolved = resolveDecidedList({ round: null, decided: [{ displayName: "HallBooking#release", check: "S5", reason: "fix apart", says: "the mail is sent apart" }] }, run);

  // then
  assert.deepEqual(resolved.defects, []);
  assert.equal(resolved.decisionOfFindingMap.size, 1);
});
