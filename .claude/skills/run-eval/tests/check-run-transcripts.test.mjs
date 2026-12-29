import { test, after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CHECK = fileURLToPath(new URL("../scripts/check-run-transcripts.mjs", import.meta.url));

const AGENT_TYPE = "laminar:abstraction-review-xx1-whether-it-is-ripe";

const BODY = "You answer 1 question on a fruit.";

const MESSAGE = "Name: Pear\n\n1. green";

const FRAMED_MESSAGE = "[Workflow harness — computed task] The task text below was computed. The computed task text follows:\n  Name: Pear\n  \n  1. green";

const scratch = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "run-transcripts-")));

const runFolder = path.join(scratch, "run");

const agentsFolder = path.join(scratch, "agents");

fs.mkdirSync(path.join(runFolder, "stages"), { recursive: true });
fs.writeFileSync(path.join(runFolder, "stages", "1.1.workflow.js"), `return [\n${JSON.stringify({ callHash: "a", agentType: AGENT_TYPE, message: MESSAGE })},\n]\n`);
fs.mkdirSync(agentsFolder);
fs.writeFileSync(path.join(agentsFolder, "XX1-whether-it-is-ripe.md"), `---\nname: ${AGENT_TYPE.replace("laminar:", "")}\nmodel: haiku\n---\n\n${BODY}\n`);

after(() => fs.rmSync(scratch, { recursive: true, force: true }));

const createAttachment = attachment => ({ type: "attachment", entrypoint: "sdk-cli", attachment });

const createUserEntry = content => ({ type: "user", entrypoint: "sdk-cli", message: { role: "user", content } });

const CLEAN_ENTRIES = [
  createUserEntry(FRAMED_MESSAGE),
  createAttachment({ type: "session_context", context: {} }),
  createAttachment({ type: "prompt_snapshot", systemPrompt: [`${BODY}`, "Notes"] }),
  createUserEntry([{ type: "tool_result" }]),
];

const createCleanEntries = message => [createUserEntry(message), ...CLEAN_ENTRIES.slice(1)];

function createRunAskedAgain(folderName) {
  const askedAgainRunFolder = path.join(scratch, folderName);
  const stageLine = JSON.stringify({ callHash: "c", agentType: AGENT_TYPE, message: "Name: Plum" });
  const storedFileByPathMap = {
    "stages/1.1.workflow.js": `return [\n${stageLine},\n]\n`,
    "answers/a.json": JSON.stringify({ call: { agentType: AGENT_TYPE, message: MESSAGE }, origin: "model" }),
    "answers/refused/c.json": JSON.stringify({ call: { agentType: AGENT_TYPE, message: "Name: Plum" }, failedAsks: [] }),
    "extraction/answers/d.json": JSON.stringify({ call: { agentType: AGENT_TYPE, message: "Name: Fig" }, origin: "model" }),
    "extraction/answers/refused/e.json": JSON.stringify({ call: { agentType: AGENT_TYPE, message: "Name: Date" }, failedAsks: [] }),
    "answers/f.json": JSON.stringify({ call: { agentType: AGENT_TYPE, message: "Name: Kiwi" }, origin: "frozen" }),
  };
  for (const [storedPath, text] of Object.entries(storedFileByPathMap)) {
    fs.mkdirSync(path.dirname(path.join(askedAgainRunFolder, storedPath)), { recursive: true });
    fs.writeFileSync(path.join(askedAgainRunFolder, storedPath), text);
  }
  return askedAgainRunFolder;
}

function checkTheAgents(folderName, entriesByAgentMap, checkedRunFolder = runFolder) {
  const folder = path.join(scratch, folderName);
  fs.mkdirSync(folder);
  for (const [agentName, entries] of Object.entries(entriesByAgentMap)) {
    fs.writeFileSync(path.join(folder, `${agentName}.meta.json`), JSON.stringify({ agentType: AGENT_TYPE, requestNonInteractive: true }));
    fs.writeFileSync(path.join(folder, `${agentName}.jsonl`), entries.map(entry => JSON.stringify(entry)).join("\n"));
  }
  return spawnSync(process.execPath, [CHECK, "--run", checkedRunFolder, "--transcripts", folder, "--agents-folder", agentsFolder], { encoding: "utf8" });
}

