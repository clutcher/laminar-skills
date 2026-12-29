// Checks that the unread guard of the suite tools marks a judge call that returned without a read of its unit file, and only that call.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { findUnreadUnitCalls } from "../scripts/suite/unread-units.mjs";

const NO_SUCH_FILE = "File does not exist.";
const EMPTY_RETURN = { findings: [] };

function getUnitPath(runsRoot, caseFolder, unit) {
  return path.join(runsRoot, "rep-1", caseFolder, "given-files", `${unit}.md`);
}

function createFirstMessage(unitPath) {
  return { type: "user", message: { role: "user", content: `The computed task text follows:\n${createMessage(unitPath, "S2 Prediction Failure")}` } };
}

const createMessage = (unitPath, checks) => `${unitPath}\nChecks to answer: ${checks}`;

function saveAnswer(runFolder, callHash, call) {
  fs.mkdirSync(path.join(runFolder, "answers"), { recursive: true });
  fs.writeFileSync(path.join(runFolder, "answers", `${callHash}.json`), JSON.stringify({ call: { callHash, ...call }, answer: EMPTY_RETURN }));
}

function createReadCall(id, filePath) {
  return { type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", id, name: "Read", input: { file_path: filePath } }] } };
}

function createReadResult(id, failed) {
  const result = failed ? { content: NO_SUCH_FILE, is_error: true } : { content: "1\tclass OrderTotal {" };
  return { type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: id, ...result }] } };
}

function createReturn() {
  return { type: "attachment", attachment: { type: "structured_output", data: EMPTY_RETURN } };
}

function writeTranscript(folder, agentId, entries) {
  fs.writeFileSync(path.join(folder, `agent-${agentId}.jsonl`), `${entries.map(entry => JSON.stringify(entry)).join("\n")}\n`);
}

// 1 call reads a path without its case folder, 1 call reads its unit, and 1 call reads its unit and then fails to guess a source path.
function createTranscriptFolder(runsRoot) {
  const transcriptFolder = fs.mkdtempSync(path.join(os.tmpdir(), "suite-unread-units-"));
  const unreadUnitPath = getUnitPath(runsRoot, "case-01", "e2");
  writeTranscript(transcriptFolder, "unread", [createFirstMessage(unreadUnitPath), createReadCall("r1", path.join(runsRoot, "rep-1", "given-files", "e2.md")), createReadResult("r1", true), createReturn()]);
  const readUnitPath = getUnitPath(runsRoot, "case-02", "e1");
  writeTranscript(transcriptFolder, "read", [createFirstMessage(readUnitPath), createReadCall("r2", readUnitPath), createReadResult("r2", false), createReturn()]);
  const guessingUnitPath = getUnitPath(runsRoot, "case-03", "e4");
  writeTranscript(transcriptFolder, "guessing", [createFirstMessage(guessingUnitPath), createReadCall("r3", guessingUnitPath), createReadResult("r3", false), createReadCall("r4", "/src/main/OrderTotal.java"), createReadResult("r4", true), createReturn()]);
  return transcriptFolder;
}

test("shouldMarkOnlyTheCallWithNoReadOfItsUnitWhenTheOtherCallsReadTheirUnit", () => {
  const runsRoot = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "suites-")), "unread", "runs");
  const unreadUnitPath = getUnitPath(runsRoot, "case-01", "e2");
  const runFolder = path.join(runsRoot, "rep-1", "case-01");
  saveAnswer(runFolder, "aa", { label: "UP cart", agentType: "judge-of-the-class", message: createMessage(unreadUnitPath, "S5 Unnamed Part Failure") });
  saveAnswer(runFolder, "bb", { label: "PF cart", agentType: "judge-of-the-method", message: createMessage(unreadUnitPath, "S2 Prediction Failure") });
  const transcriptFolder = createTranscriptFolder(runsRoot);

  const { unitCallCount, unreadCalls } = findUnreadUnitCalls(transcriptFolder, runsRoot);

  assert.equal(unitCallCount, 3);
  assert.deepEqual(unreadCalls.map(call => [call.caseFolder, call.unit, call.judge, call.agentId]), [["case-01", "PF cart", "judge-of-the-method", "unread"]]);
  assert.equal(unreadCalls[0].answerFile, path.join(runFolder, "answers", "bb.json"));
});

test("shouldSkipTheCallWhenItsUnitStandsUnderTheRunsOfAnotherSuite", () => {
  const transcriptFolder = createTranscriptFolder(path.join(os.tmpdir(), "suites", "other", "runs"));

  const { unitCallCount, unreadCalls } = findUnreadUnitCalls(transcriptFolder, path.join(os.tmpdir(), "suites", "unread", "runs"));

  assert.equal(unitCallCount, 0);
  assert.deepEqual(unreadCalls, []);
});
