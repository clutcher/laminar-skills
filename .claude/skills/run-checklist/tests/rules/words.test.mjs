import test from "node:test";
import assert from "node:assert/strict";
import { FixtureRepository } from "./support/FixtureRepository.mjs";
import fs from "node:fs";
import path from "node:path";
import { VOCABULARY_PATH, sliceTextOf, vocabularyTextOf, writeVocabularyFixture } from "./support/VocabularyFixture.mjs";

const SKILL_PATH = "plugins/laminar/skills/code-style/references/tests.md";

function checkWordsOn(context, lines) {
  const repository = writeVocabularyFixture(new FixtureRepository()).writeFile(SKILL_PATH, `${lines.join("\n")}\n`);
  context.after(() => repository.remove());

  return repository.check("words");
}

function placesAndCategoriesOf(result) {
  return result.items.map((item) => `${item.key} ${item.className} ${item.category}`);
}

test("should report nothing when the prose keeps every word in the sense of the vocabulary and the book", (context) => {
  // given
  const lines = [
    "# Tests",
    "",
    "Write 1 test per behavior, and replace a database with a substitute only past the entry boundary.",
    "Each design direction gives its reason, and the fixed direction of a finding names the abstraction level of the fix.",
  ];

  // when
  const result = checkWordsOn(context, lines);

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should report an advisory when the prose holds a retired word of a row in force, while the setting lowers the class", (context) => {
  // given
  const lines = ["# Tests", "", "Replace the database with a mock in a unit test."];

  // when
  const result = checkWordsOn(context, lines);

  // then
  assert.deepEqual(placesAndCategoriesOf(result), [`${SKILL_PATH}:3 retired-word ADVISORY`]);
  assert.equal(result.exitCode, 0);
});

test("should report a defect for a retired word when the setting keeps the class a defect", (context) => {
  // given
  const repository = writeVocabularyFixture(new FixtureRepository())
    .writeConfig((config) => ({ ...config, classes: { ...config.classes, "retired-word": "defect" } }))
    .writeFile(SKILL_PATH, "# Tests\n\nReplace the database with a mock in a unit test.\n");
  context.after(() => repository.remove());

  // when
  const result = repository.check("words");

  // then
  assert.deepEqual(placesAndCategoriesOf(result), [`${SKILL_PATH}:3 retired-word DEFECT`]);
  assert.equal(result.exitCode, 1);
});

test("should report a bare word with 2 compound senses where its first use in the file is bare", (context) => {
  // given
  const lines = ["# Tests", "", "Each direction gives its reason.", "Every design direction of this file holds for tests."];

  // when
  const result = checkWordsOn(context, lines);

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH}:3 bare-compound-word`]);
});

test("should allow a later bare use where the file holds exactly 1 of the compounds", (context) => {
  // given
  const lines = ["# Tests", "", "These are the design directions for tests.", "Each direction gives its reason, and a call in the wrong direction is no defect of this file."];

  // when
  const result = checkWordsOn(context, lines);

  // then
  assert.deepEqual(result.places, []);
});

test("should report every bare use in a file that holds both compounds", (context) => {
  // given
  const lines = ["# Tests", "", "A design direction shapes the test.", "The fixed direction of a finding names the move.", "Each direction gives its reason."];

  // when
  const result = checkWordsOn(context, lines);

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH}:5 bare-compound-word`]);
});

test("should not report a retired word inside a book quote, a code span, fenced code or the frontmatter", (context) => {
  // given
  const lines = [
    "---",
    "description: Replaces a mock in a test.",
    "---",
    "",
    "A boundary that hides its state \"controls every transition into it\", and the call `when(mock.read())` stays code.",
    "",
    "```java",
    "Order order = mock(Order.class);",
    "```",
  ];

  // when
  const result = checkWordsOn(context, lines);

  // then
  assert.deepEqual(result.places, []);
});

test("should report a retired word inside a quote that the book does not hold", (context) => {
  // given
  const lines = ["# Tests", "", "Write the label \"Replaced by a mock\" on such a test."];

  // when
  const result = checkWordsOn(context, lines);

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH}:3 retired-word`]);
});

test("should not report a retired word written as a name with a capital inside a sentence", (context) => {
  // given
  const lines = ["# Tests", "", "A stereotype marker such as Component may stay on a domain object.", "Component markers stay on the class."];

  // when
  const result = checkWordsOn(context, lines);

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH}:4 retired-word`]);
});

test("should not report a retired word of a row whose ruling is pending or of a sense no pattern can see", (context) => {
  // given
  const lines = ["# Tests", "", "Each technique of the book leaves a mark on the abstraction."];

  // when
  const result = checkWordsOn(context, lines);

  // then
  assert.deepEqual(result.places, []);
});

