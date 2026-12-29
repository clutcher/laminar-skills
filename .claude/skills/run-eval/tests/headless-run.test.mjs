import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SHOP_LINES, SHOP_SOURCE } from "../../run-checklist/scripts/fake-run/ask-fake-shop.mjs";

const SCRIPTS = fileURLToPath(new URL("../scripts/", import.meta.url));
const FAKE_CLAUDE = fileURLToPath(new URL("fixtures/fakeClaude.mjs", import.meta.url));

const scratch = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "headless-run-")));
const version = path.join(scratch, "version");
const claude = path.join(scratch, "claude");
const caseFolder = path.join(scratch, "cases", "cheese-shop");

const runScript = (name, scriptArguments, environment = {}) => spawnSync("node", [path.join(SCRIPTS, name), ...scriptArguments], { encoding: "utf8", env: { ...process.env, ...environment } });

const runTheRound = (runRoot, extraArguments = [], environment = {}) => runScript("run-headless.mjs", [
  "--run-root", runRoot, "--version", version, "--case", caseFolder, "--session-dollars", "1", "--round-dollars", "5", "--claude", claude, ...extraArguments,
], environment);

const listSessionCalls = file => (fs.existsSync(file) ? fs.readFileSync(file, "utf8").trim().split("\n").map(line => JSON.parse(line)) : []);

const createIgnoringRepository = name => {
  const repository = path.join(scratch, name);
  fs.mkdirSync(repository);
  execFileSync("git", ["init", "--quiet"], { cwd: repository });
  fs.writeFileSync(path.join(repository, ".gitignore"), "private/\n");
  return repository;
};

before(() => {
  execFileSync("node", [path.join(SCRIPTS, "freeze-version.mjs"), "--into", version, "--tree"]);
  fs.writeFileSync(claude, `#!/bin/sh\nexec node "${FAKE_CLAUDE}" "$@"\n`, { mode: 0o755 });
  fs.mkdirSync(caseFolder, { recursive: true });
  fs.writeFileSync(path.join(caseFolder, "document.md"), `${SHOP_LINES.join("\n")}\n`);
  fs.writeFileSync(path.join(caseFolder, "expected.md"), [
    "## Expected", "", "## Must not appear", "", "### F1. any", "", "- Check: any", "",
  ].join("\n"));
});

after(() => fs.rmSync(scratch, { recursive: true, force: true }));

test("should finish each repeat, resume with no new session and sum the repeats", () => {
  // given
  const runRoot = path.join(scratch, "round");
  const calls = path.join(scratch, "calls.jsonl");
  const environment = { FAKE_CLAUDE_CALLS: calls };

  // when
  const first = runTheRound(runRoot, ["--repeats", "2"], environment);
  const sessionsOfTheFirstRound = listSessionCalls(calls).length;
  const second = runTheRound(runRoot, ["--repeats", "2"], environment);
  const sums = runScript("sum-repeats.mjs", ["--run-root", runRoot]);

  // then
  assert.equal(first.status, 0, first.stdout + first.stderr);
  assert.match(first.stdout, /estimate: 2 open run\(s\).*at most \$4\.00, round stop \$5\.00/);
  assert.match(first.stdout, /sum: 4 session\(s\), \$0\.40; 2 of 2 run\(s\) finished/);
  assert.equal(sessionsOfTheFirstRound, 4);
  assert.equal(listSessionCalls(calls).length, sessionsOfTheFirstRound);
  assert.match(second.stdout, /estimate: 0 open run\(s\)/);
  const { sessionArguments, temporaryFolder } = listSessionCalls(calls)[0];
  assert.equal(temporaryFolder, path.join(runRoot, "tmp"));
  assert.deepEqual(sessionArguments.slice(sessionArguments.indexOf("--disallowedTools") + 1, sessionArguments.indexOf("--add-dir")), ["Agent", "Monitor"]);
  assert.equal(sums.status, 0, sums.stderr);
  assert.match(sums.stdout, /2 run\(s\) of 1 document\(s\), repeats 1 2, 2 graded/);
  assert.match(sums.stdout, /fewer than 3 finished runs/);
  assert.match(sums.stdout, /reported pairs by the repeats that agree: \d+ in 2/);
});

test("should start no new session once the round stop is reached", () => {
  // given
  const runRoot = path.join(scratch, "stopped");

  // when
  const result = runTheRound(runRoot, ["--repeats", "2", "--at-once", "1", "--round-dollars", "0.5"], { FAKE_CLAUDE_DOLLARS: "0.3" });

  // then
  assert.equal(result.status, 1);
  assert.match(result.stdout, /not started: the round spent \$0\.60/);
  assert.match(result.stdout, /sum: 2 session\(s\), \$0\.60; 1 of 2 run\(s\) finished/);
});

test("should refuse a run root inside a git tree without the private mode", () => {
  // given
  const repository = createIgnoringRepository("open-repository");

  // when
  const result = runTheRound(path.join(repository, "private", "round"));

  // then
  assert.equal(result.status, 1);
  assert.match(result.stderr, /inside the git working tree/);
});

test("should keep a private round readable by its owner only and save no session", () => {
  // given
  const runRoot = path.join(scratch, "private-round");
  const calls = path.join(scratch, "private-calls.jsonl");

  // when
  const result = runTheRound(runRoot, ["--private"], { FAKE_CLAUDE_CALLS: calls });

  // then
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.equal(fs.statSync(path.join(runRoot, "run-001", "run", "results.json")).mode & 0o077, 0);
  assert.ok(listSessionCalls(calls)[0].sessionArguments.includes("--no-session-persistence"));
});

test("should refuse a private run root that git does not ignore", () => {
  // given
  const repository = createIgnoringRepository("private-repository");

  // when
  const result = runTheRound(path.join(repository, "tracked-round"), ["--private"]);

  // then
  assert.equal(result.status, 1);
  assert.match(result.stderr, /git does not ignore it/);
});

test("should print the estimate and write nothing when only the estimate is asked", () => {
  // given
  const runRoot = path.join(scratch, "estimated");

  // when
  const result = runTheRound(runRoot, ["--estimate-only"]);

  // then
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^estimate: 1 open run/);
  assert.equal(fs.existsSync(path.join(runRoot, "round.json")), false);
});

test("should name the document that does not exist", () => {
  // when
  const result = runTheRound(path.join(scratch, "missing"), ["--document", path.join(scratch, SHOP_SOURCE)]);

  // then
  assert.equal(result.status, 1);
  assert.match(result.stderr, /does not exist/);
});

test("should stop before any session when another process works on the run root", () => {
  // given
  const runRoot = path.join(scratch, "locked");
  fs.mkdirSync(runRoot);
  fs.writeFileSync(path.join(runRoot, "run.lock"), String(process.pid));

  // when
  const { status, stderr } = runTheRound(runRoot);

  // then
  assert.equal(status, 1);
  assert.match(stderr, new RegExp(`process ${process.pid} works on the run root`));
});

test("should refuse the session minutes when they are a word", () => {
  // when
  const { status, stderr } = runTheRound(path.join(scratch, "minutes"), ["--session-minutes", "an hour"]);

  // then
  assert.equal(status, 2);
  assert.match(stderr, /^usage: /);
});
