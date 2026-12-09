import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const workflows = path.resolve(here, "../../../../../plugins/laminar/workflows");
const { CHECK_NAMES } = await import(path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts/checks/CheckCatalog.mjs"));
const { compactCodeUnderReview } = await import(path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts/review/prepare/PrepareStep.mjs"));

const A_META_BLOCK = /^export const meta = \{[\s\S]*?\n\}\n/;

const bodyOf = name => fs.readFileSync(path.join(workflows, name), "utf8").replace(A_META_BLOCK, "");

const JUDGE_BODY = bodyOf("review-judge.js");

const RUN_FOLDER = "/runs/parcel-locker-booking";

const PRICING_ITEM = {
  check: "CD5",
  abstractionPlace: { file: "parcel-locker/src/main/java/com/example/lockerpost/shipment/domain/ShipmentPricingCalculator.java", line: 12 },
  evidence: [{ file: "parcel-locker/src/main/java/com/example/lockerpost/shipment/domain/ShipmentPricingCalculator.java", lines: [24, 27] }],
  summary: "The express surcharge for oversized parcels is taken by no test",
  direction: "add a unit test class for the pricing calculator",
  confidence: "moderate",
  branches: [{ file: "parcel-locker/src/main/java/com/example/lockerpost/shipment/domain/ShipmentPricingCalculator.java", line: 27, outcome: "an oversized express parcel pays 1200 cents more" }],
  input: "an express parcel of 61 cm",
};

const BOOKING_PATH = {
  abstractionPlace: { file: "parcel-locker/src/main/java/com/example/lockerpost/shipment/web/ShipmentBookingController.java", line: 22 },
  test: { file: "parcel-locker/src/test/java/com/example/lockerpost/shipment/web/ShipmentBookingControllerTest.java", line: 41 },
  outcome: "a light parcel is booked into a small locker opened by code",
};

const TEST_PLAN_CODE_UNDER_REVIEW = ["U12", "application:parcel-locker", "judge-correctness-test-plan", ["CD4", "CD5", "CD6", "CD7"]];
const TEST_METHOD_CODE_UNDER_REVIEW = ["U4", "method:ShipmentBookingControllerTest#shouldBookALightParcelIntoASmallLocker", "judge-correctness-simplicity-test-method", ["S2", "S4", "S5", "CD2"]];
const CORE_OPERATION_WITH_ITS_OWN_OUTPUT_CODE_UNDER_REVIEW = ["U9", "core:parcel-locker/src/main/java/com/example/lockerpost/shipment/domain/LockerAssignment.java:18", "judge-design-leaked-details", ["D3"], { D3: [] }];
const GATED_PREVENTION_CODE_UNDER_REVIEW = ["U7", "class:LockerDoor", "judge-correctness-prevention", ["CP3"]];

const THE_SCREENED_BATCHES = [{ abstractions: [{ abstractionId: "class:LockerDoor" }] }];

const codeUnderReviewOf = gate => ([id, abstractionId, judgeType, checks, fieldsByCheck = {}]) => ({ id, abstractionId, judgeType, checks: checks.map(check => ({ id: check, fields: fieldsByCheck[check] ?? (gate || {})[check] ?? [] })) });

const preparedOf = (everyCodeUnderReview, gate) => ({
  fileForm: "code-under-review/{id}-{judgeType}.md",
  codeUnderReview: compactCodeUnderReview(everyCodeUnderReview.map(codeUnderReviewOf(gate)), THE_SCREENED_BATCHES),
  screenBatches: [1],
  gate: gate || {},
  checkNames: CHECK_NAMES,
});

async function run(body, args, answer, workflowReturnByScriptPath = {}) {
  const spawned = [];
  const notes = [];
  const workflow = async ({ scriptPath }) => {
    if (!(scriptPath in workflowReturnByScriptPath)) throw new Error(`cannot read ${scriptPath}`);
    return workflowReturnByScriptPath[scriptPath];
  };
  const agent = async (prompt, options) => {
    spawned.push({ prompt, options });
    return answer(options);
  };
  const parallel = thunks => Promise.all(thunks.map(thunk => thunk()));
  const phase = () => {};
  const log = message => notes.push(message);
  const made = new Function("args", "agent", "parallel", "phase", "log", "workflow", `return (async () => { ${body} })()`);
  const out = await made(args, agent, parallel, phase, log, workflow);
  return { out, spawned, notes };
}

const judgeAnswer = options => {
  if (options.label.startsWith("screen-presence ")) return { answers: [{ abstractionId: "class:LockerDoor", changesStateBeyondTheCall: true }] };
  if (options.label.includes("correctness-test-plan")) return { findings: [PRICING_ITEM], covered: [BOOKING_PATH] };
  return { findings: [] };
};

const labelsOf = spawned => spawned.map(spawnedAgent => spawnedAgent.options.label);

test("should spawn no screen agent when no code under review holds a check the screen gates", async () => {
  // given
  const args = { runFolder: RUN_FOLDER, prepared: preparedOf([TEST_PLAN_CODE_UNDER_REVIEW, TEST_METHOD_CODE_UNDER_REVIEW], { CP3: ["changesStateBeyondTheCall"] }) };

  // when
  const { spawned } = await run(JUDGE_BODY, args, judgeAnswer);

  // then
  assert.deepEqual(labelsOf(spawned).filter(label => label.startsWith("screen")), []);
  assert.equal(spawned.length, 2);
});

test("should judge a core operation with an output of its own beside the screen and never wait for a screen answer on it", async () => {
  // given
  const args = { runFolder: RUN_FOLDER, prepared: preparedOf([CORE_OPERATION_WITH_ITS_OWN_OUTPUT_CODE_UNDER_REVIEW], { D3: ["namesMechanism"] }) };

  // when
  const { spawned, notes } = await run(JUDGE_BODY, args, judgeAnswer);

  // then
  assert.deepEqual(labelsOf(spawned).filter(label => label.startsWith("screen")), []);
  assert.equal(spawned.length, 1);
  assert.ok(notes.includes("1 judge call(s) hold no check the screen gates, so they start beside the screen"));
});

test("should judge the code under review of the prepare return in the run folder when the call names only the run folder", async () => {
  // given
  const args = { runFolder: RUN_FOLDER };
  const prepareReturnInTheRunFolder = { [`${RUN_FOLDER}/prepare-return.workflow.js`]: preparedOf([TEST_PLAN_CODE_UNDER_REVIEW, TEST_METHOD_CODE_UNDER_REVIEW]) };

  // when
  const { spawned } = await run(JUDGE_BODY, args, judgeAnswer, prepareReturnInTheRunFolder);

  // then
  assert.equal(spawned.length, 2);
});

test("should run no judge and say why when the call names only a run folder that holds no prepare return", async () => {
  // given
  const args = { runFolder: RUN_FOLDER };

  // when
  const { out, spawned, notes } = await run(JUDGE_BODY, args, judgeAnswer);

  // then
  assert.equal(spawned.length, 0);
  assert.match(out.stopped, /prepare-return\.workflow\.js could not be loaded/);
  assert.match(out.stopped, /run the prepare command again/);
  assert.match(out.stopped, /call it at the top level/);
});

test("should still screen the abstractions when a code under review holds a gated check", async () => {
  // given
  const args = { runFolder: RUN_FOLDER, prepared: preparedOf([TEST_PLAN_CODE_UNDER_REVIEW, GATED_PREVENTION_CODE_UNDER_REVIEW], { CP3: ["changesStateBeyondTheCall"] }) };

  // when
  const { spawned } = await run(JUDGE_BODY, args, judgeAnswer);

  // then
  assert.deepEqual(labelsOf(spawned).filter(label => label.startsWith("screen")), ["screen-presence B1"]);
  const preventionMessage = spawned.find(spawnedAgent => spawnedAgent.options.label.startsWith("judge correctness-prevention")).prompt;
  assert.match(preventionMessage, /changesStateBeyondTheCall true/);
  assert.doesNotMatch(preventionMessage, /declaresBehavior|keepsStateAcrossCalls|encodesStateAsPrimitive|returnsFailureValue/);
});

test("should run the test plan judge at medium effort and the test method judge at low effort", async () => {
  // given
  const args = { runFolder: RUN_FOLDER, prepared: preparedOf([TEST_PLAN_CODE_UNDER_REVIEW, TEST_METHOD_CODE_UNDER_REVIEW]) };

  // when
  const { spawned } = await run(JUDGE_BODY, args, judgeAnswer);

  // then
  const optionsByType = new Map(spawned.map(spawnedAgent => [spawnedAgent.options.agentType, spawnedAgent.options]));
  assert.deepEqual(optionsByType.get("laminar:review-judge-correctness-test-plan").effort, "medium");
  assert.deepEqual(optionsByType.get("laminar:review-judge-correctness-test-plan").model, "sonnet");
  assert.deepEqual(optionsByType.get("laminar:review-judge-correctness-simplicity-test-method").effort, "low");
  assert.deepEqual(optionsByType.get("laminar:review-judge-correctness-simplicity-test-method").model, "sonnet");
});

test("should move the test plan judge with every other judge when the effort names the judge role", async () => {
  // given
  const args = { runFolder: RUN_FOLDER, prepared: preparedOf([TEST_PLAN_CODE_UNDER_REVIEW, TEST_METHOD_CODE_UNDER_REVIEW]), effort: { judge: "high" } };

  // when
  const { spawned } = await run(JUDGE_BODY, args, judgeAnswer);

  // then
  assert.deepEqual(spawned.map(spawnedAgent => spawnedAgent.options.effort), ["high", "high"]);
});

test("should return the covered paths of the test plan stamped with its call beside the findings", async () => {
  // given
  const args = { runFolder: RUN_FOLDER, prepared: preparedOf([TEST_PLAN_CODE_UNDER_REVIEW, TEST_METHOD_CODE_UNDER_REVIEW]) };

  // when
  const { out } = await run(JUDGE_BODY, args, judgeAnswer);

  // then
  assert.deepEqual(out.findings, [{ ...PRICING_ITEM, codeUnderReviewId: "U12" }]);
  assert.deepEqual(out.covered, [{ ...BOOKING_PATH, codeUnderReviewId: "U12" }]);
  assert.equal(out.counts.judgeCalls, 2);
});

test("should ask the test plan judge for its 4 checks and its covered paths in the output schema", async () => {
  // given
  const args = { runFolder: RUN_FOLDER, prepared: preparedOf([TEST_PLAN_CODE_UNDER_REVIEW]) };

  // when
  const { spawned } = await run(JUDGE_BODY, args, judgeAnswer);

  // then
  const { prompt, options } = spawned[0];
  assert.equal(prompt, `${RUN_FOLDER}/code-under-review/U12-judge-correctness-test-plan.md\nChecks to answer: CD4 Integration Test Needed, CD5 Unit Test Needed, CD6 Unit Test to Remove, CD7 Partial Path Test`);
  assert.deepEqual(options.schema.required, ["findings", "covered"]);
  assert.deepEqual(options.schema.properties.findings.items.properties.check.enum, ["CD4", "CD5", "CD6", "CD7"]);
  assert.ok(options.schema.properties.findings.items.required.includes("abstractionPlace"));
});

test("should report no covered path and every check as failed when the test plan judge returns nothing usable", async () => {
  // given
  const args = { runFolder: RUN_FOLDER, prepared: preparedOf([TEST_PLAN_CODE_UNDER_REVIEW]) };

  // when
  const { out } = await run(JUDGE_BODY, args, () => ({}));

  // then
  assert.deepEqual(out.covered, []);
  assert.deepEqual(out.notRun.map(notRunCheck => notRunCheck.check), ["CD4", "CD5", "CD6", "CD7"]);
});

test("should let a variable finding carry the places that show the repository convention", async () => {
  // given
  const variableCodeUnderReview = ["U2", "variable:ShipmentPricingCalculator#priceOf#surcharge", "judge-simplicity-variable", ["S3"]];
  const args = { runFolder: RUN_FOLDER, prepared: preparedOf([variableCodeUnderReview]) };

  // when
  const { spawned } = await run(JUDGE_BODY, args, judgeAnswer);

  // then
  assert.deepEqual(spawned[0].options.schema.properties.findings.items.properties.established, { type: "string" });
});

test("should offer the question to the author only to the judges whose body asks for one", async () => {
  // given
  const everyCodeUnderReview = [
    ["U20", "method:ShipmentBookingController#book", "judge-simplicity-method", ["S2"]],
    ["U21", "method:LockerAssignment#assign", "judge-simplicity-decision", ["S1"]],
    ["U22", "class:ShipmentBookingController", "judge-design-entry-boundary", ["S1"]],
    ["U23", "class:LockerDoor", "judge-correctness-prevention", ["CP1"]],
    ["U24", "method:LockerAssignment#assign", "judge-performance-abstraction", ["P2"]],
    ["U25", "core:parcel-locker/src/main/java/com/example/lockerpost/shipment/domain/LockerAssignment.java:18", "judge-design-leaked-details", ["D3"]],
  ];
  const args = { runFolder: RUN_FOLDER, prepared: preparedOf(everyCodeUnderReview) };

  // when
  const { spawned } = await run(JUDGE_BODY, args, judgeAnswer);

  // then
  const judgesOfferedAQuestion = spawned
    .filter(spawnedAgent => spawnedAgent.options.schema.properties.findings.items.properties.consider)
    .map(spawnedAgent => spawnedAgent.prompt.match(/U\d+-(judge-[a-z-]+)\.md/)[1])
    .sort();
  assert.equal(spawned.length, 6);
  assert.deepEqual(judgesOfferedAQuestion, ["judge-correctness-prevention", "judge-design-entry-boundary", "judge-simplicity-decision", "judge-simplicity-method"]);
});