test("should report a defect when the prose holds a wording that the glossary retires", (context) => {
  // given
  const lines = ["# Tests", "", "The tests follow better abstraction levels than the code."];

  // when
  const result = checkWordsOn(context, lines);

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH}:3 glossary-retired-wording`]);
});

test("should report bare level, level of detail and a detail adjective, and allow the abstraction level and a declaration position", (context) => {
  // given
  const lines = [
    "# Tests",
    "",
    "A test reads at the same level as the code.",
    "Keep the level of detail low in a high-level test.",
    "A class-level field and the abstraction level of a name stay allowed.",
  ];

  // when
  const result = checkWordsOn(context, lines);

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH}:3 bare-level`, `${SKILL_PATH}:4 level-of-detail`, `${SKILL_PATH}:4 bare-level`, `${SKILL_PATH}:4 bare-level`]);
});

test("should allow a level whose word before it names a value in a code span of the file", (context) => {
  // given
  const lines = ["# Tests", "", "A test of `readStockLevel` checks that the stock level drops after an order."];

  // when
  const result = checkWordsOn(context, lines);

  // then
  assert.deepEqual(result.places, []);
});

test("should report a bare construct and allow an open construct", (context) => {
  // given
  const lines = ["# Tests", "", "Each construct of a test holds a slot.", "A test with 3 open constructs is hard to read."];

  // when
  const result = checkWordsOn(context, lines);

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH}:3 bare-construct`]);
});

test("should report a cognitive failure spelled with a hyphen or in the plural", (context) => {
  // given
  const lines = ["# Tests", "", "A long setup causes a working-memory overload.", "Nested checks cause open construct overloads."];

  // when
  const result = checkWordsOn(context, lines);

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH}:3 mechanism-spelling`, `${SKILL_PATH}:4 mechanism-spelling`]);
});

test("should not report a defect on the word that a prohibition names", (context) => {
  // given
  const lines = ["# Tests", "", "Never write bare level, and never use a mock as the word for a substitute."];

  // when
  const result = checkWordsOn(context, lines);

  // then
  assert.deepEqual(result.places, []);
});

test("should report a defect on the same line as a prohibition where the prohibition names another word", (context) => {
  // given
  const lines = ["# Tests", "", "Never write bare level; each construct of a test holds a slot."];

  // when
  const result = checkWordsOn(context, lines);

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH}:3 bare-construct`]);
});

test("should report an advisory when a word the book avoids stands next to a code structure", (context) => {
  // given
  const lines = ["# Tests", "", "The responsibility of the class decides the test, and each method role gets a test."];

  // when
  const result = checkWordsOn(context, lines);

  // then
  assert.deepEqual(placesAndCategoriesOf(result), [`${SKILL_PATH}:3 word-sense ADVISORY`, `${SKILL_PATH}:3 word-sense ADVISORY`]);
  assert.equal(result.exitCode, 0);
});

test("should report an advisory for a compound of laminar that the book does not list", (context) => {
  // given
  const lines = ["# Tests", "", "Laminar code reads well, and a laminar pipeline is no term of the book."];

  // when
  const result = checkWordsOn(context, lines);

  // then
  assert.deepEqual(placesAndCategoriesOf(result), [`${SKILL_PATH}:3 coined-compound ADVISORY`]);
});

test("should allow should where it names the form of a test name", (context) => {
  // given
  const lines = ["# Tests", "", "Write the test name in the form should, outcome, when, condition.", "Test names start with should and then the outcome.", "A name such as should `Return` the order stays, and should Return too."];

  // when
  const result = checkWordsOn(context, lines);

  // then
  assert.deepEqual(result.places, []);
});

test("should not report a product name that holds the word laminar", (context) => {
  // given
  const lines = ["# Laminar Skills", "", "Laminar Skills holds the review."];

  // when
  const result = checkWordsOn(context, lines);

  // then
  assert.deepEqual(result.places, []);
});

test("should report an advisory for a formal word and a word with 2 meanings of the wording standard", (context) => {
  // given
  const lines = ["# Tests", "", "A test should utilize 1 substitute."];

  // when
  const result = checkWordsOn(context, lines);

  // then
  assert.deepEqual(result.items.map((item) => `${item.className} ${item.message}`), [
    "plain-word \"should\": write must for a requirement and prefer for advice",
    "plain-word \"utilize\": write use",
  ]);
});

test("should report an advisory for a number spelled as a word and allow it in a book term", (context) => {
  // given
  const lines = ["# Tests", "", "Write three tests for the six failures.", "A one-line test stays."];

  // when
  const result = checkWordsOn(context, lines);

  // then
  assert.deepEqual(placesAndCategoriesOf(result), [`${SKILL_PATH}:3 number-as-word ADVISORY`]);
});

test("should read the glossary rulings from the book slice and skip the book classes when the book is not found", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile(VOCABULARY_PATH, vocabularyTextOf())
    .writeFile(".claude/skills/run-checklist/data/book-glossary-slice.md", sliceTextOf())
    .writeFile(SKILL_PATH, "# Tests\n\nA long setup causes a working-memory overload and a laminar pipeline.\n");
  context.after(() => repository.remove());

  // when
  const result = repository.check("words");

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH}:3 mechanism-spelling`]);
  assert.deepEqual(result.skipped.map((skip) => skip.check), ["words"]);
});

