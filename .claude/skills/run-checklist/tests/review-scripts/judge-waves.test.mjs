import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { scripts } from "./scratch-change.mjs";

const { buildJudgeWaves, MAX_AGENT_CALLS_PER_WAVE, IO_RULE_SCREEN_CALLS_AT_MOST } = await import(path.join(scripts, "review/prepare/agents/JudgeWaves.mjs"));
const { JudgeReturn, joinReturns } = await import(path.join(scripts, "review/merge/returns/JudgeReturn.mjs"));

const methodCodeUnderReview = (number, abstractionNumber, track = "SIMPLICITY") => ({ id: `U${number}`, abstractionId: `A${abstractionNumber}`, track });

const ioPathsCodeUnderReview = number => ({ id: `U${number}`, abstractionId: `E${number}`, track: "IO_PATHS" });

const screenBatchOf = abstractionNumbers => ({ abstractions: abstractionNumbers.map(number => ({ abstractionId: `A${number}` })) });

const fareRuleCodeUnderReview = count => Array.from({ length: count }, (unused, at) => methodCodeUnderReview(at + 1, at + 1));

test("should plan 1 wave with every judge call and every screen batch when a review stays under the cap", () => {
  // given
  const everyCodeUnderReview = [methodCodeUnderReview(1, 1), methodCodeUnderReview(2, 1, "PREVENTION"), methodCodeUnderReview(3, 2), methodCodeUnderReview(4, 2, "PERFORMANCE")];
  const screenBatches = [screenBatchOf([1, 2])];

  // when
  const waves = buildJudgeWaves(everyCodeUnderReview, screenBatches);

  // then
  assert.deepEqual(waves, [{ number: 1, agentCalls: 5, screenBatches: [1], ioRules: false, codeUnderReview: [[1, 4]] }]);
});

test("should plan 1 empty wave when a review holds no judge call", () => {
  // given
  const everyCodeUnderReview = [];

  // when
  const waves = buildJudgeWaves(everyCodeUnderReview, []);

  // then
  assert.deepEqual(waves, [{ number: 1, agentCalls: 0, screenBatches: [], ioRules: false, codeUnderReview: [] }]);
});

test("should split a review above the cap into waves that each stay at or under the cap of agent calls", () => {
  // given
  const everyCodeUnderReview = fareRuleCodeUnderReview(2_300);

  // when
  const waves = buildJudgeWaves(everyCodeUnderReview, []);

  // then
  assert.deepEqual(waves.map(wave => wave.agentCalls), [900, 900, 500]);
  assert.deepEqual(waves.map(wave => wave.codeUnderReview), [[[1, 900]], [[901, 1800]], [[1801, 2300]]]);
  assert.ok(MAX_AGENT_CALLS_PER_WAVE < 1000);
});

test("should keep every judge call of 1 screen batch in the wave that runs that batch, so no screen batch runs twice", () => {
  // given
  const everyCodeUnderReview = [methodCodeUnderReview(1, 1), methodCodeUnderReview(2, 2), methodCodeUnderReview(3, 3), methodCodeUnderReview(4, 1, "PREVENTION"), methodCodeUnderReview(5, 4)];
  const screenBatches = [screenBatchOf([1]), screenBatchOf([2, 3]), screenBatchOf([4])];

  // when
  const waves = buildJudgeWaves(everyCodeUnderReview, screenBatches, { cap: 4 });

  // then
  assert.deepEqual(waves.map(wave => ({ screenBatches: wave.screenBatches, codeUnderReview: wave.codeUnderReview, agentCalls: wave.agentCalls })), [
    { screenBatches: [1], codeUnderReview: [[1, 1], [4, 4]], agentCalls: 3 },
    { screenBatches: [2], codeUnderReview: [[2, 3]], agentCalls: 3 },
    { screenBatches: [3], codeUnderReview: [[5, 5]], agentCalls: 2 },
  ]);
});

test("should keep every I/O paths call in the 1 wave that runs the I/O rule screen calls", () => {
  // given
  const everyCodeUnderReview = [methodCodeUnderReview(1, 1), methodCodeUnderReview(2, 2), ioPathsCodeUnderReview(3), ioPathsCodeUnderReview(4), ioPathsCodeUnderReview(5)];

  // when
  const waves = buildJudgeWaves(everyCodeUnderReview, [], { ioRuleScreenCall: true, cap: 5 });

  // then
  assert.deepEqual(waves.map(wave => ({ ioRules: wave.ioRules, codeUnderReview: wave.codeUnderReview, agentCalls: wave.agentCalls })), [
    { ioRules: false, codeUnderReview: [[1, 2]], agentCalls: 2 },
    { ioRules: true, codeUnderReview: [[3, 5]], agentCalls: 3 + IO_RULE_SCREEN_CALLS_AT_MOST },
  ]);
});

