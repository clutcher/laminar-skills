import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createAbstractionsFile, createRelation } from "../../run-checklist/tests/abstraction-review/abstractionsFixture.mjs";
import {
  CREATE_TEST_ORDER_ID,
  GET_ORDER_STATUS_ID,
  GET_ORDER_STATUS_LINE,
  LIST_ORDERS_ID,
  RESET_SANDBOX_ID,
  SANDBOX_ID,
  SANDBOX_LINE,
  createCaseAbstractions,
  createCaseLineText,
  createExpectedText,
  createHeldOutText,
  writeTheDocumentCase,
} from "../../run-checklist/tests/abstraction-review/documentCaseFixture.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));

const { checkTheDocumentCase, formatTheVerdict, readChecksByFailure } = await import(path.join(here, "../scripts/eval-integrity/check-documents.mjs"));

const checks = await readChecksByFailure();

const createGetOrderStatusLineText = overrides => createCaseLineText({ label: "E1", abstractionId: GET_ORDER_STATUS_ID, name: "Get order status", section: "Resources", lines: GET_ORDER_STATUS_LINE, ...overrides });

const createSandboxLineText = overrides => createCaseLineText({
  label: "E1",
  abstractionId: SANDBOX_ID,
  check: "Unnamed Part Failure",
  name: "Sandbox",
  section: "Sandbox",
  lines: SANDBOX_LINE,
  ...overrides,
});

function writeTheFrozenCase(expectedLine, relations = []) {
  const caseDir = writeTheDocumentCase(expectedLine === undefined ? {} : { expectedText: createExpectedText(expectedLine) });
  fs.writeFileSync(path.join(caseDir, "abstractions.json"), JSON.stringify(createAbstractionsFile(createCaseAbstractions(), relations)));
  return caseDir;
}

const findProblemsOfTheExpectedLine = expectedLine => checkTheDocumentCase(writeTheFrozenCase(expectedLine), checks);

const assertAProblemStartsWith = (problems, start) => assert.ok(problems.some(problem => problem.startsWith(start)), problems.join("; "));

test("shouldFindNoProblemWhenEveryLineIsLiveForACheckOfTheSkill", () => {
  const problems = checkTheDocumentCase(writeTheDocumentCase(), checks);

  assert.deepEqual(problems, []);
  assert.equal(formatTheVerdict(problems), "OK");
});

test("shouldFailWhenTheSkillHoldsNoCheckOfTheFailureOfALine", () => {
  const otherChecks = checks.filter(check => check.failure !== "Prediction Failure");

  const problems = checkTheDocumentCase(writeTheDocumentCase(), otherChecks);

  assertAProblemStartsWith(problems, "E1: no check of the skill raises \"Prediction Failure\"");
  assert.match(formatTheVerdict(problems), /^BROKEN: /);
});

test("shouldFailWhenTheLinesOfAnExpectedLineDoNotHoldItsName", () => {
  const problems = findProblemsOfTheExpectedLine(createGetOrderStatusLineText({ lines: 6 }));

  assertAProblemStartsWith(problems, "E1: the lines of document.md that the line names do not hold the name");
});

test("shouldOnlyCountTheProblemsOfALineOfTheHeldOutFile", () => {
  const heldOutText = createHeldOutText(GET_ORDER_STATUS_LINE);

  const problems = checkTheDocumentCase(writeTheDocumentCase({ heldOutText }), checks);

  assert.deepEqual(problems, ["held-out.md: 2 problem(s), not printed"]);
});

test("shouldReportTheFormStopWhenTheLinesFieldOfALineIsNoRange", () => {
  const problems = findProblemsOfTheExpectedLine(createGetOrderStatusLineText({ lines: "line five" }));

  assert.equal(problems.length, 1);
  assert.match(problems[0], /E1: the field "- Lines:" holds "line five"/);
});

test("shouldFailWhenTheIdOfALineStandsInNoAbstractionOfTheFrozenFile", () => {
  const problems = findProblemsOfTheExpectedLine(createGetOrderStatusLineText({ abstractionId: "design:/cancel-order" }));

  assertAProblemStartsWith(problems, "E1: the id design:/cancel-order stands in no abstraction of the frozen abstractions.json");
});

