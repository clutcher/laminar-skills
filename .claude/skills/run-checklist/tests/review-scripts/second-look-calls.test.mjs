import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { scripts } from "./judged-code-fixture.mjs";

const { splitIntoVerifyWaves, MAX_REFUTER_CALLS_PER_WAVE } = await import(path.join(scripts, "review/findings/second-look/VerifyWaves.mjs"));
const { splitQuestionsOfAWave } = await import(path.join(scripts, "review/findings/second-look/QuestionFiles.mjs"));

const ORDERS = "orders/Order.java";
const CARTS = "carts/Cart.java";

const createLists = (count, size) => Array.from({ length: count }, (_, order) => ({ id: order + 1, size }));

const countRefuterCalls = ({ size }) => size;

const listIdsByWave = waves => waves.map(wave => wave.map(({ id }) => id));

test("should keep every list in 1 wave when the refuter calls stay within the cap", () => {
  // when
  const waves = splitIntoVerifyWaves(createLists(150, 1), countRefuterCalls);

  // then
  assert.equal(waves.length, 1);
});

test("should split the lists into waves of at most the cap of refuter calls when the run holds more", () => {
  // when
  const waves = splitIntoVerifyWaves(createLists(1000, 1), countRefuterCalls);

  // then
  assert.equal(MAX_REFUTER_CALLS_PER_WAVE, 450);
  assert.deepEqual(waves.map(wave => wave.length), [450, 450, 100]);
});

test("should never split 1 list across 2 waves when it does not fit", () => {
  // when
  const waves = splitIntoVerifyWaves(createLists(3, 200), countRefuterCalls);

  // then
  assert.deepEqual(listIdsByWave(waves), [[1, 2], [3]]);
});

test("should split the questions on 1 file of code after 8 and start a call of its own for another file", () => {
  // given
  const questions = [...Array.from({ length: 9 }, (_, order) => ({ number: order + 1, file: ORDERS })), { number: 10, file: CARTS }];

  // when
  const calls = splitQuestionsOfAWave(questions, { documents: [] });

  // then
  assert.deepEqual(calls.map(call => call.map(({ number }) => number)), [[1, 2, 3, 4, 5, 6, 7, 8], [9], [10]]);
});

test("should keep every question on 1 document in 1 call when the run reads documents", () => {
  // given
  const questions = Array.from({ length: 9 }, (_, order) => ({ number: order + 1, file: "docs/orders.md" }));

  // when
  const calls = splitQuestionsOfAWave(questions, { documents: ["docs/orders.md"] });

  // then
  assert.equal(calls.length, 1);
});
