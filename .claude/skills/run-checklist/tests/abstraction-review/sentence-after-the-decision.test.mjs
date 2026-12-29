import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createAbstractionsFile, createPlace, DOCUMENT_SOURCE } from "./abstractionsFixture.mjs";
import { createRule, createService, NO_NARROWINGS } from "./matchFixture.mjs";
import { ASK_SCRIPTS_FOLDER, createAnswerBook, createPlanFilter, readShippedChecks } from "./planFixture.mjs";

const { createCallsOfTheStage, matchChecksToAbstractions } = await import("./handBuiltFilesFixture.mjs");

const CHECKS = (await readShippedChecks()).filter(({ id }) => id === "LD/ruleInTheWrongPart");

const DECISION = "A reader can keep a book while nobody waits for it.";

const HEADING = { ...createService("document:/loans", "Delivery Service", 1), naming: { namesTheSubject: true } };

const createDecision = (text, line) => createRule(`design:/rule-${line}`, text, line, text);

function readMessagesWhenNobodyIsNamed(sourceLines, rules = [createDecision(DECISION, 3)], headings = [HEADING]) {
  const abstractionsFile = createAbstractionsFile([...headings, ...rules]);
  const { pairs } = matchChecksToAbstractions(abstractionsFile, CHECKS, NO_NARROWINGS, createPlanFilter(), new Map([[DOCUMENT_SOURCE, ["## Delivery Service", "", ...sourceLines]]]));
  const { findAnswerByHash, answerTheCalls } = createAnswerBook();
  answerTheCalls(createCallsOfTheStage(pairs, findAnswerByHash, 1), () => ({ who: "", does: "nobody is named" }));
  return createCallsOfTheStage(pairs, findAnswerByHash, 2).map(({ message }) => message);
}

test("should show the sentence after the decision when it stands in the same paragraph", () => {
  // when
  const [message] = readMessagesWhenNobodyIsNamed([`${DECISION} For that the page`, "has a button. The button is green."]);

  // then
  assert.match(message, /^Sentence after Decision: For that the page has a button\.$/m);
});

const SOURCES_WITH_NO_SENTENCE_AFTER_THE_DECISION = [
  ["the paragraph ends", [DECISION, "", "The page has a button."]],
  ["a list item follows", [`- ${DECISION}`, "- The page has a button."]],
  ["a table without outer pipes follows", [DECISION, "Page | Work", "--- | ---", "Loans | has a button."]],
  ["the decision stands in a row of a table", [`| ${DECISION} The page has a button. |`]],
];

for (const [situation, sourceLines] of SOURCES_WITH_NO_SENTENCE_AFTER_THE_DECISION) {
  test(`should ask nothing on the sentence after the decision when ${situation}`, () => {
    assert.deepEqual(readMessagesWhenNobodyIsNamed(sourceLines), []);
  });
}

test("should ask nothing on the sentence after the decision when that sentence is a decision itself", () => {
  // given
  const nextDecision = "A late book costs 1 euro.";

  // when
  const messages = readMessagesWhenNobodyIsNamed([`${DECISION} ${nextDecision}`], [createDecision(DECISION, 3), createDecision(nextDecision, 3)].map((rule, index) => ({ ...rule, id: `${rule.id}-${index}` })));

  // then
  assert.deepEqual(messages, []);
});

test("should ask nothing on the sentence after the decision when no heading of a document holds it", () => {
  assert.deepEqual(readMessagesWhenNobodyIsNamed([`${DECISION} The page has a button.`], undefined, []), []);
});
