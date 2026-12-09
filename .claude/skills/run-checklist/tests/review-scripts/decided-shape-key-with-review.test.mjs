import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const designScripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { resolveDecidedList } = await import(path.join(designScripts, "plan/DecidedList.mjs"));
const { findShapeDecidedDefects } = await import(path.join(designScripts, "check/DecidedCheck.mjs"));
const { readRunFolder, readShapeRunFolders } = await import(path.join(designScripts, "round/RunFolder.mjs"));

const DESK_FILE = "src/main/java/org/example/bakery/OrderDesk.java";

const createSarifResult = (displayName, check) => ({
  ruleId: check, level: "warning", message: { text: `${check} on ${displayName}` },
  locations: [{ physicalLocation: { artifactLocation: { uri: DESK_FILE }, region: { startLine: 12 } } }],
  properties: { abstraction: displayName, scale: "method", check, test_code: false },
});

const createReviewText = (displayName, lead) => ["**Run** · repository mode", "## Simplicity", "### Production code", `1. Method \`${displayName.split("#")[1]}\` in \`OrderDesk\``, `   - ${lead}: ${displayName} does it.`, "## Limits", ""].join("\n");

const writeRunFolder = (folder, displayName, check, lead) => {
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, "prepare.json"), JSON.stringify({ codeUnderReview: [] }));
  fs.writeFileSync(path.join(folder, "review.md"), createReviewText(displayName, lead));
  fs.writeFileSync(path.join(folder, "review.sarif"), JSON.stringify({ runs: [{ results: [createSarifResult(displayName, check)] }] }));
  return folder;
};

// The input run holds OrderDesk#takeOrder with S2, and the shape run 5 holds OrderDesk#closeDay with S5, which only a shape run raised.
const createRuns = () => {
  const parent = createTemporaryFolder("decided-shape-key-");
  const inputRun = readRunFolder(writeRunFolder(path.join(parent, "review-1"), "OrderDesk#takeOrder", "S2", "Prediction Failure"), false);
  const shapeRuns = readShapeRunFolders([path.join(writeRunFolder(path.join(parent, "shape-runs", "5"), "OrderDesk#closeDay", "S5", "Unnamed Part Failure"), "review.md")]);
  return { inputRun, shapeRuns };
};

const createDecided = (displayName, check, fields = {}) => ({ displayName, check, reason: "fix apart", says: "the close is fixed apart", ...fields });

test("should answer the item of a shape run by its finding key where the input run does not hold the key", () => {
  // given
  const { inputRun, shapeRuns } = createRuns();

  // when
  const resolved = resolveDecidedList({ round: null, decided: [createDecided("OrderDesk#closeDay", "S5", { decidedBy: "user" })] }, inputRun, () => "", null, shapeRuns);

  // then
  assert.deepEqual(resolved.defects, []);
  assert.deepEqual(resolved.decidedShapeItems.map(({ shapeRun, number, check, decision }) => [shapeRun, number, check, decision.decidedBy, decision.reason]), [[5, 1, "S5", "user", "fix apart"]]);
});

test("should ask the model to carry the reason of the shape item that the list decides", () => {
  // given
  const { inputRun, shapeRuns } = createRuns();
  const { decidedShapeItems } = resolveDecidedList({ round: null, decided: [createDecided("OrderDesk#closeDay", "S5")] }, inputRun, () => "", null, shapeRuns);

  // when
  const defectsWithNoObject = findShapeDecidedDefects({ decisions: { findings: [] } }, decidedShapeItems);
  const defectsWithTheObject = findShapeDecidedDefects({ decisions: { findings: [{ run: 5, number: 1, reason: "fix apart", says: "the close is fixed apart", decidedBy: "caller" }] } }, decidedShapeItems);

  // then
  assert.deepEqual(defectsWithNoObject.map(defect => defect.code), ["decided-not-carried"]);
  assert.deepEqual(defectsWithTheObject, []);
});

test("should keep decided-key-unknown for a key that neither the input run nor a shape run holds", () => {
  // given
  const { inputRun, shapeRuns } = createRuns();

  // when
  const resolved = resolveDecidedList({ round: null, decided: [createDecided("OrderDesk#sweepFloor", "S5")] }, inputRun, () => "", null, shapeRuns);

  // then
  assert.deepEqual(resolved.defects.map(defect => defect.code), ["decided-key-unknown"]);
  assert.deepEqual(resolved.decidedShapeItems, []);
});

test("should keep decided-key-unknown for a shape key with the check of no finding of it, and for an item number", () => {
  // given
  const { inputRun, shapeRuns } = createRuns();

  // when
  const resolved = resolveDecidedList({ round: null, decided: [createDecided("OrderDesk#closeDay", "S2"), { number: 7, reason: "fix apart", says: "no such item" }] }, inputRun, () => "", null, shapeRuns);

  // then
  assert.deepEqual(resolved.defects.map(defect => defect.code), ["decided-key-unknown", "decided-key-unknown"]);
});

test("should decide a key of the input run as before and put no shape item beside it", () => {
  // given
  const { inputRun, shapeRuns } = createRuns();

  // when
  const resolved = resolveDecidedList({ round: null, decided: [createDecided("OrderDesk#takeOrder", "S2")] }, inputRun, () => "", null, shapeRuns);

  // then
  assert.deepEqual(resolved.defects, []);
  assert.equal(resolved.decisionOfFindingCheckMap.size, 1);
  assert.deepEqual(resolved.decidedShapeItems, []);
});
