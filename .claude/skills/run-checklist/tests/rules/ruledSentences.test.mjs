import test from "node:test";
import assert from "node:assert/strict";
import { FixtureRepository } from "./support/FixtureRepository.mjs";
import { CLASS_JUDGE_PATH, JUDGE_SECTIONS, LONE_TEST_SENTENCE, METHOD_JUDGE_PATH, ONLY_SOURCE_TEXT, REVIEW_OF_ANY_ABSTRACTION_RULED_SENTENCES_TEXT, RULED_SENTENCES_PATH, RULED_SENTENCES_TEXT, judgeBodyOf } from "./support/JudgeBodyFixture.mjs";

const OUTPUT_HEADING_LINE = 44;
const ONLY_SOURCE_HEADING_LINE = 40;
const DIRECT_PART_QUESTION_PATH = "plugins/laminar/agents/abstraction-review/analyse-abstractions/simplicity/unnamed-part-failure/UP2-whether-each-is-a-direct-part.md";
const PARTS_AND_NAMES_PATH = "plugins/laminar/skills/abstraction-guide/references/parts-and-names.md";

function checkRuledSentencesOf(context, bodiesByPath) {
  const repository = new FixtureRepository().writeFile(RULED_SENTENCES_PATH, RULED_SENTENCES_TEXT);
  Object.entries(bodiesByPath).forEach(([bodyPath, bodyText]) => repository.writeFile(bodyPath, bodyText));
  context.after(() => repository.remove());

  return repository.check("ruled-sentences");
}

test("should report nothing when every body holds its ruled sentences byte for byte", (context) => {
  // given
  const bodiesByPath = { [METHOD_JUDGE_PATH]: judgeBodyOf(), [CLASS_JUDGE_PATH]: judgeBodyOf() };

  // when
  const result = checkRuledSentencesOf(context, bodiesByPath);

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should report a defect when a named body words its ruled sentence differently", (context) => {
  // given
  const output = ["## Output", "", "Return the structured object your call asks for, 1 possible finding for each finding.", ""];
  const bodiesByPath = { [METHOD_JUDGE_PATH]: judgeBodyOf({ ...JUDGE_SECTIONS, output }), [CLASS_JUDGE_PATH]: judgeBodyOf({ ...JUDGE_SECTIONS, output }) };

  // when
  const result = checkRuledSentencesOf(context, bodiesByPath);

  // then
  assert.deepEqual(result.places, [`${METHOD_JUDGE_PATH}:${OUTPUT_HEADING_LINE} ruled-sentence-missing`]);
  assert.equal(result.exitCode, 1);
});

test("should report a defect when a section ruled whole holds 1 more sentence", (context) => {
  // given
  const onlySource = ["## The code under review is your only source", "", `${ONLY_SOURCE_TEXT} Read every line twice.`, ""];
  const bodiesByPath = { [CLASS_JUDGE_PATH]: judgeBodyOf({ ...JUDGE_SECTIONS, onlySource }) };

  // when
  const result = checkRuledSentencesOf(context, bodiesByPath);

  // then
  assert.deepEqual(result.places, [`${CLASS_JUDGE_PATH}:${ONLY_SOURCE_HEADING_LINE} ruled-sentence-missing`]);
});

function checkRuledSentencesOfAnyAbstraction(context, textsByPath) {
  const repository = new FixtureRepository().writeFile(RULED_SENTENCES_PATH, REVIEW_OF_ANY_ABSTRACTION_RULED_SENTENCES_TEXT);
  Object.entries(textsByPath).forEach(([filePath, text]) => repository.writeFile(filePath, text));
  context.after(() => repository.remove());

  return repository.check("ruled-sentences");
}

test("should report nothing when the question file and the guide hold their ruled sentences", (context) => {
  // given
  const textsByPath = {
    [DIRECT_PART_QUESTION_PATH]: `- 1 member: ${LONE_TEST_SENTENCE}\n`,
    [PARTS_AND_NAMES_PATH]: `Ask of 1 alone: ${LONE_TEST_SENTENCE}\n`,
  };

  // when
  const result = checkRuledSentencesOfAnyAbstraction(context, textsByPath);

  // then
  assert.deepEqual(result.places, []);
});

test("should report a defect on the file named by its repository path that words its ruled sentence differently", (context) => {
  // given
  const changedSentence = LONE_TEST_SENTENCE.replace("only for", "for");
  const textsByPath = { [DIRECT_PART_QUESTION_PATH]: `${changedSentence}\n` };

  // when
  const result = checkRuledSentencesOfAnyAbstraction(context, textsByPath);

  // then
  assert.deepEqual(result.places, [`${DIRECT_PART_QUESTION_PATH}:1 ruled-sentence-missing`]);
});

test("should not ask a judge body of the code review for a sentence of the review of any abstraction", (context) => {
  // given
  const textsByPath = { [METHOD_JUDGE_PATH]: judgeBodyOf() };

  // when
  const result = checkRuledSentencesOfAnyAbstraction(context, textsByPath);

  // then
  assert.deepEqual(result.places, []);
});
