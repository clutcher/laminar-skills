import test from "node:test";
import assert from "node:assert/strict";
import { FixtureRepository } from "./support/FixtureRepository.mjs";
import { BOOK_QUOTE, CLASS_JUDGE_PATH, JUDGE_SECTIONS, METHOD_JUDGE_PATH, judgeBodyOf } from "./support/JudgeBodyFixture.mjs";
import { SLICE_PATH, VOCABULARY_PATH, sliceTextOf, vocabularyTextOf, writeVocabularyFixture } from "./support/VocabularyFixture.mjs";

const WORDS_ENTRY_LINE = 22;
const POSSIBLE_FINDING_MEANING = "1 check on 1 abstraction with its places, as a judge returned it.";
const SENTENCE_NOT_IN_THE_BOOK = "A boundary that hides its state lets every caller change it at will.";

function wordsSectionWith(entryLine) {
  return ["### Words", "", "Where a rule uses 1 of these words, read it only in this sense.", "", entryLine, ""];
}

test("should report nothing when a Words entry of a book word quotes a sentence of the book and reads the same in every body", (context) => {
  // given
  const repository = writeVocabularyFixture(new FixtureRepository())
    .writeFile(METHOD_JUDGE_PATH, judgeBodyOf())
    .writeFile(CLASS_JUDGE_PATH, judgeBodyOf());
  context.after(() => repository.remove());

  // when
  const result = repository.check("words-entries");

  // then
  assert.deepEqual(result.items, []);
  assert.equal(result.exitCode, 0);
});

test("should report a defect when a Words entry of a book word quotes a sentence the book does not hold", (context) => {
  // given
  const repository = writeVocabularyFixture(new FixtureRepository())
    .writeFile(METHOD_JUDGE_PATH, judgeBodyOf({ ...JUDGE_SECTIONS, words: wordsSectionWith(`- Part: "${SENTENCE_NOT_IN_THE_BOOK}"`) }));
  context.after(() => repository.remove());

  // when
  const result = repository.check("words-entries");

  // then
  assert.deepEqual(result.places, [`${METHOD_JUDGE_PATH}:${WORDS_ENTRY_LINE} words-entry-not-in-the-book`]);
  assert.equal(result.exitCode, 1);
});

test("should report a defect when a Words entry of a book word adds words of its own beside its quote of the book", (context) => {
  // given
  const repository = writeVocabularyFixture(new FixtureRepository())
    .writeFile(METHOD_JUDGE_PATH, judgeBodyOf({ ...JUDGE_SECTIONS, words: wordsSectionWith(`- Part: a step of the whole, "${BOOK_QUOTE}"`) }));
  context.after(() => repository.remove());

  // when
  const result = repository.check("words-entries");

  // then
  assert.deepEqual(result.places, [`${METHOD_JUDGE_PATH}:${WORDS_ENTRY_LINE} words-entry-not-in-the-book`]);
  assert.equal(result.exitCode, 1);
});

test("should report nothing when a Words entry of a word with a row of the review's own equals the text of that row", (context) => {
  // given
  const repository = writeVocabularyFixture(new FixtureRepository())
    .writeFile(METHOD_JUDGE_PATH, judgeBodyOf({ ...JUDGE_SECTIONS, words: wordsSectionWith(`- Possible finding: ${POSSIBLE_FINDING_MEANING}`) }));
  context.after(() => repository.remove());

  // when
  const result = repository.check("words-entries");

  // then
  assert.deepEqual(result.items, []);
  assert.equal(result.exitCode, 0);
});

test("should report a defect when a Words entry of a word with a row of the review's own differs from the text of that row", (context) => {
  // given
  const repository = writeVocabularyFixture(new FixtureRepository())
    .writeFile(METHOD_JUDGE_PATH, judgeBodyOf({ ...JUDGE_SECTIONS, words: wordsSectionWith("- Possible finding: 1 check that a judge returned on 1 abstraction.") }));
  context.after(() => repository.remove());

  // when
  const result = repository.check("words-entries");

  // then
  assert.deepEqual(result.places, [`${METHOD_JUDGE_PATH}:${WORDS_ENTRY_LINE} words-entry-not-its-vocabulary-row`]);
  assert.equal(result.exitCode, 1);
});

test("should report a defect when a Words entry names a word that neither the vocabulary nor the slice holds", (context) => {
  // given
  const repository = writeVocabularyFixture(new FixtureRepository())
    .writeFile(METHOD_JUDGE_PATH, judgeBodyOf({ ...JUDGE_SECTIONS, words: wordsSectionWith(`- Gizmo: "${BOOK_QUOTE}"`) }));
  context.after(() => repository.remove());

  // when
  const result = repository.check("words-entries");

  // then
  assert.deepEqual(result.places, [`${METHOD_JUDGE_PATH}:${WORDS_ENTRY_LINE} words-entry-unknown-word`]);
  assert.equal(result.exitCode, 1);
});

test("should report nothing when a Words entry names a compound that starts with a headword of the book slice", (context) => {
  // given
  const repository = writeVocabularyFixture(new FixtureRepository())
    .writeFile(METHOD_JUDGE_PATH, judgeBodyOf({ ...JUDGE_SECTIONS, words: wordsSectionWith(`- Part of a method: "${BOOK_QUOTE}"`) }));
  context.after(() => repository.remove());

  // when
  const result = repository.check("words-entries");

  // then
  assert.deepEqual(result.items, []);
  assert.equal(result.exitCode, 0);
});

test("should report a defect when the same word reads differently in 2 bodies", (context) => {
  // given
  const repository = writeVocabularyFixture(new FixtureRepository())
    .writeFile(METHOD_JUDGE_PATH, judgeBodyOf())
    .writeFile(CLASS_JUDGE_PATH, judgeBodyOf({ ...JUDGE_SECTIONS, words: wordsSectionWith("- Part: \"An operation that belongs to what the boundary name describes is a part of the whole.\"") }));
  context.after(() => repository.remove());

  // when
  const result = repository.check("words-entries");

  // then
  assert.deepEqual(result.places.filter((place) => place.endsWith("read-differently")), [
    `${CLASS_JUDGE_PATH}:${WORDS_ENTRY_LINE} words-entry-read-differently`,
    `${METHOD_JUDGE_PATH}:${WORDS_ENTRY_LINE} words-entry-read-differently`,
  ]);
});

test("should skip the check when the book is not found", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile(VOCABULARY_PATH, vocabularyTextOf())
    .writeFile(SLICE_PATH, sliceTextOf())
    .writeFile(METHOD_JUDGE_PATH, judgeBodyOf({ ...JUDGE_SECTIONS, words: wordsSectionWith(`- Part: "${SENTENCE_NOT_IN_THE_BOOK}"`) }));
  context.after(() => repository.remove());

  // when
  const result = repository.check("words-entries");

  // then
  assert.deepEqual(result.skipped.map((skip) => skip.check), ["words-entries"]);
  assert.deepEqual(result.items, []);
  assert.equal(result.exitCode, 0);
});
