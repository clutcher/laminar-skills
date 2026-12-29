import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import {
  CREATE_TEST_ORDER_ID,
  EVALS_FOLDER,
  createCaseLineText,
  createExpectedText,
  createFinding,
  createResult,
  writeTheDocumentCase,
  writeTheRunFolder,
} from "./documentCaseFixture.mjs";

const createLine = label => createCaseLineText({ label, abstractionId: CREATE_TEST_ORDER_ID, check: "Prediction Failure", name: "Create Test Order", section: "Sandbox", lines: "1" });

const grade = (caseOptions, ...options) => spawnSync("node", [
  path.join(EVALS_FOLDER, "grade-document.mjs"),
  writeTheDocumentCase(caseOptions),
  writeTheRunFolder({ results: [createResult({ abstractionId: CREATE_TEST_ORDER_ID })], findings: [createFinding({ abstractionId: CREATE_TEST_ORDER_ID })] }),
  ...options,
], { encoding: "utf8" });

const CASE_WITH_A_HELD_OUT_LINE = { expectedText: createExpectedText(createLine("E1")), heldOutText: createExpectedText(createLine("H-E1")) };

test("should print the held-out lines only as counts", () => {
  // when
  const { stdout, stderr } = grade(CASE_WITH_A_HELD_OUT_LINE);

  // then
  assert.match(stdout, /^(PASS|FAIL) {2}E1 /m, stderr);
  assert.doesNotMatch(stdout, /H-E1/);
  assert.match(stdout, /2\/2 lines passed in the held-out part/);
});

test("should print each held-out line when its option is given", () => {
  // when
  const { stdout } = grade(CASE_WITH_A_HELD_OUT_LINE, "--show-held-out");

  // then
  assert.match(stdout, /^(PASS|FAIL) {2}H-E1 /m);
});

test("should hide the text of a held-out line that is out of its form", () => {
  // given
  const caseOptions = { expectedText: createExpectedText(createLine("E1")), heldOutText: createExpectedText(createLine("H-E1").replace("Prediction Failure", "a secret value")) };

  // when
  const { stderr, status } = grade(caseOptions);

  // then
  assert.equal(status, 2);
  assert.doesNotMatch(stderr, /a secret value|H-E1/);
});
