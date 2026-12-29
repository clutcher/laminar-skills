import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createAbstraction, createPlace, createStatedText, MARKS_OF_A_HEADING, REVIEW_DOCUMENT_SCRIPTS_FOLDER } from "./abstractionsFixture.mjs";

const { writeEachRuleAsAPlainDecisionOrUnderATitle } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "../abstractions/file/PlainDecisionOrTitle.mjs"));

const RULE = "An order over 500 euro needs a second approval.";

const RULE_ID = "document:/rule";

const createRecordOfARule = (overrides, statements = [createStatedText(RULE, createPlace(3))]) => ({
  abstraction: createAbstraction({ id: RULE_ID, name: RULE, namePlace: createPlace(3), places: [createPlace(3)], limits: undefined, ...overrides }),
  rule: { statements },
});

const leaveOutTheMissing = record => ({ ...record, abstraction: JSON.parse(JSON.stringify(record.abstraction)) });

test("should write a plain decision when the sentence is all that is said of the rule", () => {
  // given
  const record = leaveOutTheMissing(createRecordOfARule());

  // when
  const { abstractions, decisions } = writeEachRuleAsAPlainDecisionOrUnderATitle([record], []);

  // then
  assert.deepEqual(abstractions, []);
  assert.deepEqual(decisions, [{ id: RULE_ID, statements: record.rule.statements }]);
});

for (const [condition, overrides, changes, records = []] of [
  ["a heading has its own rule", { name: "Approval", ...MARKS_OF_A_HEADING }, []],
  ["a heading equals its rule", MARKS_OF_A_HEADING, []],
  ["the name of the rule has marks", { naming: { namesTheSubject: false } }, []],
  ["the rule is removed", {}, [{ abstractionId: RULE_ID, kind: "removed" }]],
  ["the rule has a limit", { limits: [createStatedText("500 euro", createPlace(3))] }, []],
  ["the rule has a visible part", { visiblePart: createStatedText(RULE, createPlace(3)) }, []],
  ["a thing stands inside the rule", {}, [], [{ abstraction: { id: "document:/rule/thing", enclosingAbstractionId: RULE_ID } }]],
]) {
  test(`should write the rule under a title when ${condition}`, () => {
    // given
    const record = leaveOutTheMissing(createRecordOfARule(overrides));

    // when
    const { abstractions, decisions } = writeEachRuleAsAPlainDecisionOrUnderATitle([record, ...records], changes);

    // then
    assert.equal(abstractions[0], record.abstraction);
    assert.deepEqual(decisions, [{ titleAbstractionId: RULE_ID, statements: record.rule.statements }]);
  });
}

test("should write the rule under a title when a place of the thing is no place of a statement", () => {
  // given
  const record = leaveOutTheMissing(createRecordOfARule({ places: [createPlace(3), createPlace(7)] }));

  // when
  const { decisions } = writeEachRuleAsAPlainDecisionOrUnderATitle([record], []);

  // then
  assert.equal(decisions[0].titleAbstractionId, RULE_ID);
});
