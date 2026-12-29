import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const grader = path.resolve(here, "../../../../../plugins/laminar/evals/grade.mjs");

const expectationWithConfidence = confidencePoint => [
  "# cabin-booking",
  "",
  "## Correctness · Prevention",
  "",
  "### Production code",
  "",
  "1. Class `BookedCabin`",
  "   - Exclude Illegal States",
  ...(confidencePoint ? [confidencePoint] : []),
  "   - Also accepted on: Method `CabinDesk#bookCabin`",
  "",
  "## Must not appear",
  "",
  "Any other finding",
  "",
].join("\n");

const reviewWithItem = (kind, name, enclosingName, lead, confidence) => [
  "## Correctness · Prevention",
  "",
  "### Production code",
  "",
  `1. ${kind} \`${name}\`${enclosingName ? ` in \`${enclosingName}\`` : ""}`,
  `   - ${lead}: The boarding status is free text with 2 values, so a caller can store any other text.`,
  `   - Confidence: ${confidence}`,
  "",
].join("\n");

const graded = (expectation, review) => {
  const folder = createTemporaryFolder("laminar-grade-accepted-abstraction-test-");
  const caseDir = path.join(folder, "cabin-booking");
  fs.mkdirSync(caseDir);
  fs.writeFileSync(path.join(caseDir, "expected.md"), expectation);
  fs.writeFileSync(path.join(folder, "review.md"), review);
  const run = spawnSync(process.execPath, [grader, caseDir, path.join(folder, "review.md")], { encoding: "utf8" });
  return { status: run.status, lines: run.stdout.trim().split("\n") };
};

const THE_EXPECTED_HEAD = "Class BookedCabin, Exclude Illegal States";

test("should pass an expected item when the run raises its check on the abstraction the item accepts", () => {
  // when
  const result = graded(expectationWithConfidence(), reviewWithItem("Method", "bookCabin", "CabinDesk", "Exclude Illegal States", "Low."));

  // then
  assert.equal(result.status, 0, result.lines.join("\n"));
  assert.ok(result.lines.some(line => line.startsWith(`PASS  ${THE_EXPECTED_HEAD}`) && line.includes("on the accepted Method bookCabin in CabinDesk")), result.lines.join("\n"));
  assert.ok(result.lines.includes("PASS  Any other finding — none raised"), result.lines.join("\n"));
});

test("should pass an expected item on its own abstraction with no accepted mark", () => {
  // when
  const result = graded(expectationWithConfidence(), reviewWithItem("Class", "BookedCabin", "", "Exclude Illegal States", "High."));

  // then
  assert.equal(result.status, 0, result.lines.join("\n"));
  assert.ok(result.lines.includes(`PASS  ${THE_EXPECTED_HEAD} — raised at confidence high`), result.lines.join("\n"));
});

test("should fail an expected item when the run raises another check on the accepted abstraction", () => {
  // when
  const result = graded(expectationWithConfidence(), reviewWithItem("Method", "bookCabin", "CabinDesk", "Protect the State", "High."));

  // then
  assert.equal(result.status, 1);
  assert.ok(result.lines.includes(`FAIL  ${THE_EXPECTED_HEAD} — no finding raised`), result.lines.join("\n"));
});

test("should fail an expected item when the run raises its check on an abstraction the item does not accept", () => {
  // when
  const result = graded(expectationWithConfidence(), reviewWithItem("Method", "cancelCabin", "CabinDesk", "Exclude Illegal States", "High."));

  // then
  assert.equal(result.status, 1);
  assert.ok(result.lines.includes(`FAIL  ${THE_EXPECTED_HEAD} — no finding raised`), result.lines.join("\n"));
});

test("should grade the confidence of the expected item on the accepted abstraction", () => {
  // when
  const result = graded(expectationWithConfidence("   - Moderate confidence"), reviewWithItem("Method", "bookCabin", "CabinDesk", "Exclude Illegal States", "Low."));

  // then
  assert.equal(result.status, 1);
  assert.ok(result.lines.includes(`FAIL  ${THE_EXPECTED_HEAD} — raised at confidence low, expected moderate`), result.lines.join("\n"));
});

const expectationAcceptedAsAnotherFailure = expectationWithConfidence("   - Also accepted as: Protect the State");

test("should pass an expected item when the run raises the check it is also accepted as", () => {
  // when
  const result = graded(expectationAcceptedAsAnotherFailure, reviewWithItem("Class", "BookedCabin", "", "Protect the State", "High."));

  // then
  assert.equal(result.status, 0, result.lines.join("\n"));
  assert.ok(result.lines.includes(`PASS  ${THE_EXPECTED_HEAD} — raised at confidence high, as the accepted Protect the State`), result.lines.join("\n"));
  assert.ok(result.lines.includes("PASS  Any other finding — none raised"), result.lines.join("\n"));
});

test("should fail an expected item when the run raises neither of its 2 checks", () => {
  // when
  const result = graded(expectationAcceptedAsAnotherFailure, reviewWithItem("Class", "BookedCabin", "", "Fail Fast", "High."));

  // then
  assert.equal(result.status, 1);
  assert.ok(result.lines.includes(`FAIL  ${THE_EXPECTED_HEAD} — no finding raised`), result.lines.join("\n"));
});
