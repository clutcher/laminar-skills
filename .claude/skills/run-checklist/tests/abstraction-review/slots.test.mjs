import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createChecksThatAskTheWriter, createRunFolder, createCheckoutFolder, createAnswerOfTheCheckout, answerTheStages, CHECKS_OF_THE_COGNITIVE_FAILURES, CHECKOUT_FOLDER_ID, findResult, readFindingsFile, readReport, RESULTS_FOLDER, STAGE_COSTS } from "./resultsFixture.mjs";
import { ASK_SCRIPTS_FOLDER } from "./planFixture.mjs";
import { REVIEW_DOCUMENT_SCRIPTS_FOLDER } from "./abstractionsFixture.mjs";

const { findAnswer, saveAnswers } = await import(path.join(ASK_SCRIPTS_FOLDER, "AnswerFolder.mjs"));
const { GivenFiles } = await import(path.join(ASK_SCRIPTS_FOLDER, "GivenFiles.mjs"));
const { readAbstractionsFile } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "../enrichments/file/AbstractionsFileReading.mjs"));
const { PlannedRun } = await import(path.join(ASK_SCRIPTS_FOLDER, "../cli/PlannedRun.mjs"));
const { ResultsStop } = await import(path.join(RESULTS_FOLDER, "ResultsStop.mjs"));
const { EMPTY_SLOTS_OF_THE_RUN } = await import(path.join(ASK_SCRIPTS_FOLDER, "../checks/Slots.mjs"));
const { DeclarationKey } = await import(path.join(ASK_SCRIPTS_FOLDER, "../checks/DeclarationKey.mjs"));
const { writeResultsOfTheRun } = await import(path.join(RESULTS_FOLDER, "../cli/ResultsWriting.mjs"));

const EVERY_CHECK = undefined;

const DETAILS_AMONG_PARTS_ID = "UP/detailsAmongParts";

const MISLEADING_NAME_ID = "PF/misleadingName";

const STORAGE_SENTENCE = "storage has no name here. Its details: CartRepository, VoucherRepository.";

const ANSWER_OF_THE_SLOT = Object.freeze({ words: "a word of the model" });

function createFakeSlot(slotName, takeAnswer) {
  const inputs = [];
  const slot = {
    ask: `${slotName}-fake`,
    agentType: `fake-${slotName}`,
    agentText: `the agent of ${slotName}`,
    model: "haiku",
    effort: "low",
    answer: { words: { type: "text", words: 8 } },
    writeMessage: input => {
      inputs.push(input);
      return `Slot: ${slotName}\nInput: ${describeTheInput(input)}\n`;
    },
    takeAnswer,
  };
  return { slot, inputs };
}

const describeTheInput = ({ checkId, fields, abstractionId, finding }) => [checkId, fields?.abstractionId, abstractionId, finding?.checkId, finding?.reportedAt.recordId].filter(part => part !== undefined).join(" ") || "the run";

const createFakePreparation = () => ({
  id: "prepare",
  steps: {
    list: { ask: "PF9-prepare-fake", agentType: "fake-prepare", agentText: "the agent of prepare", model: "haiku", effort: "low", answer: { words: { type: "text", words: 8 } }, writeMessage: () => "Prepare the run\n" },
  },
  enrichmentNames: ["outsideDeclaration"],
  createEnrichments: () => [],
  declarationKey: new DeclarationKey("Run.mjs", "prepare"),
});

const fillTheSlotOfTheChecks = (slotName, slot) => CHECKS_OF_THE_COGNITIVE_FAILURES.map(check => ({ ...check, [slotName]: slot }));

function createRunWithSlots({ checks = CHECKS_OF_THE_COGNITIVE_FAILURES, runSlots = {} }) {
  const run = createRunFolder(createCheckoutFolder(), checks);
  const abstractionsFile = readAbstractionsFile(path.join(run.runFolder, "abstractions.json"));
  return { ...run, abstractionsFile, runSlots: { ...EMPTY_SLOTS_OF_THE_RUN, ...runSlots }, givenFiles: new GivenFiles(run.runFolder), sourceRootFolder: path.resolve(run.runFolder, abstractionsFile.sourceRoot) };
}

