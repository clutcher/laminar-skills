import { createTemporaryFolder } from "../../../run-checklist/tests/review-scripts/temporary-folders.mjs";
import { findMainWorktreeRoot, findRepositoryRoot } from "../../../run-checklist/scripts/settings/MaintainerSettings.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const COMMIT_GROUPS = path.resolve(here, "../../scripts/one-shot/commit-groups.sh");
const ONE_SHOT_ENV_FILE = path.join(findMainWorktreeRoot(findRepositoryRoot(here)), ".workspace/eval-runs/one-shot/one-shot-env.sh");
const SKIP_WITHOUT_THE_ENV_FILE = !fs.existsSync(ONE_SHOT_ENV_FILE) && "the local one-shot-env.sh of the main worktree is absent";

const RUN_NAME = "run-900";
const DESK = "src/domain/Desk.java";
const POLICY = "src/domain/Policy.java";
const CHECK = "src/domain/model/Check.java";
const UNTOUCHED = "src/domain/Untouched.java";
const SENDER = "src/spi/Sender.java";
const OUTSIDE_EVERY_GROUP = "src/domain/Notes.java";

const git = (repository, ...args) => execFileSync("git", ["-c", "user.name=test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null", ...args], { cwd: repository, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

const writeFile = (repository, filePath, text) => {
  fs.mkdirSync(path.dirname(path.join(repository, filePath)), { recursive: true });
  fs.writeFileSync(path.join(repository, filePath), text);
};

const createRunWithFixture = () => {
  const workRoot = fs.realpathSync(createTemporaryFolder("one-shot-work-"));
  const fixture = path.join(workRoot, RUN_NAME, "repo");
  fs.mkdirSync(fixture, { recursive: true });
  git(fixture, "init", "--quiet", "--initial-branch=main");
  for (const filePath of [DESK, POLICY, CHECK, UNTOUCHED, OUTSIDE_EVERY_GROUP]) writeFile(fixture, filePath, `class ${path.basename(filePath, ".java")} {}\n`);
  git(fixture, "add", "-A");
  git(fixture, "commit", "--quiet", "-m", "base");
  git(fixture, "checkout", "--quiet", "-b", "change");
  return { workRoot, fixture };
};

const getAbsolutePath = (fixture, filePath) => path.join(fixture, filePath);

const getPathAsGiven = (fixture, filePath) => filePath;

const writeWritersReturn = ({ workRoot, fixture }, groups, getWrittenPath = getAbsolutePath) => {
  const returnFile = path.join(workRoot, RUN_NAME, "results", "writers-return.json");
  fs.mkdirSync(path.dirname(returnFile), { recursive: true });
  const finishedGroups = groups.map(({ group, files }) => ({ group, outcome: "finished", build: { result: "passed" }, files: files.map(filePath => getWrittenPath(fixture, filePath)), commitMessage: `group ${group}` }));
  fs.writeFileSync(returnFile, JSON.stringify({ groups: finishedGroups }));
};

const runCommitGroups = (workRoot, ...options) => spawnSync("bash", [COMMIT_GROUPS, RUN_NAME, ...options], { encoding: "utf8", env: { ...process.env, ONE_SHOT_ENV: ONE_SHOT_ENV_FILE, ONE_SHOT_WORK: workRoot, ONE_SHOT_INSTALLED: workRoot } });

const getChangedFilesOfCommit = (fixture, revision) => git(fixture, "show", "--name-status", "--format=", revision).trim().split("\n").sort();

const getCommitMessages = fixture => git(fixture, "log", "--format=%s", "main..change").trim().split("\n").reverse();

test("should commit only the files of each group when a later writer staged a delete before the first commit", { skip: SKIP_WITHOUT_THE_ENV_FILE }, () => {
  const run = createRunWithFixture();
  writeFile(run.fixture, SENDER, "interface Sender {}\n");
  writeFile(run.fixture, DESK, "class Desk { Sender sender; }\n");
  git(run.fixture, "rm", "-q", CHECK);
  writeFile(run.fixture, POLICY, "class Policy { boolean allows() { return true; } }\n");
  writeFile(run.fixture, OUTSIDE_EVERY_GROUP, "class Notes { int count; }\n");
  writeWritersReturn(run, [{ group: 1, files: [SENDER, DESK] }, { group: 2, files: [POLICY, CHECK] }]);

  const result = runCommitGroups(run.workRoot);

  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.deepEqual(getCommitMessages(run.fixture), ["group 1", "group 2"]);
  assert.deepEqual(getChangedFilesOfCommit(run.fixture, "change~1"), [`A\t${SENDER}`, `M\t${DESK}`].sort());
  assert.deepEqual(getChangedFilesOfCommit(run.fixture, "change"), [`D\t${CHECK}`, `M\t${POLICY}`].sort());
  assert.equal(git(run.fixture, "status", "--short").trimEnd(), ` M ${OUTSIDE_EVERY_GROUP}`);
});

test("should commit the delete of a group file when its writer removed it without git", { skip: SKIP_WITHOUT_THE_ENV_FILE }, () => {
  const run = createRunWithFixture();
  fs.rmSync(path.join(run.fixture, CHECK));
  writeFile(run.fixture, POLICY, "class Policy { boolean allows() { return true; } }\n");
  writeWritersReturn(run, [{ group: 1, files: [POLICY, CHECK] }]);

  const result = runCommitGroups(run.workRoot);

  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.deepEqual(getChangedFilesOfCommit(run.fixture, "change"), [`D\t${CHECK}`, `M\t${POLICY}`].sort());
  assert.equal(git(run.fixture, "status", "--short").trimEnd(), "");
});

test("should put 2 groups into 1 commit with both messages when they share a file", { skip: SKIP_WITHOUT_THE_ENV_FILE }, () => {
  const run = createRunWithFixture();
  writeFile(run.fixture, SENDER, "interface Sender {}\n");
  writeFile(run.fixture, DESK, "class Desk { Sender sender; Policy policy; }\n");
  writeFile(run.fixture, POLICY, "class Policy { boolean allows() { return true; } }\n");
  writeFile(run.fixture, OUTSIDE_EVERY_GROUP, "class Notes { int count; }\n");
  git(run.fixture, "add", "--", OUTSIDE_EVERY_GROUP);
  writeWritersReturn(run, [{ group: 1, files: [SENDER, DESK] }, { group: 2, files: [DESK, POLICY] }]);

  const result = runCommitGroups(run.workRoot);

  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.deepEqual(getCommitMessages(run.fixture), ["group 1; group 2"]);
  assert.deepEqual(getChangedFilesOfCommit(run.fixture, "change"), [`A\t${SENDER}`, `M\t${DESK}`, `M\t${POLICY}`].sort());
  assert.equal(git(run.fixture, "status", "--short").trimEnd(), `M  ${OUTSIDE_EVERY_GROUP}`);
});

test("should commit the files of a group that the writer named by their paths relative to the fixture root", { skip: SKIP_WITHOUT_THE_ENV_FILE }, () => {
  const run = createRunWithFixture();
  writeFile(run.fixture, SENDER, "interface Sender {}\n");
  writeFile(run.fixture, DESK, "class Desk { Sender sender; }\n");
  writeWritersReturn(run, [{ group: 1, files: [SENDER, DESK] }], getPathAsGiven);

  const result = runCommitGroups(run.workRoot);

  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.deepEqual(getChangedFilesOfCommit(run.fixture, "change"), [`A\t${SENDER}`, `M\t${DESK}`].sort());
  assert.equal(git(run.fixture, "status", "--short").trimEnd(), "");
});

test("should resolve a relative path against the fixture root and not against the working folder", { skip: SKIP_WITHOUT_THE_ENV_FILE }, () => {
  const run = createRunWithFixture();
  writeFile(run.fixture, DESK, "class Desk { int count; }\n");
  writeWritersReturn(run, [{ group: 1, files: [DESK, path.join(run.fixture, DESK)] }], getPathAsGiven);

  const result = spawnSync("bash", [COMMIT_GROUPS, RUN_NAME], { cwd: run.workRoot, encoding: "utf8", env: { ...process.env, ONE_SHOT_ENV: ONE_SHOT_ENV_FILE, ONE_SHOT_WORK: run.workRoot, ONE_SHOT_INSTALLED: run.workRoot } });

  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.deepEqual(getChangedFilesOfCommit(run.fixture, "change"), [`M\t${DESK}`]);
});

test("should stop before any commit when the writer return names a path outside the fixture", { skip: SKIP_WITHOUT_THE_ENV_FILE }, () => {
  const run = createRunWithFixture();
  writeFile(run.fixture, DESK, "class Desk { int count; }\n");
  writeWritersReturn(run, [{ group: 1, files: [DESK, "../outside/Other.java"] }], getPathAsGiven);

  const result = runCommitGroups(run.workRoot);

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /outside the fixture/);
  assert.equal(git(run.fixture, "log", "--format=%s", "main..change").trim(), "");
});

test("should commit only the groups left uncommitted when it runs again after a stop", { skip: SKIP_WITHOUT_THE_ENV_FILE }, () => {
  const run = createRunWithFixture();
  writeFile(run.fixture, SENDER, "interface Sender {}\n");
  writeFile(run.fixture, POLICY, "class Policy { boolean allows() { return true; } }\n");
  writeWritersReturn(run, [{ group: 1, files: [SENDER] }]);
  assert.equal(runCommitGroups(run.workRoot).status, 0);
  writeWritersReturn(run, [{ group: 1, files: [SENDER] }, { group: 2, files: [POLICY] }]);

  const result = runCommitGroups(run.workRoot);

  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /committed already: group 1/);
  assert.deepEqual(getCommitMessages(run.fixture), ["group 1", "group 2"]);
});

test("should print the commits it would make and change nothing on a dry run", { skip: SKIP_WITHOUT_THE_ENV_FILE }, () => {
  const run = createRunWithFixture();
  writeFile(run.fixture, DESK, "class Desk { int count; }\n");
  writeWritersReturn(run, [{ group: 1, files: [DESK] }], getPathAsGiven);

  const result = runCommitGroups(run.workRoot, "--dry-run");

  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.equal(result.stdout, `would commit: group 1\n  ${DESK}\n`);
  assert.equal(git(run.fixture, "status", "--short").trimEnd(), ` M ${DESK}`);
});