test("shouldFailWhenAnExpectedLineOfACheckOnInnerAbstractionsNamesNoDetails", () => {
  const problems = findProblemsOfTheExpectedLine(createSandboxLineText());

  assertAProblemStartsWith(problems, "E1: an expected line of Unnamed Part Failure needs a \"- Details:\" field");
});

test("shouldFindNoProblemWhenTheDetailsNameEveryInnerAbstractionOfTheLine", () => {
  const sandboxLineText = createSandboxLineText({ label: "H-E2", details: [RESET_SANDBOX_ID, CREATE_TEST_ORDER_ID] });
  const caseDir = writeTheFrozenCase();
  fs.writeFileSync(path.join(caseDir, "held-out.md"), createHeldOutText().replace("## Must not appear", `${sandboxLineText}## Must not appear`));

  const problems = checkTheDocumentCase(caseDir, checks);

  assert.deepEqual(problems, []);
});

test("shouldFailWhenADetailIsNoInnerAbstractionOfTheLine", () => {
  const problems = findProblemsOfTheExpectedLine(createSandboxLineText({ details: [GET_ORDER_STATUS_ID] }));

  assertAProblemStartsWith(problems, `E1: the detail ${GET_ORDER_STATUS_ID} is no inner abstraction of ${SANDBOX_ID}`);
});

test("shouldFailWhenADetailOfTheSecondDetailsFieldIsNoInnerAbstractionOfTheLine", () => {
  const problems = findProblemsOfTheExpectedLine(createSandboxLineText({ details: [RESET_SANDBOX_ID], otherDetails: [GET_ORDER_STATUS_ID] }));

  assertAProblemStartsWith(problems, `E1: the detail ${GET_ORDER_STATUS_ID} is no inner abstraction of ${SANDBOX_ID}`);
});

test("shouldFailWhenALineOfACheckOnOtherFieldsNamesDetails", () => {
  const problems = findProblemsOfTheExpectedLine(createGetOrderStatusLineText({ details: [RESET_SANDBOX_ID] }));

  assertAProblemStartsWith(problems, "E1: takes no \"- Details:\" field");
});

test("shouldFailWhenTheRunNeverAsksThePairOfALine", () => {
  const problems = findProblemsOfTheExpectedLine(createGetOrderStatusLineText({ check: "Incomplete Mental Model" }));

  assertAProblemStartsWith(problems, `E1: the run never asks a check of Incomplete Mental Model on ${GET_ORDER_STATUS_ID}`);
});

const OWNED_DATA_LINE = createGetOrderStatusLineText({ check: "Incomplete Mental Model" });

const createRelationsOfTheOwnedData = ownerId => [
  createRelation({ kind: "writes", fromId: LIST_ORDERS_ID, toId: GET_ORDER_STATUS_ID, text: "sets the status" }),
  createRelation({ kind: "owns", fromId: ownerId, toId: GET_ORDER_STATUS_ID, text: "keeps the status" }),
];

test("shouldFailWhenEveryStepOfThePairIsLeftOut", () => {
  const caseDir = writeTheFrozenCase(OWNED_DATA_LINE, createRelationsOfTheOwnedData(LIST_ORDERS_ID));

  const problems = checkTheDocumentCase(caseDir, checks);

  assertAProblemStartsWith(problems, `E1: the run never asks a check of Incomplete Mental Model on ${GET_ORDER_STATUS_ID}`);
});

test("shouldFindNoProblemWhenTheOnlyWriterIsNotTheOwner", () => {
  const caseDir = writeTheFrozenCase(OWNED_DATA_LINE, createRelationsOfTheOwnedData(RESET_SANDBOX_ID));

  const problems = checkTheDocumentCase(caseDir, checks);

  assert.deepEqual(problems, []);
});

test("shouldCountNoExpectedQuestionAsAPlantedFailureOfTheHeldOutPart", () => {
  const heldOutText = createHeldOutText().replace("- Name: `Reset sandbox`", "- Result: to consider\n- Name: `Reset sandbox`");

  const problems = checkTheDocumentCase(writeTheDocumentCase({ heldOutText }), checks);

  assert.deepEqual(problems, ["the held-out part holds no planted failure"]);
});
