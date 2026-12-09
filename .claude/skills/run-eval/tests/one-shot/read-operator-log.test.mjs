import { createTemporaryFolder } from "../../../run-checklist/tests/review-scripts/temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const reader = path.resolve(here, "../../scripts/one-shot/read-operator-log.mjs");

const OUTSIDE_FOLDER = "/var/elsewhere";

const createRunFolders = () => {
  const temporaryFolder = createTemporaryFolder("operator-log-");
  const runRoot = path.join(temporaryFolder, "work", "input-review");
  const harness = path.join(temporaryFolder, "harness");
  fs.mkdirSync(runRoot, { recursive: true });
  fs.mkdirSync(harness, { recursive: true });
  return { temporaryFolder, runRoot, harness };
};

const createBashEvent = command => ({ type: "assistant", message: { content: [{ type: "tool_use", id: "call-1", name: "Bash", input: { command } }] } });

const getFlagLines = (folders, commands) => {
  const logFile = path.join(folders.temporaryFolder, "operator.jsonl");
  fs.writeFileSync(logFile, commands.map(command => JSON.stringify(createBashEvent(command))).join("\n"));
  const result = spawnSync("node", [reader, logFile, folders.runRoot, folders.harness], { encoding: "utf8" });
  return result.stdout.split("\n").filter(line => line.startsWith("FLAG "));
};

test("should flag the write when the usage file of run-usage.mjs lies outside the run root", () => {
  const folders = createRunFolders();

  const flags = getFlagLines(folders, [`node /repo/.workspace/scripts/run-usage.mjs /transcripts/wf_1 ${OUTSIDE_FOLDER}/judge-usage.json 2>&1 | tail -3`]);

  assert.deepEqual(flags, [`FLAG write outside the run root and the harness folder [operator] run-usage.mjs: ${OUTSIDE_FOLDER}/judge-usage.json`]);
});

test("should flag the write when a redirect target lies outside the run root", () => {
  const folders = createRunFolders();

  const flags = getFlagLines(folders, [`echo done > ${OUTSIDE_FOLDER}/note.txt`]);

  assert.deepEqual(flags, [`FLAG write outside the run root and the harness folder [operator] redirect: ${OUTSIDE_FOLDER}/note.txt`]);
});

test("should flag an unparsed write when a write target holds an unknown variable", () => {
  const folders = createRunFolders();

  const flags = getFlagLines(folders, ["cp report.md $UNSET_FOLDER/report.md"]);

  assert.deepEqual(flags, ["FLAG unparsed write [operator] cp: $UNSET_FOLDER/report.md"]);
});

test("should flag nothing when the writes stay in the run root and the harness folder and 2>&1 joins streams", () => {
  const folders = createRunFolders();

  const flags = getFlagLines(folders, [
    `ls ${folders.runRoot} > ${folders.runRoot}/listing.txt 2>&1`,
    "ls missing 2>/dev/null; echo \"exit ${PIPESTATUS[0]}\"",
    `H=${folders.harness}; node /repo/.workspace/scripts/run-usage.mjs /transcripts/wf_1 $H/input-review/usage-review.json 2>&1 | tail -1`,
  ]);

  assert.deepEqual(flags, []);
});

const INSTALLED_EVALS = "/opt/user/.claude/plugins/cache/laminar-skills/laminar/0.75.1/evals";

const createToolEvent = (name, input, agentId) => ({ type: "assistant", parent_tool_use_id: agentId, message: { content: [{ type: "tool_use", id: "call-2", name, input }] } });

const getFlagLinesOfEvents = (folders, events) => {
  const logFile = path.join(folders.temporaryFolder, "operator.jsonl");
  fs.writeFileSync(logFile, events.map(event => JSON.stringify(event)).join("\n"));
  const result = spawnSync("node", [reader, logFile, folders.runRoot, folders.harness], { encoding: "utf8" });
  return result.stdout.split("\n").filter(line => line.startsWith("FLAG "));
};

test("should flag the read when an agent reads the expected file of a case in the evals folder of the installed plugin", () => {
  const folders = createRunFolders();
  const expectedFile = `${INSTALLED_EVALS}/design/some-case/expected.md`;

  const flags = getFlagLinesOfEvents(folders, [createToolEvent("Read", { file_path: expectedFile }, "toolu_designer")]);

  assert.deepEqual(flags, [`FLAG read of an evals path [toolu_designer] Read: {"file_path":"${expectedFile}"}`]);
});

test("should flag the read when a Bash command lists the evals folder of a plugin copy or a Grep searches it", () => {
  const folders = createRunFolders();

  const flags = getFlagLinesOfEvents(folders, [
    createToolEvent("Bash", { command: `ls ${INSTALLED_EVALS}/design` }, "toolu_writer"),
    createToolEvent("Grep", { pattern: "Level 1", path: "/repo/plugins/laminar/evals/design/some-case/task.md" }, "toolu_judge"),
  ]);

  assert.deepEqual(flags, [
    `FLAG read of an evals path [toolu_writer] Bash: {"command":"ls ${INSTALLED_EVALS}/design"}`,
    'FLAG read of an evals path [toolu_judge] Grep: {"pattern":"Level 1","path":"/repo/plugins/laminar/evals/design/some-case/task.md"}',
  ]);
});

test("should flag no evals read when an agent reads a skill file of the plugin and the grade of a stored run", () => {
  const folders = createRunFolders();

  const flags = getFlagLinesOfEvents(folders, [
    createToolEvent("Read", { file_path: "/opt/user/.claude/plugins/cache/laminar-skills/laminar/0.75.1/skills/design/SKILL.md" }, "toolu_designer"),
    createToolEvent("Bash", { command: `cat ${folders.harness}/run-003/grade.txt` }, null),
  ]);

  assert.deepEqual(flags, []);
});