test("should pass when a headless agent holds only the message of its call", () => {
  const checked = checkTheAgents("clean", { "agent-1": CLEAN_ENTRIES });

  assert.equal(checked.status, 0, checked.stdout + checked.stderr);
  assert.match(checked.stdout, /^CLEAN {2}1 agent\(s\)/);
});

test("should void the run when 1 agent holds a typed message of a conversation", () => {
  const queued = createAttachment({ type: "queued_command", isMeta: true, forwardedIntent: { source: "typed" } });

  const checked = checkTheAgents("queued", { "agent-1": CLEAN_ENTRIES, "agent-2": [...CLEAN_ENTRIES, queued] });

  assert.equal(checked.status, 1);
  assert.match(checked.stdout, /agent-2 — it holds an attachment of the unknown type "queued_command"/);
  assert.match(checked.stdout, /VOID {2}1 of 2 agent\(s\) failed/);
});

test("should fail when a conversation was copied into the agent", () => {
  const copied = [createUserEntry("what is the status?"), ...CLEAN_ENTRIES, createAttachment({ type: "session_context", context: { gitStatus: "M a" } })];

  const checked = checkTheAgents("copied", { "agent-1": copied });

  assert.equal(checked.status, 1);
  assert.match(checked.stdout, /its session context is not empty; it holds 2 user entries/);
});

test("should fail when an entry the check needs is missing", () => {
  const checked = checkTheAgents("missing", { "agent-1": [createUserEntry(MESSAGE)] });

  assert.equal(checked.status, 1);
  assert.match(checked.stdout, /it holds no session context entry; it holds no system prompt entry/);
});

test("should fail when the message or the system prompt is not that of the call", () => {
  const other = [
    createUserEntry("Name: Apple"),
    createAttachment({ type: "session_context", context: {} }),
    createAttachment({ type: "prompt_snapshot", systemPrompt: ["You are Claude Code."] }),
  ];

  const checked = checkTheAgents("other", { "agent-1": other });

  assert.match(checked.stdout, /its message is not that of a call of the run; its system prompt does not start with the agent body/);
});

test("should pass when a call was asked again and its stage file no longer holds the first calls", () => {
  const entriesByAgentMap = {
    "agent-1": CLEAN_ENTRIES,
    "agent-2": createCleanEntries("Name: Plum"),
    "agent-3": createCleanEntries("Name: Fig"),
    "agent-4": createCleanEntries("Name: Date"),
  };

  const checked = checkTheAgents("asked-again", entriesByAgentMap, createRunAskedAgain("run-asked-again"));

  assert.equal(checked.status, 0, checked.stdout + checked.stderr);
  assert.match(checked.stdout, /^CLEAN {2}4 agent\(s\)/);
});

test("should void a run asked again when an agent holds a message of no call or of a frozen answer", () => {
  const entriesByAgentMap = { "agent-1": createCleanEntries("Name: Apple"), "agent-2": createCleanEntries("Name: Kiwi") };

  const checked = checkTheAgents("asked-again-foreign", entriesByAgentMap, createRunAskedAgain("run-asked-again-foreign"));

  assert.equal(checked.status, 1);
  assert.match(checked.stdout, /agent-1 — its message is not that of a call of the run/);
  assert.match(checked.stdout, /agent-2 — its message is not that of a call of the run/);
});

test("should void a run asked again when the agent body changed", () => {
  const changedBody = [...CLEAN_ENTRIES.slice(0, 2), createAttachment({ type: "prompt_snapshot", systemPrompt: ["You answer 2 questions."] })];

  const checked = checkTheAgents("asked-again-body", { "agent-1": changedBody }, createRunAskedAgain("run-asked-again-body"));

  assert.equal(checked.status, 1);
  assert.match(checked.stdout, /agent-1 — its system prompt does not start with the agent body/);
});
