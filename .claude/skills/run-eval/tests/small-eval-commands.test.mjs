import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPTS = fileURLToPath(new URL("../scripts/", import.meta.url));

const FAKE_CLAUDE = fileURLToPath(new URL("fixtures/fakeJudgeClaude.mjs", import.meta.url));

const CASE_FOLDER = fileURLToPath(new URL("../../../../plugins/laminar/evals/review/customer-active-as-a-real-state", import.meta.url));

const scratch = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "small-eval-commands-")));

const claude = path.join(scratch, "claude");

const runScript = (name, scriptArguments) => spawnSync("node", [path.join(SCRIPTS, name), ...scriptArguments], { encoding: "utf8" });

const runTheSmallEval = (runRoot, extraArguments) => runScript("run-small-eval.mjs", ["--run-root", runRoot, "--case", CASE_FOLDER, "--claude", claude, ...extraArguments]);

before(() => fs.writeFileSync(claude, `#!/bin/sh\nexec node "${FAKE_CLAUDE}" "$@"\n`, { mode: 0o755 }));

after(() => fs.rmSync(scratch, { recursive: true, force: true }));

test("should print the calls and start no session when the small eval is a dry run", () => {
  // given
  const runRoot = path.join(scratch, "dry");

  // when
  const { status, stdout } = runTheSmallEval(runRoot, ["--estimate-only"]);

  // then
  assert.equal(status, 0);
  const { upTo } = JSON.parse(fs.readFileSync(path.join(runRoot, "customer-active-as-a-real-state", "run", "cost-plan.json"), "utf8"));
  assert.match(stdout, new RegExp(`about \\d+ call\\(s\\), \\$${upTo.dollars.toFixed(3)}`));
  assert.equal(fs.existsSync(path.join(runRoot, "customer-active-as-a-real-state", "run", "review.md")), false);
});

test("should end with the cost and the path of the report when every call is answered", () => {
  // given
  const runRoot = path.join(scratch, "run");

  // when
  const { status, stdout } = runTheSmallEval(runRoot, ["--session-dollars", "1", "--round-dollars", "5"]);

  // then
  assert.equal(status, 0);
  assert.match(stdout, /done; sessions \$0\.010\n {2}calls with no answer: 0\n {2}report: .*review\.md/);
  assert.match(stdout, /sum: \$0\.010; 1 of 1 input\(s\) finished/);
});

const SKILL_FIXTURES = ["ship-orders", "track-deliveries", "restock-shelves"].map(name => fileURLToPath(new URL(`fixtures/skills/${name}/SKILL.md`, import.meta.url)));

const runTheSmallEvalOnDocuments = (runRoot, documents, extraArguments) =>
  runScript("run-small-eval.mjs", ["--run-root", runRoot, ...documents.flatMap(document => ["--document", document]), "--claude", claude, ...extraArguments]);

test("should print the calls of the text stages and start no session when a skill is a dry run", () => {
  // given
  const runRoot = path.join(scratch, "skills-dry");

  // when
  const { status, stdout } = runTheSmallEvalOnDocuments(runRoot, SKILL_FIXTURES, ["--estimate-only"]);

  // then
  assert.equal(status, 0);
  assert.match(stdout, /ship-orders-SKILL: about \d+ call\(s\), \$0\.\d+ for the text stages/);
  assert.match(stdout, /estimate: 3 input\(s\)/);
  assert.equal(fs.existsSync(path.join(runRoot, "ship-orders-SKILL", "run", "abstractions.json")), false);
});

test("should build the skill of a SKILL.md from its front matter by the shipped commands when it is run", () => {
  // given
  const runRoot = path.join(scratch, "skills-run");

  // when
  const { status, stdout } = runTheSmallEvalOnDocuments(runRoot, SKILL_FIXTURES.slice(0, 1), ["--session-dollars", "1", "--round-dollars", "5"]);

  // then
  assert.equal(status, 0, stdout);
  const folder = path.join(runRoot, "ship-orders-SKILL", "run");
  const [skill] = JSON.parse(fs.readFileSync(path.join(folder, "abstractions.json"), "utf8")).abstractions;
  assert.equal(skill.name, "ship-orders");
  assert.match(skill.visiblePart.text, /^Packs the paid orders/);
  assert.ok(fs.existsSync(path.join(folder, "report.md")));
});

const DOLLARS = Object.freeze(["--session-dollars", "1", "--round-dollars", "5"]);


const readJson = file => JSON.parse(fs.readFileSync(file, "utf8"));

