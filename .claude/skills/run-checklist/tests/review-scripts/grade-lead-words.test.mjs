import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const grader = path.resolve(here, "../../../../../plugins/laminar/evals/grade.mjs");

const TWO_CHECK_REVIEW = [
  "## Simplicity",
  "",
  "### Production code",
  "",
  "1. Method `admits` in `BoardingGate`",
  "   - Prediction Failure: Admits reads as a pure question but the body also books the seat.",
  "   - Unnamed Part Failure: Admits holds an unnamed seat check under a comment.",
  "   - Directions:",
  "     - Prediction Failure: Rename admits for the booking it makes.",
  "     - Unnamed Part Failure: Name the seat check as a method of its own.",
  "   - Also in:",
  "     - Unnamed Part Failure: `BoardingGate#reopen`.",
  "   - Confidence:",
  "     - Prediction Failure: High",
  "     - Unnamed Part Failure: Moderate. To confirm: whether the seat check is part of admitting a passenger.",
  "",
].join("\n");

const expectationOf = (items, mustNot) => [
  "# boarding-gate",
  "",
  ...items,
  "",
  "## Must not appear",
  "",
  ...mustNot,
  "",
].join("\n");

const graded = (expectation, review) => {
  const folder = createTemporaryFolder("laminar-grade-test-");
  const caseDir = path.join(folder, "boarding-gate");
  fs.mkdirSync(caseDir);
  fs.writeFileSync(path.join(caseDir, "expected.md"), expectation);
  fs.writeFileSync(path.join(folder, "review.md"), review);
  const run = spawnSync(process.execPath, [grader, caseDir, path.join(folder, "review.md")], { encoding: "utf8" });
  fs.rmSync(folder, { recursive: true, force: true });
  return { status: run.status, lines: run.stdout.trim().split("\n") };
};

test("should pass an expected finding whose check is the second check of a raised item at the confidence nested under that check", () => {
  // given
  const expectation = expectationOf([
    "1. Method `BoardingGate#admits`",
    "   - Prediction Failure",
    "2. Method `BoardingGate#admits`",
    "   - Unnamed Part Failure",
    "   - Confidence: Moderate",
  ], []);

  // when
  const result = graded(expectation, TWO_CHECK_REVIEW);

  // then
  assert.equal(result.status, 0);
  assert.deepEqual(result.lines, [
    "PASS  Method BoardingGate#admits, Prediction Failure — raised at confidence high",
    "PASS  Method BoardingGate#admits, Unnamed Part Failure — raised at confidence moderate",
    "2/2 graded results passed in boarding-gate, 1 finding(s) and 0 item(s) to consider in the run",
  ]);
});

test("should fail a forbidden finding whose check is the second check of a raised item", () => {
  // given
  const expectation = expectationOf([
    "1. Method `BoardingGate#admits`",
    "   - Prediction Failure",
  ], [
    "Method `BoardingGate#admits`, Unnamed Part Failure, because the seat check is the whole of admitting a passenger",
  ]);

  // when
  const result = graded(expectation, TWO_CHECK_REVIEW);

  // then
  assert.equal(result.status, 1);
  assert.ok(result.lines.includes("FAIL  Method BoardingGate#admits, Unnamed Part Failure — 1 forbidden finding(s) raised"));
});

test("should fail any other finding on the second check of an item whose first check was expected", () => {
  // given
  const expectation = expectationOf([
    "1. Method `BoardingGate#admits`",
    "   - Prediction Failure",
  ], [
    "Any other finding, because the case plants 1 defect only",
  ]);

  // when
  const result = graded(expectation, TWO_CHECK_REVIEW);

  // then
  assert.equal(result.status, 1);
  assert.ok(result.lines.includes("FAIL  Method admits in BoardingGate, Unnamed Part Failure — raised, and the case allows no other finding"));
});

