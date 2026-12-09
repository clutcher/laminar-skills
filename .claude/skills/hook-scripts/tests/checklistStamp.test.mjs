import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FixtureRepository } from "../../run-checklist/tests/rules/support/FixtureRepository.mjs";

const COMMIT_GATE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../scripts/commitGate.mjs");
const SKILL_PATH = "plugins/laminar/skills/code-style/SKILL.md";
const WORKFLOW_PATH = "plugins/laminar/workflows/review.md";
const EVAL_CASE_PATH = "plugins/laminar/evals/review/boarding-pass/expected.md";
const SKILL_FRONTMATTER = "---\nname: code-style\ndescription: Gives the design directions of the book for any code that is written or changed.\n---\n";
const SKILL_TEXT = `${SKILL_FRONTMATTER}# Code style\n\nName each method for what it returns.\n`;
const EDITED_SKILL_TEXT = `${SKILL_FRONTMATTER}# Code style\n\nName each method for what it returns, and start it with a verb.\n`;
const WORKFLOW_TEXT = "# Review\n\nThe review runs in 5 steps.\n";
const EDITED_WORKFLOW_TEXT = "# Review\n\nThe review runs in 6 steps.\n";
const COMMIT_COMMAND = "git commit -m 'fix(review): name the step'";
const CHECKLIST_REFUSAL = "commit refused: checklist-stamp: run node .claude/skills/run-checklist/scripts/checklist.mjs and read its output";

function committedShippedRepository(context) {
  const repository = new FixtureRepository()
    .writeBook()
    .writeExcludedFiles(["review-prompt.md"])
    .writeClientWords(["Northwind"])
    .writeFile(SKILL_PATH, SKILL_TEXT)
    .writeFile(WORKFLOW_PATH, WORKFLOW_TEXT)
    .writeFile(EVAL_CASE_PATH, "# Expected\n\nA finding on the boarding pass.\n")
    .stage([SKILL_PATH, WORKFLOW_PATH, EVAL_CASE_PATH])
    .commit();
  repository.writeSettingsIntoTheRepository();
  context.after(() => repository.remove());

  return repository;
}

function runCommitGate(repository) {
  const hookInput = { session_id: "s1", cwd: repository.repositoryRoot, hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command: COMMIT_COMMAND } };
  const result = spawnSync(process.execPath, [COMMIT_GATE], { input: JSON.stringify(hookInput), env: repository.environment, encoding: "utf8" });
  const output = result.stdout.trim() ? JSON.parse(result.stdout).hookSpecificOutput : null;

  return { decision: output?.permissionDecision ?? "none", reason: output?.permissionDecisionReason ?? "" };
}

test("should deny the commit of a shipped skill when no checklist stamp exists", (context) => {
  // given
  const repository = committedShippedRepository(context).writeFile(SKILL_PATH, EDITED_SKILL_TEXT).stage([SKILL_PATH]);

  // when
  const gate = runCommitGate(repository);

  // then
  assert.deepEqual(gate, { decision: "deny", reason: `${CHECKLIST_REFUSAL} (no stamp)` });
});

test("should deny the commit of a shipped skill when the skill changed after the checklist stamp", (context) => {
  // given
  const repository = committedShippedRepository(context).writeFile(SKILL_PATH, EDITED_SKILL_TEXT);
  repository.writeChecklistStamp();
  repository.writeFile(SKILL_PATH, `${EDITED_SKILL_TEXT}\nKeep a plain loop where a stream gives no clear gain.\n`).stage([SKILL_PATH]);

  // when
  const gate = runCommitGate(repository);

  // then
  assert.deepEqual(gate, { decision: "deny", reason: `${CHECKLIST_REFUSAL} (the stamp is older than the change of ${SKILL_PATH})` });
});

test("should allow the commit of a shipped skill when the checklist stamp matches the working tree", (context) => {
  // given
  const repository = committedShippedRepository(context).writeFile(SKILL_PATH, EDITED_SKILL_TEXT).stage([SKILL_PATH]);
  repository.writeChecklistStamp();

  // when
  const gate = runCommitGate(repository);

  // then
  assert.deepEqual(gate, { decision: "none", reason: "" });
});

