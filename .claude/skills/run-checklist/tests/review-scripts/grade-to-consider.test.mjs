import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const grader = path.resolve(here, "../../../../../plugins/laminar/evals/grade.mjs");

const EXPECTATION = [
  "# parcel-sizes",
  "",
  "## To consider",
  "",
  "1. Variable `OVERSIZED` in `ParcelSize`",
  "   - Incomplete Mental Model",
  "   - Also in `ParcelSize`",
  "",
  "## Must not appear",
  "",
  "Variable `OVERSIZED` in `ParcelSize`, Incomplete Mental Model",
  "Any other finding",
  "Any other consideration",
  "",
].join("\n");

const THE_QUESTION_ITEM = [
  "1. Variable `OVERSIZED` in `ParcelSize`",
  "   - Incomplete Mental Model: Must applications `depot` and `courier` always give the same answer, or is the copy kept on purpose?",
  "   - Found: The depot knows an oversized parcel that the courier does not.",
  "   - Also in `ParcelSize`.",
  "",
];

const THE_SAME_ITEM_AS_A_FINDING = [
  "1. Variable `OVERSIZED` in `ParcelSize`",
  "   - Incomplete Mental Model: The depot knows an oversized parcel that the courier does not.",
  "   - Also in `ParcelSize`.",
  "   - Confidence: Low. To confirm: whether the courier reads the size.",
  "",
];

const ANOTHER_QUESTION = [
  "2. Method `weigh` in `ParcelScale`",
  "   - Prediction Failure: The change did not touch this code. Should it change now, in a later change, or stay as it is?",
  "   - Found: The name promises a weight while the method stores it.",
  "",
];

const graded = review => {
  const folder = createTemporaryFolder("laminar-grade-to-consider-test-");
  const caseDir = path.join(folder, "parcel-sizes");
  fs.mkdirSync(caseDir);
  fs.writeFileSync(path.join(caseDir, "expected.md"), EXPECTATION);
  fs.writeFileSync(path.join(folder, "review.md"), review);
  const run = spawnSync(process.execPath, [grader, caseDir, path.join(folder, "review.md")], { encoding: "utf8" });
  fs.rmSync(folder, { recursive: true, force: true });
  return { status: run.status, lines: run.stdout.trim().split("\n") };
};

const reviewOf = (findings, considerations) => ["**Run**", "", "## Findings", "", "Nothing was found.", "", ...findings, "## To consider", "", ...considerations, "## Limits", "", "It does not find logic errors."].join("\n");

test("should pass an expected item to consider where the run prints it under To consider", () => {
  // when
  const result = graded(reviewOf([], THE_QUESTION_ITEM));

  // then
  assert.equal(result.status, 0);
  assert.ok(result.lines.includes("PASS  Variable OVERSIZED in ParcelSize, Incomplete Mental Model — raised under To consider"));
  assert.equal(result.lines.at(-1), "4/4 graded results passed in parcel-sizes, 0 finding(s) and 1 item(s) to consider in the run");
});

test("should fail an expected item to consider where the run prints it as a finding", () => {
  // when
  const result = graded(["**Run**", "", "## Simplicity", "", "### Production code", "", ...THE_SAME_ITEM_AS_A_FINDING].join("\n"));

  // then
  assert.equal(result.status, 1);
  assert.ok(result.lines.includes("FAIL  Variable OVERSIZED in ParcelSize, Incomplete Mental Model — nothing raised under To consider"));
  assert.ok(result.lines.includes("FAIL  Variable OVERSIZED in ParcelSize, Incomplete Mental Model — 1 forbidden finding(s) raised"));
});

test("should fail an item to consider that no expected item names where the case allows no other", () => {
  // when
  const result = graded(reviewOf([], [...THE_QUESTION_ITEM, ...ANOTHER_QUESTION]));

  // then
  assert.equal(result.status, 1);
  assert.ok(result.lines.includes("FAIL  Method weigh in ParcelScale, Prediction Failure — raised under To consider, and the case allows no other"));
});