test("should count no I/O rule call where the cache holds the I/O rules", () => {
  // given
  const everyCodeUnderReview = [methodCodeUnderReview(1, 1), ioPathsCodeUnderReview(2)];

  // when
  const waves = buildJudgeWaves(everyCodeUnderReview, [], { ioRuleScreenCall: false });

  // then
  assert.deepEqual(waves.map(wave => ({ ioRules: wave.ioRules, agentCalls: wave.agentCalls })), [{ ioRules: false, agentCalls: 2 }]);
});

test("should cut a group of calls that alone passes the cap in the order of the code under review", () => {
  // given
  const everyCodeUnderReview = [methodCodeUnderReview(1, 1), methodCodeUnderReview(2, 1, "PREVENTION"), methodCodeUnderReview(3, 1, "PERFORMANCE"), methodCodeUnderReview(4, 1, "COMMENT")];
  const screenBatches = [screenBatchOf([1])];

  // when
  const waves = buildJudgeWaves(everyCodeUnderReview, screenBatches, { cap: 3 });

  // then
  assert.deepEqual(waves.map(wave => ({ codeUnderReview: wave.codeUnderReview, agentCalls: wave.agentCalls })), [
    { codeUnderReview: [[1, 2]], agentCalls: 3 },
    { codeUnderReview: [[3, 4]], agentCalls: 3 },
  ]);
});

const waveOneReturn = {
  wave: 1,
  findings: [{ check: "S2", codeUnderReviewId: "U1", summary: "The name fareFor states a fare while the method returns a discount." }],
  covered: [],
  notRun: [{ codeUnderReviewId: "U2", check: "P2", field: "repeatsWork" }],
  counts: { judgeCalls: 880, emptied: 4, findings: 1, notRun: 1 },
  ioScreen: { rules: [], unknown: [] },
};

const waveTwoReturn = {
  wave: 2,
  findings: [{ check: "CP7", codeUnderReviewId: "U901", summary: "The ticket booking returns an empty booking when the ferry is full." }],
  covered: [{ codeUnderReviewId: "U950", abstractionPlace: { file: "BookingController.java", line: 12 } }],
  notRun: [{ codeUnderReviewId: "U2", check: "P2", field: "repeatsWork" }, { codeUnderReviewId: "U960", check: "P1", field: "callsOutsideProcess" }],
  counts: { judgeCalls: 400, emptied: 2, findings: 1, notRun: 2 },
  ioScreen: { rules: [{ on: "BookingRepository", callee: ["find*"], answer: "io" }], unknown: [{ endMethod: "E3", endCalls: ["E3.1"] }] },
};

test("should join the returns of 2 waves with the findings and the covered paths of both, each check not run once, and the counts summed", () => {
  // given
  const returns = [waveOneReturn, waveTwoReturn];

  // when
  const joined = joinReturns(returns);

  // then
  assert.deepEqual(joined.findings.map(finding => finding.codeUnderReviewId), ["U1", "U901"]);
  assert.deepEqual(joined.covered.map(covered => covered.codeUnderReviewId), ["U950"]);
  assert.deepEqual(joined.notRun.map(notRunCheck => `${notRunCheck.codeUnderReviewId} ${notRunCheck.check}`), ["U2 P2", "U960 P1"]);
  assert.deepEqual(joined.counts, { judgeCalls: 1280, emptied: 6, findings: 2, notRun: 3 });
  assert.deepEqual(joined.ioScreen, waveTwoReturn.ioScreen);
});

test("should read several possible findings files as 1 joined judge return", () => {
  // given
  const folder = createTemporaryFolder("judge-waves-");
  const judgeReturnFiles = [waveOneReturn, waveTwoReturn].map((returned, index) => {
    const file = path.join(folder, `possible-findings-${index + 1}.json`);
    fs.writeFileSync(file, JSON.stringify(returned));
    return file;
  });

  // when
  const judgeReturn = JudgeReturn.readFrom(judgeReturnFiles);

  // then
  assert.deepEqual(judgeReturn.listFindings().map(finding => finding.check), ["S2", "CP7"]);
  assert.equal(judgeReturn.listCoveredPaths().length, 1);
  assert.equal(judgeReturn.listNotRunChecks().length, 2);
  assert.deepEqual(judgeReturn.readIoScreen().unknown, [{ endMethod: "E3", endCalls: ["E3.1"] }]);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should read 1 possible findings file exactly as before", () => {
  // given
  const folder = createTemporaryFolder("judge-waves-");
  const file = path.join(folder, "possible-findings.json");
  fs.writeFileSync(file, JSON.stringify(waveOneReturn));

  // when
  const judgeReturn = JudgeReturn.readFrom(file);

  // then
  assert.deepEqual(judgeReturn.returned, waveOneReturn);
  fs.rmSync(folder, { recursive: true, force: true });
});