test("should allow the commit of an eval case without a checklist stamp when no gated path is staged", (context) => {
  // given
  const repository = committedShippedRepository(context)
    .writeFile(EVAL_CASE_PATH, "# Expected\n\nA finding on the boarding pass, at any confidence.\n")
    .stage([EVAL_CASE_PATH]);

  // when
  const gate = runCommitGate(repository);

  // then
  assert.deepEqual(gate, { decision: "none", reason: "" });
});

test("should allow the second commit of a split change when the checklist stamp covered both files", (context) => {
  // given
  const repository = committedShippedRepository(context).writeFile(SKILL_PATH, EDITED_SKILL_TEXT).writeFile(WORKFLOW_PATH, EDITED_WORKFLOW_TEXT);
  repository.writeChecklistStamp();
  repository.stage([SKILL_PATH]).commit().stage([WORKFLOW_PATH]);

  // when
  const gate = runCommitGate(repository);

  // then
  assert.deepEqual(gate, { decision: "none", reason: "" });
});

test("should deny the commit when a stamped file was reverted after the checklist stamp", (context) => {
  // given
  const repository = committedShippedRepository(context).writeFile(SKILL_PATH, EDITED_SKILL_TEXT).writeFile(WORKFLOW_PATH, EDITED_WORKFLOW_TEXT);
  repository.writeChecklistStamp();
  repository.writeFile(SKILL_PATH, SKILL_TEXT).stage([WORKFLOW_PATH]);

  // when
  const gate = runCommitGate(repository);

  // then
  assert.deepEqual(gate, { decision: "deny", reason: `${CHECKLIST_REFUSAL} (the stamp is older than the change of ${SKILL_PATH})` });
});

test("should deny the commit of the readme when no checklist stamp exists", (context) => {
  // given
  const repository = committedShippedRepository(context).writeFile("README.md", "# Laminar\n\nThe review runs in 5 steps.\n").stage(["README.md"]);

  // when
  const gate = runCommitGate(repository);

  // then
  assert.deepEqual(gate, { decision: "deny", reason: `${CHECKLIST_REFUSAL} (no stamp)` });
});

const COPILOT_MANIFEST_PATH = "plugins/laminar/plugin.json";
const COPILOT_MANIFEST_TEXT = `${JSON.stringify({ name: "laminar", version: "0.71.1", description: "Code review and code style by the book.", extensions: { "com.github.copilot": {} } }, null, 2)}\n`;

function committedReleasedRepository(context) {
  return committedShippedRepository(context)
    .writeFile("plugins/laminar/.claude-plugin/plugin.json", `${JSON.stringify({ name: "laminar", version: "0.71.1" })}\n`)
    .writeFile(".claude-plugin/marketplace.json", `${JSON.stringify({ name: "laminar-skills", plugins: [{ name: "laminar", version: "0.71.1", source: "./plugins/laminar" }] })}\n`)
    .stage(["plugins/laminar/.claude-plugin/plugin.json", ".claude-plugin/marketplace.json"])
    .commit();
}

test("should deny the commit of the Copilot manifest when no checklist stamp exists", (context) => {
  // given
  const repository = committedReleasedRepository(context).writeFile(COPILOT_MANIFEST_PATH, COPILOT_MANIFEST_TEXT).stage([COPILOT_MANIFEST_PATH]);

  // when
  const gate = runCommitGate(repository);

  // then
  assert.deepEqual(gate, { decision: "deny", reason: `${CHECKLIST_REFUSAL} (no stamp)` });
});

