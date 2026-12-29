import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import {
  BOTH_OTHERS_BY_RULE_ID_MAP,
  FREE_SHIPPING_ID,
  RESULTS_FOLDER,
  SHIPPING_BANNER_ID,
  answerTheStages,
  createRunFolder,
  createSameDecisionAnswer,
  createShippingRules,
  writeResults,
} from "./resultsFixture.mjs";
import { ASK_SCRIPTS_FOLDER } from "./planFixture.mjs";

const { findAnswer } = await import(path.join(ASK_SCRIPTS_FOLDER, "AnswerFolder.mjs"));
const { decideResults } = await import(path.join(RESULTS_FOLDER, "CheckResults.mjs"));
const { ResultsStop } = await import(path.join(RESULTS_FOLDER, "ResultsStop.mjs"));

const giveFreeShippingAsContext = abstractionsFile => ({
  ...abstractionsFile,
  abstractions: abstractionsFile.abstractions.map(abstraction => (abstraction.id === FREE_SHIPPING_ID ? { ...abstraction, reviewScope: "context only" } : abstraction)),
});

test("should report a joined finding under a judged record when the record that it cites first is given as context", () => {
  // given
  const rules = createShippingRules();
  const run = createRunFolder({ ...rules, abstractionsFile: giveFreeShippingAsContext(rules.abstractionsFile) });
  answerTheStages(run, createSameDecisionAnswer(BOTH_OTHERS_BY_RULE_ID_MAP));

  // when
  const content = writeResults(run);

  // then
  assert.deepEqual(content.joinedFindings.map(({ reportedAt }) => reportedAt.recordId), [SHIPPING_BANNER_ID]);
  assert.equal(content.joinedFindings[0].citations[0].recordId, FREE_SHIPPING_ID);
});

test("should stop and name the check and the record when a check reports a finding at a record that is not judged", () => {
  // given
  const rules = createShippingRules();
  const run = createRunFolder(rules);
  answerTheStages(run, createSameDecisionAnswer(BOTH_OTHERS_BY_RULE_ID_MAP));

  // when
  const decide = () => decideResults(run.pairs, callHash => findAnswer(run.runFolder, callHash), giveFreeShippingAsContext(rules.abstractionsFile));

  // then
  assert.throws(decide, error => error instanceof ResultsStop && /IM\/decisionInSeveralPlaces reports a finding at design:\/free-shipping/.test(error.message));
});