test("should let a session wait for its workflow when it starts one", () => {
  // given
  const runRoot = path.join(scratch, "waiting");

  // when
  runTheSmallEval(runRoot, DOLLARS);

  // then
  assert.deepEqual(readJson(path.join(runRoot, "customer-active-as-a-real-state", "start", "claude-environment.json")), { ceiling: "0" });
});

test("should let the session of a code case read the repository of the case beside its run folder", () => {
  // given
  const runRoot = path.join(scratch, "readable");

  // when
  runTheSmallEval(runRoot, DOLLARS);

  // then
  const folder = path.join(runRoot, "customer-active-as-a-real-state");
  const sessionArguments = readJson(path.join(folder, "start", "claude-arguments.json"));
  assert.equal(sessionArguments[sessionArguments.indexOf("--add-dir") + 1], folder);
  assert.ok(fs.existsSync(path.join(folder, "run", "review.md")));
});

test("should stop and name the process when another process works on the run root", () => {
  // given
  const runRoot = path.join(scratch, "locked");
  fs.mkdirSync(runRoot);
  fs.writeFileSync(path.join(runRoot, "run.lock"), String(process.pid));

  // when
  const { status, stderr } = runTheSmallEval(runRoot, DOLLARS);

  // then
  assert.equal(status, 1);
  assert.match(stderr, new RegExp(`process ${process.pid} works on the run root`));
});

test("should take over the lock and say so when its process no longer runs", () => {
  // given
  const runRoot = path.join(scratch, "left-locked");
  fs.mkdirSync(runRoot);
  const { pid } = spawnSync("true");
  fs.writeFileSync(path.join(runRoot, "run.lock"), String(pid));

  // when
  const { status, stdout } = runTheSmallEval(runRoot, DOLLARS);

  // then
  assert.equal(status, 0);
  assert.match(stdout, new RegExp(`process ${pid} no longer runs`));
  assert.equal(fs.existsSync(path.join(runRoot, "run.lock")), false);
});

test("should save the answers of a session that died after its workflow when the eval starts again", () => {
  // given
  const runRoot = path.join(scratch, "died");
  const askedFile = path.join(scratch, "died-asked.txt");
  const runWith = environment => spawnSync("node", [path.join(SCRIPTS, "run-small-eval.mjs"), "--run-root", runRoot, "--case", CASE_FOLDER, "--claude", claude, ...DOLLARS], { encoding: "utf8", env: { ...process.env, FAKE_CLAUDE_ASKED: askedFile, ...environment } });
  const dying = runWith({ FAKE_DIES_AFTER_THE_WORKFLOW: "1" });

  // when
  const { status, stdout } = runWith({});

  // then
  assert.match(dying.stdout, /sum: \$1\.000, \$1\.000 of it assumed for 1 session\(s\) with no cost in the log/);
  assert.equal(status, 0);
  assert.match(stdout, /saved \d+ answer\(s\) of a workflow that an earlier session did not return/);
  assert.match(stdout, /calls with no answer: 0/);
  const askedCalls = fs.readFileSync(askedFile, "utf8").trim().split("\n");
  assert.deepEqual(askedCalls, [...new Set(askedCalls)]);
});

test("should state the most that the sessions can cost when the dollars are given", () => {
  // when
  const { stdout } = runTheSmallEval(path.join(scratch, "bound"), ["--estimate-only", ...DOLLARS]);

  // then
  assert.match(stdout, /the sessions cost at most \$7\.00: the round stop \$5\.00 and 2 session\(s\) at once at \$1\.00 each/);
});

for (const [option, value] of [["--at-once", "0"], ["--at-once", "two"], ["--session-minutes", "0"], ["--session-minutes", "an hour"]]) {
  test(`should refuse ${value} when it is given to ${option}`, () => {
    // when
    const { status, stderr } = runTheSmallEval(path.join(scratch, "refused"), [option, value, ...DOLLARS]);

    // then
    assert.equal(status, 2);
    assert.match(stderr, /^usage: /);
  });
}

test("should give the first cause again when a failed preparation is started again", () => {
  // given
  const runRoot = path.join(scratch, "failed");
  const brokenCase = path.join(scratch, "broken-cart");
  fs.cpSync(CASE_FOLDER, brokenCase, { recursive: true });
  fs.writeFileSync(path.join(brokenCase, "base.diff"), "no patch\n");
  const prepare = () => runScript("run-small-eval.mjs", ["--run-root", runRoot, "--case", brokenCase, "--estimate-only"]);
  const first = prepare();

  // when
  const second = prepare();

  // then
  for (const { stdout } of [first, second]) assert.match(stdout, /broken-cart: failed: the command .* failed/);
  assert.ok(fs.existsSync(path.join(runRoot, "broken-cart.failed-1", "preparation-failed.txt")));
});
