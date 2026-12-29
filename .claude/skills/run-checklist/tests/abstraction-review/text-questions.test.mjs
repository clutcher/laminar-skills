import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";
import { CHEESE_SHOP_LINES, createAnswersOnTheRules, createGroupsOfTheLines, createQuestionsWithFakeAgents } from "./textFixture.mjs";

const { TEXT_QUESTIONS } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextQuestions.mjs"));
const { createCallsOfTheFirstTextStage, createCallsOfTheSecondTextStage, createCallsOfTheThirdTextStage } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextCalls.mjs"));
const { listSentencesOfTheGroup } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextGroups.mjs"));
const { stopOnAnAnswerFormOutOfForm } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "../../checks/AnswerForm.mjs"));
const { DeclarationKey } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "../../checks/DeclarationKey.mjs"));

const createMaterial = () => {
  const groups = createGroupsOfTheLines(CHEESE_SHOP_LINES).map(group => {
    const sentences = listSentencesOfTheGroup(group);
    return { ...group, sentences, relationSentences: sentences, names: [{ text: "pick list", fromLine: 6, toLine: 6 }], namesOnlyInSentences: [] };
  });
  return { groups, questions: createQuestionsWithFakeAgents() };
};

test("should give each question an answer form that the answer forms of a check take", () => {
  // given
  const questions = Object.values(TEXT_QUESTIONS);

  // when
  const stopOnAWrongForm = () => questions.forEach(question => stopOnAnAnswerFormOutOfForm(new DeclarationKey("text", question.ask), question.answer, question.sees));

  // then
  assert.doesNotThrow(stopOnAWrongForm);
  assert.deepEqual(questions.map(question => [question.ask, question.stage, question.model, question.effort]), [
    ["EA1-what-each-column-holds", 1, "haiku", "low"],
    ["EA2-what-each-list-item-is", 1, "haiku", "low"],
    ["EA3-which-things-are-named", 1, "haiku", "low"],
    ["EA4-which-rules-are-stated", 2, "haiku", "low"],
    ["EA8-whether-it-states-a-rule", 3, "haiku", "low"],
    ["EA5-how-things-relate", 2, "haiku", "low"],
    ["EA6-what-is-said-of-each-thing", 2, "haiku", "low"],
    ["EA7-which-things-are-described", 2, "haiku", "low"],
  ]);
});

test("should ask about each table, each list and the sentences of each group in stage 1", () => {
  // given
  const material = createMaterial();

  // when
  const calls = createCallsOfTheFirstTextStage(material);

  // then
  assert.deepEqual(calls.map(({ call }) => call.label), ["EA1 1", "EA2 1", "EA3 1"]);
  assert.equal(calls[0].call.message, "Heading path: Orders\nColumns:\n1. Service\n2. Owns\nRows:\n1. Order service | orders carts\n");
});

test("should number the sentences, show the names only where the question needs them, and ask about no relation when a group has 1 name", () => {
  // given
  const material = createMaterial();

  // when
  const calls = createCallsOfTheSecondTextStage(material);

  // then
  assert.deepEqual(calls.map(({ call }) => call.label), ["EA4 1", "EA6 1"]);
  assert.ok(calls[0].call.message.startsWith("Heading path: Orders\nSentences:\n1. The Order service takes an order, e.g. Gouda.\n"));
  assert.ok(!calls[0].call.message.includes("Names:"));
  assert.ok(calls[1].call.message.endsWith("Names:\n1. pick list\n"));
});

test("should ask about each sentence that the group question calls a rule alone, with its heading path", () => {
  // given
  const material = createMaterial();
  const answersOfStage2 = createAnswersOnTheRules([{ number: 1, rule: "none" }, { number: 2, rule: "states" }, { number: 3, rule: "tries out" }]).slice(0, 1);

  // when
  const calls = createCallsOfTheThirdTextStage(answersOfStage2, material);

  // then
  assert.deepEqual(calls.map(({ askedPart }) => askedPart), [{ ask: "EA8-whether-it-states-a-rule", groupNumber: 1, sentenceNumber: 2 }]);
  assert.equal(calls[0].call.message, "Heading path: Orders\nSentences:\n1. It writes the pick list.\n");
});

test("should ask about no limit cell and no arrow when it looks for rules", () => {
  // given
  const { groups: [group], questions } = createMaterial();
  const [sentence] = group.sentences;
  const limitCell = { ...sentence, text: "12 rolls", isALimitCell: true };
  const arrow = { ...sentence, text: "sends", arrow: { readingIndex: 0, relationIndex: 0 } };

  // when
  const calls = createCallsOfTheSecondTextStage({ groups: [{ ...group, sentences: [limitCell, sentence, arrow], names: [] }], questions });

  // then
  assert.deepEqual(calls.map(({ askedPart, call }) => [askedPart.ask, call.shownFields.sentences.map(({ text }) => text)]), [["EA4-which-rules-are-stated", [sentence.text]]]);
});