test("should spell check the cognitive failures from the slice of the repository when no book root exists", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile(VOCABULARY_PATH, vocabularyTextOf())
    .writeFile(".claude/skills/run-checklist/data/book-glossary-slice.md", sliceTextOf())
    .writeFile(SKILL_PATH, "# Tests\n\nA long setup causes an unnamed-part failure.\n");
  context.after(() => repository.remove());

  // when
  const result = repository.check("words");

  // then
  assert.deepEqual(result.items.map((item) => `${item.key} ${item.className} ${item.message}`), [`${SKILL_PATH}:3 mechanism-spelling "unnamed-part failure": the cognitive failure is spelled "unnamed part failure"`]);
});

const CLAUSE_OF_30_WORDS = `each new test ${Array.from({ length: 7 }, () => "reads 1 row").join(" and ")}`;
const SENTENCE_OF_60_WORDS = `Then ${CLAUSE_OF_30_WORDS} and ${CLAUSE_OF_30_WORDS.split(" ").slice(2).join(" ")}.`;
const SHORT_SENTENCE = "Each test reads 1 row.";

function longSentencePlacesOf(result) {
  return result.items.filter((item) => item.className === "long-sentence").map((item) => `${item.key} ${item.message}`);
}

function committedRepositoryWith(context, paragraph) {
  const repository = writeVocabularyFixture(new FixtureRepository()).writeFile(SKILL_PATH, `# Tests\n\n${paragraph}\n`);
  repository.stage([SKILL_PATH]).commit();
  context.after(() => repository.remove());

  return repository;
}

test("should give no long-sentence advice on an unchanged sentence of 60 words when an edit changes 1 word of its paragraph", (context) => {
  // given
  const repository = committedRepositoryWith(context, `${SHORT_SENTENCE} ${SENTENCE_OF_60_WORDS}`);
  repository.writeFile(SKILL_PATH, `# Tests\n\nEach test reads 2 rows. ${SENTENCE_OF_60_WORDS}\n`);

  // when
  const result = repository.check("words", ["--file", SKILL_PATH]);

  // then
  assert.deepEqual(longSentencePlacesOf(result), []);
});

test("should give long-sentence advice on a new sentence of more than the word limit in the file mode", (context) => {
  // given
  const repository = committedRepositoryWith(context, SHORT_SENTENCE);
  repository.writeFile(SKILL_PATH, `# Tests\n\n${SHORT_SENTENCE} ${SENTENCE_OF_60_WORDS}\n`);

  // when
  const result = repository.check("words", ["--file", SKILL_PATH]);

  // then
  assert.deepEqual(longSentencePlacesOf(result), [`${SKILL_PATH}:3 this sentence holds 60 words; split it at a connecting word, at most 45 (prose.md, section 1)`]);
  assert.equal(result.exitCode, 0);
});

test("should count a sentence that a semicolon joins as 1 sentence", (context) => {
  // given
  const repository = committedRepositoryWith(context, SHORT_SENTENCE);
  repository.writeFile(SKILL_PATH, `# Tests\n\nThen ${CLAUSE_OF_30_WORDS}; ${CLAUSE_OF_30_WORDS}.\n`);

  // when
  const result = repository.check("words", ["--file", SKILL_PATH]);

  // then
  assert.equal(longSentencePlacesOf(result).length, 1);
});

test("should give no long-sentence advice in the mode that checks every file", (context) => {
  // given
  const repository = committedRepositoryWith(context, SHORT_SENTENCE);
  repository.writeFile(SKILL_PATH, `# Tests\n\n${SENTENCE_OF_60_WORDS}\n`);

  // when
  const result = repository.check("words");

  // then
  assert.deepEqual(longSentencePlacesOf(result), []);
});