test("should deny the commit of the Copilot manifest when it changed after the checklist stamp", (context) => {
  // given
  const repository = committedReleasedRepository(context).writeFile(COPILOT_MANIFEST_PATH, COPILOT_MANIFEST_TEXT);
  repository.writeChecklistStamp();
  repository.writeFile(COPILOT_MANIFEST_PATH, COPILOT_MANIFEST_TEXT.replace("Code review", "The review")).stage([COPILOT_MANIFEST_PATH]);

  // when
  const gate = runCommitGate(repository);

  // then
  assert.deepEqual(gate, { decision: "deny", reason: `${CHECKLIST_REFUSAL} (the stamp is older than the change of ${COPILOT_MANIFEST_PATH})` });
});

test("should deny the commit of a guard script and of AGENTS.md when no checklist stamp exists", (context) => {
  // given
  const guardPath = ".claude/skills/hook-scripts/scripts/bashCommandGuard.mjs";
  const repository = committedShippedRepository(context).writeFile(guardPath, "process.exit(0);\n").writeFile("AGENTS.md", "# Rules\n").stage([guardPath]);

  // when
  const guardGate = runCommitGate(repository);
  const rulesGate = runCommitGate(repository.stage(["AGENTS.md"]));

  // then
  assert.deepEqual(guardGate, { decision: "deny", reason: `${CHECKLIST_REFUSAL} (no stamp)` });
  assert.deepEqual(rulesGate, { decision: "deny", reason: `${CHECKLIST_REFUSAL} (no stamp)` });
});

test("should allow the commit of AGENTS.md after a clean checklist and deny it when AGENTS.md changed after the stamp", (context) => {
  // given
  const repository = committedShippedRepository(context).writeFile("AGENTS.md", "# Rules\n").stage(["AGENTS.md"]);
  repository.writeChecklistStamp();

  // when
  const stampedGate = runCommitGate(repository);
  repository.writeFile("AGENTS.md", "# Rules\n\nA later line.\n").stage(["AGENTS.md"]);
  const changedGate = runCommitGate(repository);

  // then
  assert.deepEqual(stampedGate, { decision: "none", reason: "" });
  assert.deepEqual(changedGate, { decision: "deny", reason: `${CHECKLIST_REFUSAL} (the stamp is older than the change of AGENTS.md)` });
});

const BOOK_SKIPS = [{ check: "quotes", reason: "the book was not found: no book root set (book.root in .claude/maintainer-settings.local.json)" }];
const QUOTED_SKILL_TEXT = `${SKILL_FRONTMATTER}# Code style\n\nName each method for what it returns.\n\nThe book: "A boundary that hides its state controls every transition into it".\n`;

test("should deny the commit of a new book quote when the stamp records the quote check as skipped for the book", (context) => {
  // given
  const repository = committedShippedRepository(context).writeFile(SKILL_PATH, QUOTED_SKILL_TEXT).stage([SKILL_PATH]);
  repository.writeChecklistStamp(BOOK_SKIPS);

  // when
  const gate = runCommitGate(repository);

  // then
  assert.deepEqual(gate, {
    decision: "deny",
    reason: `commit refused: checklist-stamp: the stamp records SKIPPED quotes because the book was not found, and the staged change adds or edits a book quote at ${SKILL_PATH}:9; a person with the book must run node .claude/skills/run-checklist/scripts/checklist.mjs and read its output`,
  });
});

test("should allow the commit of a change with no book quote when the stamp records the quote check as skipped for the book", (context) => {
  // given
  const repository = committedShippedRepository(context).writeFile(SKILL_PATH, EDITED_SKILL_TEXT).stage([SKILL_PATH]);
  repository.writeChecklistStamp(BOOK_SKIPS);

  // when
  const gate = runCommitGate(repository);

  // then
  assert.deepEqual(gate, { decision: "none", reason: "" });
});

test("should allow the commit of a new book quote when the stamp records no skipped check", (context) => {
  // given
  const repository = committedShippedRepository(context).writeFile(SKILL_PATH, QUOTED_SKILL_TEXT).stage([SKILL_PATH]);
  repository.writeChecklistStamp();

  // when
  const gate = runCommitGate(repository);

  // then
  assert.deepEqual(gate, { decision: "none", reason: "" });
});
