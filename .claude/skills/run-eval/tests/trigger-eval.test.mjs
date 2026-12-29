import { after, test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const TRIGGER_EVAL = fileURLToPath(new URL("../scripts/run-trigger-eval.mjs", import.meta.url));
const REPOSITORY_ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
const CASES = JSON.parse(fs.readFileSync(path.join(REPOSITORY_ROOT, "plugins/laminar/evals/abstraction-review/trigger-cases.json"), "utf8"));
const DOLLARS_OF_A_FAKE_SESSION = 0.5;

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "trigger-eval-"));

after(() => fs.rmSync(scratch, { recursive: true, force: true }));

function findCaseNumber(skill) {
  return CASES.findIndex(triggerCase => triggerCase.skill === skill) + 1;
}

function createFakeClaude(name, startedSkills) {
  const events = [
    ...startedSkills.map(skill => ({ type: "assistant", message: { content: [{ type: "tool_use", name: "Skill", input: { skill } }] } })),
    { type: "result", total_cost_usd: DOLLARS_OF_A_FAKE_SESSION },
  ];
  const eventsFile = path.join(scratch, `${name}.events.jsonl`);
  fs.writeFileSync(eventsFile, `${events.map(event => JSON.stringify(event)).join("\n")}\n`);
  const claude = path.join(scratch, name);
  fs.writeFileSync(claude, `#!/bin/sh\ncat > /dev/null\necho started >> "${claude}.calls"\ncat "${eventsFile}"\n`, { mode: 0o755 });
  return claude;
}

function countSessions(claude) {
  return fs.readFileSync(`${claude}.calls`, "utf8").trim().split("\n").length;
}

function runTriggerEval(claude, extraArguments) {
  return spawnSync("node", [TRIGGER_EVAL, "--plugin-dir", path.join(REPOSITORY_ROOT, "plugins/laminar"), "--out", `${claude}.out`, "--claude", claude, ...extraArguments], { encoding: "utf8" });
}

test("should pass the case when its expected skill starts", () => {
  // given
  const claude = createFakeClaude("right-start", ["laminar:review"]);

  // when
  const run = runTriggerEval(claude, ["--cases", String(findCaseNumber("review"))]);

  // then
  assert.match(run.stdout, /1 of 1 sessions passed, \$0\.50: PASSED/);
  assert.equal(run.status, 0);
});

test("should report a miss when no skill of the plugin starts", () => {
  // given
  const claude = createFakeClaude("other-plugin", ["code-review"]);

  // when
  const run = runTriggerEval(claude, ["--cases", String(findCaseNumber("review"))]);

  // then
  assert.match(run.stdout, /^missed: run 1/m);
  assert.equal(run.status, 1);
});

test("should pass the case with a note when another skill starts after the expected one", () => {
  // given
  const claude = createFakeClaude("later-guide", ["laminar:review", "laminar:abstraction-guide"]);

  // when
  const run = runTriggerEval(claude, ["--cases", String(findCaseNumber("review"))]);

  // then
  assert.match(run.stdout, /^note: run 1, case \d+, started later \[abstraction-guide\]$/m);
  assert.equal(run.status, 0);
});

test("should report a wrong start when the expected skill starts only after another one", () => {
  // given
  const claude = createFakeClaude("late-review", ["laminar:abstraction-guide", "laminar:review"]);

  // when
  const run = runTriggerEval(claude, ["--cases", String(findCaseNumber("review"))]);

  // then
  assert.match(run.stdout, /^wrong start: run 1/m);
});

test("should report a wrong start when a skill starts on a request that no skill takes", () => {
  // given
  const claude = createFakeClaude("needless-start", ["laminar:review"]);

  // when
  const run = runTriggerEval(claude, ["--cases", String(findCaseNumber(null))]);

  // then
  assert.match(run.stdout, /^wrong start: run 1/m);
});

test("should start the session on a pushed branch with a change when it builds the start folder", () => {
  // given
  const claude = createFakeClaude("shop", ["laminar:review"]);
  const readGit = (...gitArguments) => execFileSync("git", gitArguments, { cwd: path.join(`${claude}.out`, "shop/start"), encoding: "utf8" }).trim();

  // when
  runTriggerEval(claude, ["--cases", String(findCaseNumber("review"))]);

  // then
  assert.equal(readGit("rev-parse", "HEAD"), readGit("rev-parse", "@{upstream}"));
  assert.equal(readGit("diff", "--name-only", "origin/HEAD...HEAD"), "src/orders/OrderService.java");
  assert.equal(readGit("status", "--porcelain"), "");
});

test("should start no second session when the case has finished before", () => {
  // given
  const claude = createFakeClaude("resumed", ["laminar:review"]);
  const caseArguments = ["--cases", String(findCaseNumber("review"))];
  runTriggerEval(claude, caseArguments);

  // when
  const run = runTriggerEval(claude, caseArguments);

  // then
  assert.match(run.stdout, /1 of 1 sessions passed/);
  assert.equal(countSessions(claude), 1);
});

test("should start no further session when the round reaches its dollars", () => {
  // given
  const claude = createFakeClaude("spent", ["laminar:review"]);

  // when
  const run = runTriggerEval(claude, ["--cases", String(findCaseNumber("review")), "--repeats", "3", "--round-dollars", "1"]);

  // then
  assert.equal(run.status, 2);
  assert.equal(countSessions(claude), 2);
});

test("should start no session when only the estimate is asked", () => {
  // when
  const run = spawnSync("node", [TRIGGER_EVAL, "--estimate-only"], { encoding: "utf8" });

  // then
  assert.match(run.stdout, new RegExp(`^ESTIMATE  ${CASES.length} sessions, about \\$`));
  assert.equal(run.status, 0);
});
