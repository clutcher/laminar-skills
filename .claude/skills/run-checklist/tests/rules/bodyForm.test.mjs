import test from "node:test";
import assert from "node:assert/strict";
import { FixtureRepository } from "./support/FixtureRepository.mjs";
import { BOOK_QUOTE, JUDGE_SECTIONS, METHOD_JUDGE_PATH, VERIFIER_PATH, judgeBodyOf } from "./support/JudgeBodyFixture.mjs";

function checkBodyFormOf(context, bodyPath, bodyText) {
  const repository = new FixtureRepository().writeBook().writeFile(bodyPath, bodyText);
  context.after(() => repository.remove());

  return repository.check("body-form");
}

test("should report nothing when a judge body holds its headings, its subsections, its quotes and only allowed code spans", (context) => {
  // given
  const bodyText = judgeBodyOf();

  // when
  const result = checkBodyFormOf(context, METHOD_JUDGE_PATH, bodyText);

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should report a defect when a judge body lacks a heading of the 6 or holds them out of order", (context) => {
  // given
  const bodyText = judgeBodyOf({ ...JUDGE_SECTIONS, whenToReport: [], output: ["## Output", "", "Return the list.", ""], onlySource: JUDGE_SECTIONS.onlySource });
  const swappedText = judgeBodyOf({ ...JUDGE_SECTIONS, whatYouJudge: JUDGE_SECTIONS.howToWork, howToWork: JUDGE_SECTIONS.whatYouJudge });

  // when
  const missingResult = checkBodyFormOf(context, METHOD_JUDGE_PATH, bodyText);
  const swappedResult = checkBodyFormOf(context, METHOD_JUDGE_PATH, swappedText);

  // then
  assert.deepEqual(missingResult.places, [`${METHOD_JUDGE_PATH}:8 judge-headings-out-of-form`]);
  assert.deepEqual(swappedResult.places, [`${METHOD_JUDGE_PATH}:8 judge-headings-out-of-form`]);
});

test("should not ask the verifier for the 6 headings of a judge body", (context) => {
  // given
  const bodyText = judgeBodyOf({ ...JUDGE_SECTIONS, whenToReport: [] });

  // when
  const result = checkBodyFormOf(context, VERIFIER_PATH, bodyText);

  // then
  assert.deepEqual(result.places, []);
});

test("should report a defect when a rules subsection is unknown or stands out of order", (context) => {
  // given
  const bodyText = judgeBodyOf({ ...JUDGE_SECTIONS, words: JUDGE_SECTIONS.principles, principles: JUDGE_SECTIONS.words, reviewConventions: ["### Notes", "", "- A note.", ""] });

  // when
  const result = checkBodyFormOf(context, METHOD_JUDGE_PATH, bodyText);

  // then
  assert.deepEqual(result.places, [`${METHOD_JUDGE_PATH}:22 rules-subsections-out-of-order`, `${METHOD_JUDGE_PATH}:32 rules-subsections-out-of-order`]);
});

test("should report a defect when a principle holds no book quote and a derived pattern names no rule", (context) => {
  // given
  const bodyText = judgeBodyOf({
    ...JUDGE_SECTIONS,
    principles: ["### Principles", "", "- Prediction Failure: a method that changes the state it reads is a prediction failure.", ""],
    derivedPatterns: ["### Derived patterns", "", `- Unnamed Part Failure: "${BOOK_QUOTE}" so a mapper is a part.`, ""],
  });

  // when
  const result = checkBodyFormOf(context, METHOD_JUDGE_PATH, bodyText);

  // then
  assert.deepEqual(result.places, [`${METHOD_JUDGE_PATH}:26 rules-entry-without-a-book-quote`, `${METHOD_JUDGE_PATH}:30 derived-entry-without-its-rule`]);
});

test("should report a defect for a code span outside a book quote that is no book example and no label", (context) => {
  // given
  const bodyText = judgeBodyOf({ ...JUDGE_SECTIONS, reviewConventions: ["### Review conventions", "", "- Prediction Failure: a field `orderTotal` read by `chargePayment` is a part.", ""] });

  // when
  const result = checkBodyFormOf(context, METHOD_JUDGE_PATH, bodyText);

  // then
  assert.deepEqual(result.items.map((item) => `${item.key} ${item.message}`), [`${METHOD_JUDGE_PATH}:34 the code span \`orderTotal\` stands outside a book quote and is neither a book example nor a label of the code under review`]);
});
