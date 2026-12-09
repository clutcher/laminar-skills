import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { findFirstDefinedAnswer, findFirstFoundAnswer } = await import(path.join(scripts, "code/extract/finders/StrategyAnswers.mjs"));

const warehouseReaders = [
  { name: "SpringReader", moduleOf: () => "" },
  { name: "GradleReader", moduleOf: () => "inventory" },
  { name: "MavenReader", moduleOf: () => "shipping" },
];

test("should take the first non-empty answer of the readers in their order when a found answer is asked for", () => {
  // given
  const readers = warehouseReaders;

  // when
  const answer = findFirstFoundAnswer(readers, reader => reader.moduleOf());

  // then
  assert.equal(answer, "inventory");
});

test("should answer null when no reader finds anything and a found answer is asked for", () => {
  // given
  const readers = [{ moduleOf: () => "" }, { moduleOf: () => undefined }];

  // when
  const answer = findFirstFoundAnswer(readers, reader => reader.moduleOf());

  // then
  assert.equal(answer, null);
});

test("should keep an empty answer of the first reader when a defined answer is asked for", () => {
  // given
  const readers = warehouseReaders;

  // when
  const answer = findFirstDefinedAnswer(readers, reader => reader.moduleOf());

  // then
  assert.equal(answer, "");
});

test("should answer undefined when every reader leaves the question open and a defined answer is asked for", () => {
  // given
  const readers = [{ moduleOf: () => undefined }, { moduleOf: () => undefined }];

  // when
  const answer = findFirstDefinedAnswer(readers, reader => reader.moduleOf());

  // then
  assert.equal(answer, undefined);
});
