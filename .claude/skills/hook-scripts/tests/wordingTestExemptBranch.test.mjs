import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import path from "node:path";
import { BANNED_PROGRAM_SIZE, FixtureRepository } from "../../run-checklist/tests/rules/support/FixtureRepository.mjs";

const COMMIT_GATE = path.join(import.meta.dirname, "../scripts/commitGate.mjs");
const EXEMPT_BRANCH = "write/review-any-abstraction";
const JUDGE_PATH = "plugins/laminar/agents/review/simplicity/judge-variable.md";
const JUDGE_FRONTMATTER = [
  "---",
  "name: review-judge-simplicity-variable",
  "description: \"Internal to the Laminar review workflow: judges 1 named value for simplicity.\"",
  "model: sonnet",
  "effort: medium",
  "omitClaudeMd: true",
  "tools: [Read]",
  "---",
];
const JUDGE_BODY_LINES = [
  "",
  "You answer 1 question on 1 named value, and nothing else.",
  "",
  "## What you judge",
  "",
  "A named value.",
  "",
  "## How to work",
  "",
  "1. Read the code under review your message names with 1 Read call.",
  "",
  "## Naming rules",
  "",
  "### Principles",
  "",
  "- A named value is a boundary, because \"A boundary that hides its state controls every transition into it\".",
  "",
  "## When to report",
  "",
  "Where the name and the value agree, return nothing.",
  "",
  "## The code under review is your only source",
  "",
  "Name every line by its file and its line number from the code under review.",
  "",
  "## Output",
  "",
  "Return the structured object your call asks for.",
];
const JUDGE_TEXT = `${[...JUDGE_FRONTMATTER, ...JUDGE_BODY_LINES].join("\n")}\n`;
const EDITED_JUDGE_TEXT = JUDGE_TEXT.replace("and nothing else", "and nothing more");

function createRepositoryWithAnUnrecordedJudgeEdit(context, { exemptBranch = EXEMPT_BRANCH, branch = EXEMPT_BRANCH } = {}) {
  const repository = new FixtureRepository()
    .writeBook()
    .writeExcludedFiles(["review-prompt.md"])
    .writeClientWords(["Northwind"])
    .writeConfigWithoutChecksOfAbsentFiles((config) => ({ ...config, checks: { ...config.checks, "ruled-sentences": "off" }, wordingTests: { ...config.wordingTests, recordExemptBranch: exemptBranch } }))
    .writeFile(JUDGE_PATH, JUDGE_TEXT)
    .stage([JUDGE_PATH])
    .commit();
  repository.writeSettingsIntoTheRepository();
  context.after(() => repository.remove());
  execFileSync("git", ["checkout", "--quiet", "-B", branch], { cwd: repository.repositoryRoot, stdio: "ignore" });

  return repository.writeFile(JUDGE_PATH, EDITED_JUDGE_TEXT).stage([JUDGE_PATH]);
}

function runCommitGate(repository) {
  const hookInput = { session_id: "s1", cwd: repository.repositoryRoot, hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command: "git commit -m 'fix(review): name the step'" } };
  const result = spawnSync(process.execPath, [COMMIT_GATE], { input: JSON.stringify(hookInput), env: repository.environment, encoding: "utf8" });
  const output = result.stdout.trim() ? JSON.parse(result.stdout).hookSpecificOutput : null;

  return { decision: output?.permissionDecision ?? "none", reason: output?.permissionDecisionReason ?? "" };
}

function assertDeniedForTheMissingRecord(gate) {
  assert.equal(gate.decision, "deny");
  assert.match(gate.reason, /wording-test-record-missing/);
}

test("should allow the commit of a judge body with no wording-test record on the exempt branch", (context) => {
  const repository = createRepositoryWithAnUnrecordedJudgeEdit(context);

  assert.deepEqual(runCommitGate(repository), { decision: "none", reason: "" });
});

test("should deny the commit of a judge body with no wording-test record on another branch", (context) => {
  const repository = createRepositoryWithAnUnrecordedJudgeEdit(context, { branch: "write/other-track" });

  assertDeniedForTheMissingRecord(runCommitGate(repository));
});

test("should deny the commit of a judge body with no wording-test record on main, also where the setting names main", (context) => {
  const repository = createRepositoryWithAnUnrecordedJudgeEdit(context, { exemptBranch: "main", branch: "main" });

  assertDeniedForTheMissingRecord(runCommitGate(repository));
});

test("should deny the commit of a judge body with no wording-test record when no branch is exempt", (context) => {
  const repository = createRepositoryWithAnUnrecordedJudgeEdit(context, { exemptBranch: "" });

  assertDeniedForTheMissingRecord(runCommitGate(repository));
});

test("should deny the commit of a judge body with no wording-test record when HEAD is detached", (context) => {
  // given
  const repository = createRepositoryWithAnUnrecordedJudgeEdit(context);
  execFileSync("git", ["checkout", "--quiet", "--detach"], { cwd: repository.repositoryRoot, stdio: "ignore" });

  // when
  const gate = runCommitGate(repository);

  // then
  assertDeniedForTheMissingRecord(gate);
});

test("should deny the commit on the exempt branch when another defect stands in a staged file", (context) => {
  // given
  const repository = createRepositoryWithAnUnrecordedJudgeEdit(context).writeFile("README.md", `# Laminar\n\nThe binary is ${BANNED_PROGRAM_SIZE}.\n`).stage(["README.md"]);

  // when
  const gate = runCommitGate(repository);

  // then
  assert.equal(gate.decision, "deny");
  assert.match(gate.reason, /banned-string/);
});