const createPlannedRun = run => new PlannedRun(run.runFolder, EVERY_CHECK, run);

function answerTheSlotStage(run, slotName) {
  const calls = createPlannedRun(run).createCalls(slotName);
  saveAnswers(run.runFolder, calls, { answers: calls.map(({ callHash }) => ({ callHash, answer: ANSWER_OF_THE_SLOT })) });
  return calls;
}

const writeResultsWithSlots = ({ runFolder, checks, pairs, unsent, runSlots }) => writeResultsOfTheRun(runFolder, { checks, pairs, unsent, runSlots, stageCosts: STAGE_COSTS });

function runWithTheFakeSlot(slotName, takeAnswer, fillTheSlot) {
  const { slot, inputs } = createFakeSlot(slotName, takeAnswer);
  const run = createRunWithSlots(fillTheSlot(slot));
  answerTheStages(run, createAnswerOfTheCheckout);
  const calls = answerTheSlotStage(run, slotName);
  return { run, calls, inputs, content: writeResultsWithSlots(run) };
}

test("should ask no slot and write nothing of a slot when every slot is empty", () => {
  // given
  const run = createRunWithSlots({});
  answerTheStages(run, createAnswerOfTheCheckout);

  // when
  const stages = createPlannedRun(run).listStages();
  const content = writeResultsWithSlots(run);

  // then
  assert.deepEqual(stages, [1, 2, 3]);
  assert.equal("slotCalls" in content || "ownSection" in content, false);
});

test("should ask each filled slot at its place around the questions when all 7 are filled", () => {
  // given
  const createSlot = slotName => createFakeSlot(slotName, () => undefined).slot;
  const checks = fillTheSlotOfTheChecks("search", createSlot("search")).map(check => ({ ...check, decideByModel: createSlot("decideByModel") }));
  const runSlots = { ...Object.fromEntries(["answerQuestions", "refute", "verify", "ownSection"].map(slotName => [slotName, createSlot(slotName)])), prepare: createFakePreparation() };

  // when
  const plannedRun = createPlannedRun(createRunWithSlots({ checks, runSlots }));

  // then
  assert.deepEqual(plannedRun.listStages(), ["prepare", 1, 2, 3, "search", "decideByModel", "answerQuestions", "refute", "verify", "answerQuestions-2", "ownSection"]);
  assert.deepEqual(plannedRun.countTheMostCallsByStage().filter(({ stage }) => ["prepare", "ownSection"].includes(stage)).map(({ callCountByModelMap }) => callCountByModelMap), [{ haiku: 1 }, { haiku: 1 }]);
});

test("should write the call of the preparation and record it when prepare is filled", () => {
  // given
  const run = createRunWithSlots({ runSlots: { prepare: createFakePreparation() } });

  // when
  const calls = answerTheSlotStage(run, "prepare");
  answerTheStages(run, createAnswerOfTheCheckout);
  const content = writeResultsWithSlots(run);

  // then
  assert.deepEqual(calls.map(({ label, agentType }) => [label, agentType]), [["PF9 the run", "fake-prepare"]]);
  assert.deepEqual(content.slotCalls.map(({ slot, label }) => [slot, label]), [["prepare", "PF9 the run"]]);
});

