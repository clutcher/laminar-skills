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
const NEXT_SCRIPT = path.join(SUITE_SCRIPTS, "suite-next.mjs");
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

const openTheFirstBatch = () => spawnSync("node", [NEXT_SCRIPT, "--suite", suite, "--batch", "1", ...suitesFolderArguments], { cwd: REPOSITORY, encoding: "utf8" });

test("shouldNumberTheCaseFoldersInSortedOrderWhenASuiteIsNew", () => {
  assert.deepEqual(readCaseNamesByFolderMap(), { "case-01": CASE_NAMES[1], "case-02": CASE_NAMES[0] });
});

test("shouldHoldNoCaseNameWhenAFileStandsUnderARunFolderOrAFixtureFolder", () => {
  const files = [...listFilesUnder(runsRoot), ...listFilesUnder(path.join(suite, "fixtures"))];
  const filesWithACaseName = files.filter(file => findCaseNamesIn(file).length || findCaseNamesIn(fs.readFileSync(file, "latin1")).length);

  assert.ok(files.length > 0);
  assert.deepEqual(filesWithACaseName, []);
});

test("shouldHoldNoCaseNameWhenABatchOpensItsFirstStage", () => {
  const opened = openTheFirstBatch();
  const { workflowArgs } = JSON.parse(opened.stdout.trim().split("\n").at(-1).slice("RESULT ".length));
  const stageText = workflowArgs.stageFiles.map(stageFile => fs.readFileSync(stageFile, "utf8")).join("\n");

  assert.equal(opened.status, 0, opened.stderr);
  for (const runFolder of getRunFolders()) assert.ok(stageText.includes(`${runFolder}/given-files/`), `no message names a file of ${runFolder}`);
  assert.deepEqual(findCaseNamesIn(stageText), []);
});

test("shouldNameEachCaseInBackticksWhenGradesRep1IsWritten", () => {
  const graded = spawnSync("node", [GRADE_SCRIPT, "--suite", suite, ...suitesFolderArguments], { cwd: REPOSITORY, encoding: "utf8" });
  const firstRepetitionGrades = fs.readFileSync(path.join(suite, "grades-rep-1.md"), "utf8");

  assert.equal(graded.status, 0, graded.stderr);
  for (const caseName of CASE_NAMES) assert.ok(firstRepetitionGrades.includes(`| \`${caseName}\` |`), caseName);
});
