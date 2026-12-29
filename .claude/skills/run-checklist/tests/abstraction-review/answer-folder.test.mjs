import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { ASK_SCRIPTS_FOLDER } from "./askFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";

const { findAnswer, holdsAnswersOfAModel, listPendingCalls, saveAnswers, writeFrozenAnswer } = await import(path.join(ASK_SCRIPTS_FOLDER, "AnswerFolder.mjs"));
const { AskStop } = await import(path.join(ASK_SCRIPTS_FOLDER, "AskStop.mjs"));

const CONCRETE_CALL = { callHash: "a1", answerForm: { concrete: { type: "yesOrNo" } }, shownFields: {} };

const createReturn = (...answers) => ({ answers });

test("should save an answer under its call hash when the answer has the form of its call", () => {
  // given
  const runFolder = createTemporaryFolder("answers-run-");

  // when
  const saved = saveAnswers(runFolder, [CONCRETE_CALL], createReturn({ callHash: "a1", answer: { concrete: true } }), "first ask");

  // then
  assert.deepEqual(saved, { savedCallHashes: ["a1"], refusedCallHashes: [] });
  assert.deepEqual(findAnswer(runFolder, "a1"), { concrete: true });
  assert.deepEqual(listPendingCalls(runFolder, [CONCRETE_CALL]), []);
});

test("should ask a call again when its answer has a wrong form", () => {
  // given
  const runFolder = createTemporaryFolder("answers-run-");

  // when
  const saved = saveAnswers(runFolder, [CONCRETE_CALL], createReturn({ callHash: "a1", answer: { concrete: "maybe" } }), "first ask");

  // then
  assert.deepEqual(saved.refusedCallHashes, ["a1"]);
  assert.equal(findAnswer(runFolder, "a1"), undefined);
  assert.deepEqual(listPendingCalls(runFolder, [CONCRETE_CALL]), [CONCRETE_CALL]);
});

test("should not ask a call a third time when it has no answer after 2 asks", () => {
  // given
  const runFolder = createTemporaryFolder("answers-run-");
  saveAnswers(runFolder, [CONCRETE_CALL], createReturn(), "first ask");

  // when
  saveAnswers(runFolder, [CONCRETE_CALL], createReturn(), "second ask");

  // then
  assert.deepEqual(listPendingCalls(runFolder, [CONCRETE_CALL]), []);
});

test("should stop when the return holds an answer of no call", () => {
  // given
  const runFolder = createTemporaryFolder("answers-run-");

  // when
  const save = () => saveAnswers(runFolder, [CONCRETE_CALL], createReturn({ callHash: "b2", answer: {} }), "first ask");

  // then
  assert.throws(save, AskStop);
});

test("should count 1 failed ask when the same ask is saved twice", () => {
  // given
  const runFolder = createTemporaryFolder("answers-run-");
  saveAnswers(runFolder, [CONCRETE_CALL], createReturn(), "first ask");

  // when
  saveAnswers(runFolder, [CONCRETE_CALL], createReturn(), "first ask");

  // then
  assert.deepEqual(listPendingCalls(runFolder, [CONCRETE_CALL]), [CONCRETE_CALL]);
});

test("should tell a frozen answer apart from an answer of a model", () => {
  // given
  const runFolder = createTemporaryFolder("answers-run-");
  writeFrozenAnswer(runFolder, CONCRETE_CALL, { concrete: true });
  const holdsBeforeTheAsk = holdsAnswersOfAModel(runFolder);

  // when
  saveAnswers(runFolder, [CONCRETE_CALL], createReturn({ callHash: "a1", answer: { concrete: true } }), "first ask");

  // then
  assert.deepEqual([holdsBeforeTheAsk, holdsAnswersOfAModel(runFolder)], [false, true]);
});
