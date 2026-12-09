// Builds a small suite at $0 and checks that no case name reaches an agent: case-map.json of the gate suite folder is the only file that holds one.
// usage: node --test .claude/skills/run-eval/tests/suite-neutral-names.test.mjs
import { test, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { findRepositoryRoot } from "../../run-checklist/scripts/settings/MaintainerSettings.mjs";

const HERE = path.dirname(new URL(import.meta.url).pathname);
const REPOSITORY = findRepositoryRoot(HERE);
const SUITE_SCRIPTS = path.join(HERE, "../scripts/suite");
const PREPARE_SCRIPT = path.join(SUITE_SCRIPTS, "suite-prepare.mjs");
const GRADE_SCRIPT = path.join(SUITE_SCRIPTS, "suite-grade.mjs");
const JUDGE_WORKFLOW = path.join(REPOSITORY, "plugins/laminar/workflows/review-judge.js");
const A_META_BLOCK = /^export const meta = \{[\s\S]*?\n\}\n/;
const SUITE_NAME = "neutral-names";

// A case built from a base and a change, and a case reviewed from its diff alone, so both kinds of fixture are checked.
const CASE_NAMES = ["test-folder-mirrors-its-code", "data-named-type-books-carriers"];

let suite;
let runsRoot;
let suitesFolderArguments;

before(() => {
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), "suite-neutral-names-"));
  const suitesFolder = path.join(workspace, "suites");
  suite = path.join(workspace, "gate", SUITE_NAME);
  runsRoot = path.join(suitesFolder, SUITE_NAME, "runs");
  suitesFolderArguments = ["--suites-folder", suitesFolder];
  const prepared = spawnSync("node", [PREPARE_SCRIPT, "--suite", suite, "--cases", CASE_NAMES.join(","), ...suitesFolderArguments], { cwd: REPOSITORY, encoding: "utf8" });
  assert.equal(prepared.status, 0, prepared.stderr);
});

const readCaseNamesByFolderMap = () => JSON.parse(fs.readFileSync(path.join(suite, "case-map.json"), "utf8"));

function listFilesUnder(folder) {
  const files = [];
  for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
    const entryPath = path.join(folder, entry.name);
    if (entry.isDirectory()) files.push(...listFilesUnder(entryPath));
    else if (entry.isFile()) files.push(entryPath);
  }
  return files;
}

const findCaseNamesIn = text => CASE_NAMES.filter(caseName => text.toLowerCase().includes(caseName.toLowerCase()));

const getRunFolders = () => Object.keys(readCaseNamesByFolderMap()).map(caseFolder => path.join(runsRoot, "rep-1", caseFolder));

async function runScriptBody(file, givenArgs, agent) {
  const body = fs.readFileSync(file, "utf8").replace(A_META_BLOCK, "");
  const parallel = thunks => Promise.all(thunks.map(thunk => thunk().catch(() => null)));
  const pipeline = (items, ...stages) => Promise.all(items.map(async (item, index) => {
    let carried = item;
    for (const stage of stages) carried = await stage(carried, item, index);
    return carried;
  }));
  const ignore = () => {};
  const workflow = reference => runScriptBody(reference.scriptPath, {}, agent);
  const made = new Function("args", "agent", "parallel", "pipeline", "phase", "log", "workflow", `return (async () => { ${body} })()`);
  return made(givenArgs, agent, parallel, pipeline, ignore, ignore, workflow);
}

async function getJudgeMessagesOf(runFolder) {
  const messages = [];
  const answerNothing = async message => {
    messages.push(message);
    return null;
  };
  await runScriptBody(JUDGE_WORKFLOW, { runFolder }, answerNothing);
  return messages;
}

test("shouldNumberTheCaseFoldersInSortedOrderWhenASuiteIsNew", () => {
  assert.deepEqual(readCaseNamesByFolderMap(), { "case-01": CASE_NAMES[1], "case-02": CASE_NAMES[0] });
});

test("shouldHoldNoCaseNameWhenAFileStandsUnderARunFolderOrAFixtureFolder", () => {
  const files = [...listFilesUnder(runsRoot), ...listFilesUnder(path.join(suite, "fixtures"))];
  const filesWithACaseName = files.filter(file => findCaseNamesIn(file).length || findCaseNamesIn(fs.readFileSync(file, "latin1")).length);

  assert.ok(files.length > 0);
  assert.deepEqual(filesWithACaseName, []);
});

test("shouldHoldNoCaseNameWhenTheJudgeWorkflowBuildsTheMessagesOfARun", async () => {
  for (const runFolder of getRunFolders()) {
    const messages = await getJudgeMessagesOf(runFolder);
    const messagesWithACaseName = messages.filter(message => findCaseNamesIn(message).length);

    assert.ok(messages.some(message => message.startsWith(`${runFolder}/code-under-review/`)), `no judge message names a file of ${runFolder}`);
    assert.deepEqual(messagesWithACaseName, []);
  }
});

test("shouldNameEachCaseInBackticksWhenGradesRep1IsWritten", () => {
  const graded = spawnSync("node", [GRADE_SCRIPT, "--suite", suite, ...suitesFolderArguments], { cwd: REPOSITORY, encoding: "utf8" });
  const firstRepetitionGrades = fs.readFileSync(path.join(suite, "grades-rep-1.md"), "utf8");

  assert.equal(graded.status, 0, graded.stderr);
  for (const caseName of CASE_NAMES) assert.ok(firstRepetitionGrades.includes(`| \`${caseName}\` |`), caseName);
});