const MAINTAINER_PATH = ".claude/rules/orders.md";

const WHOLE_WORD_ROWS = [
  "| inner abstraction | — | See the slice entry. | book: abstraction | inner [prose, whole inner abstraction]; child [in whole scopes] | inner class; inner one; inner methods; inner code | in force |",
  "| enclosing abstraction | — | See the slice entry. | book: abstraction | enclosing [prose, whole enclosing abstraction] | — | in force |",
  "| visible part of the abstraction | — | See the slice entry. | book: encapsulation | visible part [prose, whole visible part of the abstraction] | — | in force |",
  "| internals of the abstraction | — | See the slice entry. | book: encapsulation | internals [prose, whole internals of the abstraction]; contents [in whole scopes] | Contents: | in force |",
];

function checkWordsWithWholeScopes(context, { wholeScopes, wholeScopesLeftOut = [], filePath = SKILL_PATH, lines }) {
  const repository = writeVocabularyFixture(new FixtureRepository(), { rows: WHOLE_WORD_ROWS })
    .writeConfig((config) => ({ ...config, words: { ...config.words, wholeScopes, wholeScopesLeftOut } }))
    .writeFile(filePath, `${lines.join("\n")}\n`);
  context.after(() => repository.remove());

  return repository.check("words");
}

test("should report a bare use of each term, also after the whole term stood in the file", (context) => {
  // given
  const lines = [
    "# Orders",
    "",
    "The inner abstraction of a cart has a name, and the inner one too.",
    "An inner name, an enclosing name, its visible part and its internals.",
  ];

  // when
  const result = checkWordsWithWholeScopes(context, { wholeScopes: ["plugins/**"], lines });

  // then
  assert.deepEqual(result.items.map((item) => `${item.key} ${item.className} ${item.message}`), [
    `${SKILL_PATH}:4 bare-whole-word "inner" stands bare; write "inner abstraction"`,
    `${SKILL_PATH}:4 bare-whole-word "enclosing" stands bare; write "enclosing abstraction"`,
    `${SKILL_PATH}:4 bare-whole-word "visible part" stands bare; write "visible part of the abstraction"`,
    `${SKILL_PATH}:4 bare-whole-word "internals" stands bare; write "internals of the abstraction"`,
  ]);
  assert.equal(result.exitCode, 1);
});

test("should report nothing when each term stands whole or in an allowed sense", (context) => {
  // given
  const lines = [
    "# Orders",
    "",
    "Contents: 1. Carts · 2. Orders",
    "",
    "Read the inner abstractions of the enclosing abstraction, an inner class and the inner code.",
    "Read the visible part of each abstraction and the visible parts of the enclosing abstraction.",
    "Read the internals of the inner abstraction.",
  ];

  // when
  const result = checkWordsWithWholeScopes(context, { wholeScopes: ["plugins/**"], lines });

  // then
  assert.deepEqual(result.places, []);
});

test("should report a term of 2 parts whose abstraction stands more than 3 words after of", (context) => {
  // given
  const lines = ["# Orders", "", "Read the internals of a very large order abstraction."];

  // when
  const result = checkWordsWithWholeScopes(context, { wholeScopes: ["plugins/**"], lines });

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH}:3 bare-whole-word`]);
});

test("should report no bare word and no tree word in a path outside the whole scopes", (context) => {
  // given
  const lines = ["# Orders", "", "Each child of the cart has its internals."];

  // when
  const result = checkWordsWithWholeScopes(context, { wholeScopes: [], lines });

  // then
  assert.deepEqual(result.places, []);
});

test("should report a bare word and a tree word of a maintainer file in the whole scopes", (context) => {
  // given
  const lines = ["# Orders", "", "Each child of the cart has its internals."];

  // when
  const result = checkWordsWithWholeScopes(context, { wholeScopes: [".claude/rules/**"], filePath: MAINTAINER_PATH, lines });

  // then
  assert.deepEqual(result.places, [`${MAINTAINER_PATH}:3 retired-word-in-whole-scope`, `${MAINTAINER_PATH}:3 bare-whole-word`]);
  assert.equal(result.exitCode, 1);
});

test("should report nothing in a path that the whole scopes leave out", (context) => {
  // given
  const lines = ["# Orders", "", "Each child of the cart has its internals."];

  // when
  const result = checkWordsWithWholeScopes(context, { wholeScopes: [".claude/rules/**"], wholeScopesLeftOut: [MAINTAINER_PATH], filePath: MAINTAINER_PATH, lines });

  // then
  assert.deepEqual(result.places, []);
});
