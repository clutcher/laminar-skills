import test from "node:test";
import assert from "node:assert/strict";
import { FixtureRepository } from "./support/FixtureRepository.mjs";
import { ABSTRACTION_ENTRY, ABSTRACTION_LEVEL_ENTRY, PART_ENTRY, SIX_FAILURES_ENTRY, SLICE_PATH, SUBSTITUTE_ENTRY, writeVocabularyFixture } from "./support/VocabularyFixture.mjs";

const JUDGE_BODY_PATH = "plugins/laminar/agents/review/simplicity/judge-method.md";
const JUDGE_BODY = "## Method rules\n\n- Unnamed Part Failure: a method that names 1 part and runs a detail of another part.\n";

test("should report nothing when every slice entry equals its glossary entry", (context) => {
  // given
  const repository = writeVocabularyFixture(new FixtureRepository()).writeFile(JUDGE_BODY_PATH, JUDGE_BODY);
  context.after(() => repository.remove());

  // when
  const result = repository.check("book-slice");

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should report a defect when the book changed the definition of a slice entry", (context) => {
  // given
  const changedPartEntry = PART_ENTRY.replace("is a part of the whole", "is a piece of the whole");
  const repository = writeVocabularyFixture(new FixtureRepository(), { sliceEntries: [ABSTRACTION_ENTRY, ABSTRACTION_LEVEL_ENTRY, changedPartEntry, SUBSTITUTE_ENTRY, SIX_FAILURES_ENTRY] });
  context.after(() => repository.remove());

  // when
  const result = repository.check("book-slice");

  // then
  assert.deepEqual(result.places, [`${SLICE_PATH}:12 slice-entry-changed`]);
  assert.equal(result.exitCode, 1);
});

test("should report a defect when the book no longer holds a slice entry", (context) => {
  // given
  const goneEntry = "### guard rail -- Ch7 S7.2 (definition sentence)\n**Canonical definition:** A guard rail stops a caller before the main steps.";
  const repository = writeVocabularyFixture(new FixtureRepository(), { sliceEntries: [ABSTRACTION_ENTRY, goneEntry] });
  context.after(() => repository.remove());

  // when
  const result = repository.check("book-slice");

  // then
  assert.deepEqual(result.places, [`${SLICE_PATH}:9 slice-entry-gone`]);
  assert.equal(result.exitCode, 1);
});

test("should report an advisory when a glossary word outside the slice stands in a shipped file", (context) => {
  // given
  const repository = writeVocabularyFixture(new FixtureRepository())
    .writeFile(JUDGE_BODY_PATH, `${JUDGE_BODY}- Feature Envy: a method that reads the fields of another class.\n`);
  context.after(() => repository.remove());

  // when
  const result = repository.check("book-slice");

  // then
  assert.deepEqual(result.items.map((item) => `${item.key} ${item.className} ${item.category}`), [`${JUDGE_BODY_PATH}:4 glossary-word-outside-the-slice ADVISORY`]);
  assert.equal(result.exitCode, 0);
});

test("should read a glossary word in the name of a review script", (context) => {
  // given
  const repository = writeVocabularyFixture(new FixtureRepository())
    .writeFile("plugins/laminar/skills/review/scripts/review/prepare/FeatureEnvyWalk.mjs", "export const walk = 1;\n");
  context.after(() => repository.remove());

  // when
  const result = repository.check("book-slice");

  // then
  assert.deepEqual(result.places, ["plugins/laminar/skills/review/scripts/review/prepare/FeatureEnvyWalk.mjs:8 glossary-word-outside-the-slice"]);
});

test("should skip the check when the book is not found", (context) => {
  // given
  const repository = new FixtureRepository().writeFile(JUDGE_BODY_PATH, JUDGE_BODY);
  context.after(() => repository.remove());

  // when
  const result = repository.check("book-slice");

  // then
  assert.deepEqual(result.skipped.map((skip) => skip.check), ["book-slice"]);
  assert.equal(result.exitCode, 0);
});

test("should skip the comparison with the glossary when no book root is set", (context) => {
  // given
  const repository = writeVocabularyFixture(new FixtureRepository()).writeLocalSettings((localSettings) => ({ ...localSettings, book: undefined }));
  context.after(() => repository.remove());

  // when
  const result = repository.check("book-slice");

  // then
  assert.deepEqual(result.places, []);
  assert.deepEqual(result.skipped.map((skip) => skip.check), ["book-slice"]);
});
