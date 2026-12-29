import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { scripts } from "./scratch-change.mjs";

const { findJudgeCall, listJudgeCallsOfTheCheck, numberTheJudgeCalls } = await import(path.join(scripts, "review/judges/JudgeCalls.mjs"));

const createCall = (judge, ids, more = {}) => ({ judgeType: `judge-${judge}`, target: { ids }, checkIds: ["S2"], ...more });

const orderOf = (...ids) => ids.map(id => ({ id }));

const listNumbered = calls => calls.map(({ id, judgeType, target }) => [id, judgeType.replace("judge-", ""), target.ids[0]]);

test("should number the calls of 1 abstraction by the judged order and keep the order of its judges", () => {
  // given
  const calls = [createCall("simplicity-method", ["A2"]), createCall("simplicity-class", ["A1"]), createCall("correctness-prevention", ["A1"])];

  // when
  const numbered = numberTheJudgeCalls(calls, orderOf("A1", "A2"));

  // then
  assert.deepEqual(listNumbered(numbered), [["U1", "simplicity-class", "A1"], ["U2", "correctness-prevention", "A1"], ["U3", "simplicity-method", "A2"]]);
});

test("should number the test plans, the I/O paths, the design relations, the entries and the boundary paths after them", () => {
  // given
  const calls = [
    createCall("correctness-validate-at-the-boundary", ["A1"]),
    createCall("design-entry-boundary", ["A1"]),
    createCall("design-type-per-variant", ["A1"]),
    createCall("design-over-extraction", ["A1"]),
    createCall("performance-io-paths", ["A1"]),
    createCall("correctness-test-plan", ["A1"]),
    createCall("simplicity-comment", ["A1"]),
  ];

  // when
  const numbered = numberTheJudgeCalls(calls, orderOf("A1"));

  // then
  assert.deepEqual(numbered.map(({ judgeType }) => judgeType.replace("judge-", "")), ["simplicity-comment", "correctness-test-plan", "performance-io-paths", "design-type-per-variant", "design-over-extraction", "design-entry-boundary", "correctness-validate-at-the-boundary"]);
});

test("should stop on a call about an abstraction that the judged order lacks", () => {
  // when
  const number = () => numberTheJudgeCalls([createCall("simplicity-class", ["A9"])], orderOf("A1"));

  // then
  assert.throws(number, /A9, which the judged order does not list/);
});

test("should find the call of a judge by its enrichment and its target, whatever the order of the ids", () => {
  // given
  const calls = [createCall("design-leaked-details", ["A1", "A2"], { enrichment: "coreOperation" }), createCall("design-leaked-details", ["A1", "A2"], { enrichment: "rebuiltValue" })];
  const given = { runFacts: { judgeCalls: numberTheJudgeCalls(calls, []) } };

  // when
  const found = findJudgeCall(given, { judgeType: "judge-design-leaked-details", enrichment: "rebuiltValue", target: { ids: ["A2", "A1"] } });

  // then
  assert.equal(found.id, "U2");
});

test("should list the calls of a judge that answer 1 check", () => {
  // given
  const given = { runFacts: { judgeCalls: numberTheJudgeCalls([createCall("simplicity-class", ["A1"]), createCall("simplicity-class", ["A2"], { checkIds: ["S5"] })], orderOf("A1", "A2")) } };

  // when
  const listed = listJudgeCallsOfTheCheck(given, "judge-simplicity-class", "S5");

  // then
  assert.deepEqual(listed.map(({ id }) => id), ["U2"]);
});