for (const slotName of ["search", "decideByModel"]) {
  test(`should give decide the output of ${slotName} beside the answers when the script of a failure fills it`, () => {
    // given
    const decideFromTheSlot = answers => ({ why: `the model says: ${answers[slotName]}`, cites: { innerAbstractions: [1] } });
    const fillTheSlot = slot => ({ checks: fillTheSlotOfTheChecks(slotName, slot).map(check => (check.id === DETAILS_AMONG_PARTS_ID ? { ...check, decide: decideFromTheSlot } : check)) });

    // when
    const { calls, inputs, content } = runWithTheFakeSlot(slotName, (input, { words }) => words, fillTheSlot);

    // then
    assert.ok(calls.some(({ label }) => label === `${slotName} ${DETAILS_AMONG_PARTS_ID} ${CHECKOUT_FOLDER_ID}`));
    const input = inputs.find(({ checkId }) => checkId === DETAILS_AMONG_PARTS_ID);
    assert.equal(input.fields.abstractionId, CHECKOUT_FOLDER_ID);
    assert.equal(input.answers.innerAbstractionsWhichAreTogether.anyGroup, "some");
    assert.equal(findResult(content, DETAILS_AMONG_PARTS_ID, CHECKOUT_FOLDER_ID).findings[0].claim, `the model says: ${ANSWER_OF_THE_SLOT.words}`);
    assert.deepEqual([...new Set(content.slotCalls.map(({ slot }) => slot))], [slotName]);
  });
}

test("should not judge a pair with no finding when its slot has no answer", () => {
  // given
  const { slot } = createFakeSlot("search", (input, { words }) => words);
  const run = createRunWithSlots({ checks: fillTheSlotOfTheChecks("search", slot) });
  answerTheStages(run, createAnswerOfTheCheckout);

  // when
  const result = findResult(writeResultsWithSlots(run), MISLEADING_NAME_ID, CHECKOUT_FOLDER_ID);

  // then
  assert.equal(result.state, "not judged");
  assert.deepEqual(result.notCheckedReason.unansweredStepNames, ["search"]);
});

test("should keep the finding when refute has no answer", () => {
  // given
  const { slot } = createFakeSlot("refute", () => undefined);
  const run = createRunWithSlots({ runSlots: { refute: slot } });
  answerTheStages(run, createAnswerOfTheCheckout);

  // when
  writeResultsWithSlots(run);

  // then
  assert.deepEqual(readFindingsFile(run.runFolder).findings.map(({ why }) => why), [STORAGE_SENTENCE]);
});

test("should stop and name the slot and the former name when a filled slot reads the claim under it", () => {
  // when
  const write = () => runWithTheFakeSlot("refute", ({ finding }) => ({ reason: finding.why }), slot => ({ runSlots: { refute: slot } }));

  // then
  assert.throws(write, error => error instanceof ResultsStop && error.message.includes('the slot refute reads "why" of a finding, which holds it as "claim"'));
});

test("should give the second look no question to the writer when a question stands beside a failure", () => {
  // given
  const checks = createChecksThatAskTheWriter(CHECKS_OF_THE_COGNITIVE_FAILURES, MISLEADING_NAME_ID, "is it a shop?");

  // when
  const { inputs, content } = runWithTheFakeSlot("refute", () => undefined, slot => ({ checks, runSlots: { refute: slot } }));

  // then
  assert.ok(content.checkResults.some(({ findings }) => findings.some(({ state }) => state === "to consider")));
  assert.deepEqual([...new Set(inputs.map(({ finding }) => finding.state))], ["fail"]);
});

test("should print the own section before the closing line when ownSection is filled", () => {
  // when
  const { run, calls, inputs } = runWithTheFakeSlot("ownSection", (input, { words }) => ({ title: "What the model adds", lines: [words] }), slot => ({ runSlots: { ownSection: slot } }));

  // then
  assert.equal(calls.length, 1);
  assert.deepEqual([inputs[0].findings.length, inputs[0].considerations.length], [1, 0]);
  const report = readReport(run.runFolder);
  assert.ok(report.indexOf("## What the model adds") > report.indexOf("## Findings"));
  assert.ok(report.indexOf(ANSWER_OF_THE_SLOT.words) < report.indexOf("checks ran:"));
});
