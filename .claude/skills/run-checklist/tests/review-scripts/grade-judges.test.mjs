import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const grader = path.resolve(here, "../../../../../plugins/laminar/evals/grade.mjs");

const BOARDING_GATE_REVIEW = [
  "## Simplicity",
  "",
  "### Production code",
  "",
  "1. Method `admits` in `BoardingGate`",
  "   - Prediction Failure: Admits reads as a pure question but the body also books the seat.",
  "   - Direction: Rename admits for the booking it makes.",
  "   - Confidence: High",
  "",
].join("\n");

const EXPECTED_PREDICTION_FAILURE = [
  "# boarding-gate",
  "",
  "1. Method `BoardingGate#admits`",
  "   - Prediction Failure",
  "",
  "## Must not appear",
  "",
  "Any other finding, except Integration Test Needed, because the case plants 1 defect only",
  "",
].join("\n");

const caseFolderWith = (expectation, judges) => {
  const folder = createTemporaryFolder("laminar-grade-judges-test-");
  const caseDir = path.join(folder, "boarding-gate");
  fs.mkdirSync(caseDir);
  fs.writeFileSync(path.join(caseDir, "expected.md"), expectation);
  if (judges !== null) fs.writeFileSync(path.join(caseDir, "judges.txt"), `${judges}\n`);
  fs.writeFileSync(path.join(folder, "review.md"), BOARDING_GATE_REVIEW);
  return { folder, caseDir, review: path.join(folder, "review.md") };
};

const ran = (...args) => {
  const run = spawnSync(process.execPath, [grader, ...args], { encoding: "utf8" });
  return { status: run.status, lines: run.stdout.split("\n").filter(Boolean) };
};

const withCase = (expectation, judges, action) => {
  const made = caseFolderWith(expectation, judges);
  try { return action(made); } finally { fs.rmSync(made.folder, { recursive: true, force: true }); }
};

test("should print the judges flag of a case that lists its judge types", () => {
  // given
  const judges = "simplicity-method,correctness-prevention";

  // when
  const result = withCase(EXPECTED_PREDICTION_FAILURE, judges, made => ran("--judges", made.caseDir));

  // then
  assert.equal(result.status, 0);
  assert.deepEqual(result.lines, ["--judges simplicity-method,correctness-prevention"]);
});

test("should print nothing for a case with no judges file", () => {
  // given
  const judges = null;

  // when
  const result = withCase(EXPECTED_PREDICTION_FAILURE, judges, made => ran("--judges", made.caseDir));

  // then
  assert.equal(result.status, 0);
  assert.deepEqual(result.lines, []);
});

test("should warn when no listed judge type answers the check of an expected finding", () => {
  // given
  const judges = "correctness-prevention";

  // when
  const result = withCase(EXPECTED_PREDICTION_FAILURE, judges, made => ran(made.caseDir, made.review));

  // then
  assert.ok(result.lines.includes("WARN  Method BoardingGate#admits, Prediction Failure — no judge type in judges.txt answers this check"));
});

test("should not warn when a listed judge type answers the check of an expected finding", () => {
  // given
  const judges = "judge-simplicity-method";

  // when
  const result = withCase(EXPECTED_PREDICTION_FAILURE, judges, made => ran(made.caseDir, made.review));

  // then
  assert.ok(!result.lines.some(line => line.startsWith("WARN")));
});

test("should name the judge types the any other finding line was graded over and keep the summary line last", () => {
  // given
  const judges = "simplicity-method";

  // when
  const result = withCase(EXPECTED_PREDICTION_FAILURE, judges, made => ran(made.caseDir, made.review));

  // then
  assert.equal(result.status, 0);
  assert.deepEqual(result.lines, [
    "PASS  Method BoardingGate#admits, Prediction Failure — raised at confidence high",
    "PASS  Any other finding, except Integration Test Needed — none raised",
    "NOTE  Any other finding was graded over only the judge types in judges.txt: simplicity-method",
    "2/2 graded results passed in boarding-gate, 1 finding(s) and 0 item(s) to consider in the run",
  ]);
});

test("should say the any other finding line was graded over every judge type when the case has no judges file", () => {
  // given
  const judges = null;

  // when
  const result = withCase(EXPECTED_PREDICTION_FAILURE, judges, made => ran(made.caseDir, made.review));

  // then
  assert.ok(result.lines.includes("NOTE  Any other finding was graded over every judge type, because the case has no judges.txt"));
});

test("should stop with an error when the judges flag names no case folder", () => {
  // given
  const missingCase = path.join(os.tmpdir(), "laminar-grade-judges-test-no-such-case");

  // when
  const printed = ran("--judges", missingCase);

  // then
  assert.notEqual(printed.status, 0);
  assert.deepEqual(printed.lines, []);
});

test("should pass a forbidden finding on a class when the run raises it only on a method of that class", () => {
  // given
  const expectation = [
    "# boarding-gate",
    "",
    "## Must not appear",
    "",
    "Class `BoardingGate`, Prediction Failure, because the class admits passengers as its name predicts",
    "",
  ].join("\n");

  // when
  const printed = withCase(expectation, null, made => ran(made.caseDir, made.review));

  // then
  assert.equal(printed.status, 0);
  assert.ok(printed.lines.some(line => line.startsWith("PASS  Class BoardingGate, Prediction Failure")), printed.lines.join("\n"));
});