test("should let the second check of an item pass as any other finding when the case excepts its lead word", () => {
  // given
  const expectation = expectationOf([
    "1. Method `BoardingGate#admits`",
    "   - Prediction Failure",
  ], [
    "Any other finding, except Unnamed Part Failure, because the case plants 1 defect only",
  ]);

  // when
  const result = graded(expectation, TWO_CHECK_REVIEW);

  // then
  assert.equal(result.status, 0);
  assert.ok(result.lines.includes("PASS  Any other finding, except Unnamed Part Failure — none raised"));
});

test("should fail an expected finding whose confidence differs from the confidence nested under its check", () => {
  // given
  const expectation = expectationOf([
    "1. Method `BoardingGate#admits`",
    "   - Prediction Failure",
    "   - Confidence: Moderate",
  ], []);

  // when
  const result = graded(expectation, TWO_CHECK_REVIEW);

  // then
  assert.equal(result.status, 1);
  assert.ok(result.lines.includes("FAIL  Method BoardingGate#admits, Prediction Failure — raised at confidence high, expected moderate"));
});

test("should read a second place nested under the also in point of an item of two checks", () => {
  // given
  const expectation = expectationOf([
    "1. Method `BoardingGate#admits`",
    "   - Unnamed Part Failure",
    "   - Also in `BoardingGate#reopen`",
  ], []);

  // when
  const result = graded(expectation, TWO_CHECK_REVIEW);

  // then
  assert.equal(result.status, 0);
  assert.ok(result.lines.includes("PASS  Method BoardingGate#admits, Unnamed Part Failure — raised at confidence moderate, also in BoardingGate#reopen"));
});

test("should read the confidence of a single check item from its own confidence point", () => {
  // given
  const review = [
    "1. Method `admits` in `BoardingGate`",
    "   - Prediction Failure: Admits reads as a pure question but the body also books the seat.",
    "   - Direction: Rename admits for the booking it makes.",
    "   - Confidence: Low. To confirm: whether admitting a passenger books the seat.",
    "",
  ].join("\n");
  const expectation = expectationOf(["1. Method `BoardingGate#admits`", "   - Prediction Failure", "   - Confidence: Low"], []);

  // when
  const result = graded(expectation, review);

  // then
  assert.deepEqual(result.lines, [
    "PASS  Method BoardingGate#admits, Prediction Failure — raised at confidence low",
    "1/1 graded results passed in boarding-gate, 1 finding(s) and 0 item(s) to consider in the run",
  ]);
});

const DESIGN_REVIEW = [
  "## Design",
  "",
  "### Production code",
  "",
  "1. Class `FareRequest`",
  "   - Prediction Failure / Incomplete Mental Model (Scoped Parameters): The fare request now carries seat values that only the seat map reads.",
  "   - Direction: Ask whether the fare lookup needs the seat values at all.",
  "   - Confidence: Moderate. To confirm: whether a fare rule reads the seat class.",
  "",
].join("\n");

const COMBINED_DESIGN_REVIEW = [
  "## Design",
  "",
  "### Production code",
  "",
  "1. Class `FareRequest`",
  "   - Prediction Failure / Incomplete Mental Model (Scoped Parameters) / Unnamed Part Failure: The fare request carries seat values under a name that covers fares only.",
  "   - Direction: Ask whether the fare lookup needs the seat values at all.",
  "",
].join("\n");

test("should pass an expected Design finding named by the book's name in the brackets of its lead line", () => {
  // given
  const expectation = expectationOf([
    "1. Class `FareRequest`",
    "   - Scoped Parameters",
    "   - Confidence: Moderate",
  ], []);

  // when
  const result = graded(expectation, DESIGN_REVIEW);

  // then
  assert.equal(result.status, 0);
  assert.deepEqual(result.lines, [
    "PASS  Class FareRequest, Scoped Parameters — raised at confidence moderate",
    "1/1 graded results passed in boarding-gate, 1 finding(s) and 0 item(s) to consider in the run",
  ]);
});

