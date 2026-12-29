import test from "node:test";
import assert from "node:assert/strict";
import { FixtureRepository } from "./support/FixtureRepository.mjs";
import fs from "node:fs";
import path from "node:path";
import { PAIR_ROWS, SLICE_PATH, VOCABULARY_PATH, VOCABULARY_ROWS, writeVocabularyFixture } from "./support/VocabularyFixture.mjs";

const FIRST_ROW_LINE = 7;

test("should report nothing when every row is well formed and no own row takes a glossary headword", (context) => {
  // given
  const repository = writeVocabularyFixture(new FixtureRepository());
  context.after(() => repository.remove());

  // when
  const result = repository.check("vocabulary-consistency");

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should report a defect when a row has an unknown status, a missing cell or a book row with no meaning", (context) => {
  // given
  const rows = [
    ...VOCABULARY_ROWS,
    "| wave | `wave` | The judge calls that 1 call of the judge workflow runs. | the review's own | — | — | decided |",
    "| batch | `batch` | The abstractions 1 judge call gets. | the review's own | — | in force |",
    "| part of the whole | — | — | book: part | — | — | in force |",
  ];
  const repository = writeVocabularyFixture(new FixtureRepository(), { rows });
  context.after(() => repository.remove());

  // when
  const result = repository.check("vocabulary-consistency");

  // then
  const rowLines = [0, 1, 2].map((offset) => FIRST_ROW_LINE + VOCABULARY_ROWS.length + offset);
  assert.deepEqual(result.places, rowLines.map((line) => `${VOCABULARY_PATH}:${line} malformed-vocabulary-row`));
  assert.equal(result.exitCode, 1);
});

test("should accept a retired item with the tag of a whole compound and the tag of the whole scopes", (context) => {
  // given
  const rows = [...VOCABULARY_ROWS, "| inner abstraction | — | An abstraction directly inside another. | the review's own | inner [prose, whole inner abstraction]; child [in whole scopes] | inner class | in force |"];
  const repository = writeVocabularyFixture(new FixtureRepository(), { rows });
  context.after(() => repository.remove());

  // when
  const result = repository.check("vocabulary-consistency");

  // then
  assert.deepEqual(result.places, []);
});

test("should report a defect when a row of the words stands in the table of the pairs", (context) => {
  // given
  const misplacedWordRow = "| ferry slot | `ferrySlot` | The window in which 1 ferry may berth. | the review's own | — | — | in force |";
  const repository = writeVocabularyFixture(new FixtureRepository(), { pairRows: [...PAIR_ROWS, misplacedWordRow] });
  context.after(() => repository.remove());

  // when
  const result = repository.check("vocabulary-consistency");

  // then
  const misplacedRowLine = FIRST_ROW_LINE + VOCABULARY_ROWS.length + 5 + PAIR_ROWS.length;
  assert.deepEqual(result.places, [`${VOCABULARY_PATH}:${misplacedRowLine} malformed-vocabulary-row`]);
  assert.equal(result.exitCode, 1);
});

test("should report a defect when a book row names an entry that the slice does not hold", (context) => {
  // given
  const rows = [...VOCABULARY_ROWS, "| feature envy | — | See the slice entry. | book: Feature Envy | — | — | in force |"];
  const repository = writeVocabularyFixture(new FixtureRepository(), { rows });
  context.after(() => repository.remove());

  // when
  const result = repository.check("vocabulary-consistency");

  // then
  assert.deepEqual(result.places, [`${VOCABULARY_PATH}:${FIRST_ROW_LINE + VOCABULARY_ROWS.length} book-row-outside-the-slice`]);
});

test("should report a defect when a row of the review's own takes a headword of the glossary", (context) => {
  // given
  const rows = [...VOCABULARY_ROWS, "| depth of detail, abstraction level | — | How much detail a name shows. | the review's own | — | — | in force |", "| Feature Envy | — | A method that reads another class. | the review's own | — | — | in force |"];
  const repository = writeVocabularyFixture(new FixtureRepository(), { rows });
  context.after(() => repository.remove());

  // when
  const result = repository.check("vocabulary-consistency");

  // then
  assert.deepEqual(result.items.map((item) => `${item.key} ${item.className}`), [
    `${VOCABULARY_PATH}:${FIRST_ROW_LINE + VOCABULARY_ROWS.length} own-row-takes-a-glossary-headword`,
    `${VOCABULARY_PATH}:${FIRST_ROW_LINE + VOCABULARY_ROWS.length + 1} own-row-takes-a-glossary-headword`,
  ]);
});

test("should skip the comparison of the book rows with the slice, and report no defect, when the clone has no slice", (context) => {
  // given
  const repository = writeVocabularyFixture(new FixtureRepository());
  context.after(() => repository.remove());
  fs.rmSync(path.join(repository.repositoryRoot, SLICE_PATH));

  // when
  const result = repository.check("vocabulary-consistency");

  // then
  assert.deepEqual(result.places, []);
  assert.deepEqual(result.skipped.map((skip) => skip.check), ["vocabulary-consistency"]);
  assert.match(result.skipped[0].reason, /no book slice at/);
  assert.equal(result.exitCode, 0);
});

test("should compare the book rows with the tracked slice when no book root is set", (context) => {
  // given
  const rows = [...VOCABULARY_ROWS, "| feature envy | — | See the slice entry. | book: Feature Envy | — | — | in force |"];
  const repository = writeVocabularyFixture(new FixtureRepository(), { rows }).writeLocalSettings((localSettings) => ({ ...localSettings, book: undefined }));
  context.after(() => repository.remove());

  // when
  const result = repository.check("vocabulary-consistency");

  // then
  assert.deepEqual(result.places, [`${VOCABULARY_PATH}:${FIRST_ROW_LINE + VOCABULARY_ROWS.length} book-row-outside-the-slice`]);
  assert.deepEqual(result.skipped, []);
});
