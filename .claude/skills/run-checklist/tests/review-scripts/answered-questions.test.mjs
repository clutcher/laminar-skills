import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { scripts } from "./judged-code-fixture.mjs";

const { addTheAnswers, ANSWER_OUTCOMES } = await import(path.join(scripts, "review/render/verdicts/AnsweredQuestions.mjs"));

const QUESTION = "Must both desks always give the same fine?";

const GROUPS = [{ id: "G1", findings: [{ id: "F4", number: 1, consider: QUESTION }, { id: "F2", number: 2, consider: QUESTION }] }];

const HOLDS_EVERY_LINE = { checkQuotedLine: quoted => quoted };

const createAnswer = (question, result) => ({ question, cases: [{ case: "a late return", asks: "what holds", proof: "stated rule", result, line: { file: "library/LoanDesk.java", line: 12, text: "return lateDays * dailyFine;" } }], openQuestion: "" });

const createFinderCall = (resultIds, answers) => ({ slot: "answerQuestions", resultIds, answer: { answers } });

const readOutcomes = given => addTheAnswers(GROUPS, given, HOLDS_EVERY_LINE)[0].findings.map(({ answer, isNotAnswered }) => answer?.outcome ?? (isNotAnswered ? "not answered" : "none"));

test("should take the first answer when a call answers 1 question twice", () => {
  // given
  const slotCalls = [createFinderCall(["F4"], [createAnswer(1, "proved"), createAnswer(1, "ruled out")])];

  // when
  const outcomes = readOutcomes({ slotCalls });

  // then
  assert.deepEqual(outcomes, [ANSWER_OUTCOMES.PROVED, "none"]);
});

test("should take no answer to a question that the call was not asked, and say that the asked one is not answered", () => {
  // given
  const slotCalls = [createFinderCall(["F4"], [createAnswer(2, "proved")])];
  const missingLooks = [{ resultId: "F4", slot: "answerQuestions" }];

  // when
  const outcomes = readOutcomes({ slotCalls, missingLooks });

  // then
  assert.deepEqual(outcomes, ["not answered", "none"]);
});

test("should write a case and an open question on 1 line with single spaces when the answer spreads them", () => {
  // given
  const spread = createAnswer(1, "open");
  const slotCalls = [createFinderCall(["F4"], [{ ...spread, cases: [{ ...spread.cases[0], case: "a  late\nreturn" }], openQuestion: "Which desk\n decides?" }])];

  // when
  const [{ findings: [{ answer }] }] = addTheAnswers(GROUPS, { slotCalls }, HOLDS_EVERY_LINE);

  // then
  assert.deepEqual([answer.cases[0].name, answer.openQuestion], ["a late return", "Which desk decides?"]);
});