test("should pass an expected Design finding named by its whole lead line", () => {
  // given
  const expectation = expectationOf([
    "1. Class `FareRequest`",
    "   - Prediction Failure / Incomplete Mental Model (Scoped Parameters)",
  ], []);

  // when
  const result = graded(expectation, DESIGN_REVIEW);

  // then
  assert.equal(result.status, 0);
  assert.ok(result.lines[0].startsWith("PASS  Class FareRequest, Prediction Failure / Incomplete Mental Model (Scoped Parameters)"));
});

test("should not match a Simplicity Prediction Failure against a Design lead that holds the same words", () => {
  // given
  const expectation = expectationOf([
    "1. Class `FareRequest`",
    "   - Prediction Failure",
  ], [
    "Any other finding, because the case plants 1 defect only",
  ]);

  // when
  const result = graded(expectation, DESIGN_REVIEW);

  // then
  assert.equal(result.status, 1);
  assert.ok(result.lines.some(line => line.startsWith("FAIL  Class FareRequest, Prediction Failure")));
  assert.ok(result.lines.includes("FAIL  Class FareRequest, Prediction Failure / Incomplete Mental Model (Scoped Parameters) — raised, and the case allows no other finding"));
});

test("should read a combined lead line that holds a Design lead as each check it names", () => {
  // given
  const expectation = expectationOf([
    "1. Class `FareRequest`",
    "   - Scoped Parameters",
    "2. Class `FareRequest`",
    "   - Unnamed Part Failure",
  ], [
    "Class `FareRequest`, Prediction Failure, because the name of the type predicts what it holds",
  ]);

  // when
  const result = graded(expectation, COMBINED_DESIGN_REVIEW);

  // then
  assert.equal(result.status, 0);
  assert.deepEqual(result.lines, [
    "PASS  Class FareRequest, Scoped Parameters — raised at confidence high",
    "PASS  Class FareRequest, Unnamed Part Failure — raised at confidence high",
    "PASS  Class FareRequest, Prediction Failure — no forbidden finding raised",
    "3/3 graded results passed in boarding-gate, 1 finding(s) and 0 item(s) to consider in the run",
  ]);
});

const VARIABLE_AND_CLASS_REVIEW = [
  "## Simplicity",
  "",
  "### Production code",
  "",
  "1. Variable `GATE_LIMIT` in `BoardingGate`",
  "   - Prediction Failure: Gate limit does not say what it limits.",
  "   - Directions: Name the constant for the seats it counts.",
  "   - Confidence: High",
  "2. Class `BoardingGate`",
  "   - Prediction Failure: Boarding gate also books the seat.",
  "   - Directions: Move the booking out of the gate.",
  "   - Confidence: High",
  "",
].join("\n");

test("should except a raised Variable Prediction Failure where the case excepts Variable Prediction Failure", () => {
  // given
  const expectation = expectationOf([], ["Any other finding, except Variable Prediction Failure"]);

  // when
  const result = graded(expectation, VARIABLE_AND_CLASS_REVIEW);

  // then
  assert.deepEqual(result.lines.filter(line => line.startsWith("FAIL")), [
    "FAIL  Class BoardingGate, Prediction Failure — raised, and the case allows no other finding",
  ]);
});

test("should fail a raised Class Prediction Failure where the case excepts only Variable Prediction Failure", () => {
  // given
  const expectation = expectationOf([], ["Any other finding, except Variable Prediction Failure"]);

  // when
  const result = graded(expectation, VARIABLE_AND_CLASS_REVIEW);

  // then
  assert.equal(result.status, 1);
  assert.ok(result.lines.includes("FAIL  Class BoardingGate, Prediction Failure — raised, and the case allows no other finding"));
});

test("should except a raised Prediction Failure of every kind where the case excepts Prediction Failure with no kind", () => {
  // given
  const expectation = expectationOf([], ["Any other finding, except Prediction Failure"]);

  // when
  const result = graded(expectation, VARIABLE_AND_CLASS_REVIEW);

  // then
  assert.equal(result.status, 0);
  assert.ok(result.lines.includes("PASS  Any other finding, except Prediction Failure — none raised"));
});
