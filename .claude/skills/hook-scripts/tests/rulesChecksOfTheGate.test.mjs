import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { BANNED_PROGRAM_SIZE, FixtureRepository } from "../../run-checklist/tests/rules/support/FixtureRepository.mjs";

const COMMIT_GATE = path.join(import.meta.dirname, "../scripts/commitGate.mjs");
const SKILL_PATH = "plugins/laminar/skills/code-style/SKILL.md";
const SKILL_FRONTMATTER = "---\nname: code-style\ndescription: Gives the design directions of the book for any code that is written or changed.\n---\n";
const SKILL_TEXT = `${SKILL_FRONTMATTER}# Code style\n\nName each method for what it returns.\n`;
const EDITED_SKILL_TEXT = `${SKILL_FRONTMATTER}# Code style\n\nName each method for what it returns, and start it with a verb.\n`;
const QUOTED_SKILL_TEXT = `${SKILL_TEXT}\nThe book: "A boundary that hides its state controls every transition into it".\n`;
const DEFECTIVE_README = `# Laminar\n\nThe binary is ${BANNED_PROGRAM_SIZE}.\n`;

function createRepositoryWithACommittedSkill(context) {
  const repository = new FixtureRepository()
    .writeConfigWithoutChecksOfAbsentFiles()
    .writeExcludedFiles(["review-prompt.md"])
    .writeClientWords(["Northwind"])
    .writeFile(SKILL_PATH, SKILL_TEXT)
    .writeFile("README.md", "# Laminar\n")
    .stage([SKILL_PATH, "README.md"])
    .commit();
  repository.writeSettingsIntoTheRepository();
  context.after(() => repository.remove());

  return repository;
}

function runCommitGate(repository) {
  const hookInput = { session_id: "s1", cwd: repository.repositoryRoot, hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command: "git commit -m 'fix(review): name the step'" } };
  const result = spawnSync(process.execPath, [COMMIT_GATE], { input: JSON.stringify(hookInput), env: repository.environment, encoding: "utf8" });
  const output = result.stdout.trim() ? JSON.parse(result.stdout).hookSpecificOutput : null;

  return { decision: output?.permissionDecision ?? "none", reason: output?.permissionDecisionReason ?? "" };
}

test("should allow the commit of a shipped skill with no checklist stamp when the rules checks over all files are clean", (context) => {
  // given
  const repository = createRepositoryWithACommittedSkill(context).writeBook().writeFile(SKILL_PATH, EDITED_SKILL_TEXT).stage([SKILL_PATH]);

  // when
  const gate = runCommitGate(repository);

  // then
  assert.deepEqual(gate, { decision: "none", reason: "" });
});

test("should deny the commit when a file that is not staged holds a defect", (context) => {
  // given
  const repository = createRepositoryWithACommittedSkill(context).writeBook().writeFile(SKILL_PATH, EDITED_SKILL_TEXT).stage([SKILL_PATH]);
  repository.writeFile("README.md", DEFECTIVE_README);

  // when
  const gate = runCommitGate(repository);

  // then
  assert.equal(gate.decision, "deny");
  assert.match(gate.reason, /^commit refused: 1 defect\(s\) in the files of the working tree, staged or not\nREADME\.md:3 {2}banned-string {2}/);
});

test("should deny the commit when the staged file holds a defect that the working tree no longer holds", (context) => {
  // given
  const repository = createRepositoryWithACommittedSkill(context).writeBook().writeFile("README.md", DEFECTIVE_README).stage(["README.md"]);
  repository.writeFile("README.md", "# Laminar\n");

  // when
  const gate = runCommitGate(repository);

  // then
  assert.equal(gate.decision, "deny");
  assert.match(gate.reason, /^commit refused: 1 defect\(s\) in the staged files\nREADME\.md:3 {2}banned-string {2}/);
});

test("should deny the commit when a rules check over all files skipped for another reason than the book", (context) => {
  // given
  const repository = createRepositoryWithACommittedSkill(context).writeBook();
  repository.writeConfigWithoutChecksOfAbsentFiles((config) => ({ ...config, checks: { ...config.checks, "vocabulary-consistency": "defect" } })).writeSettingsIntoTheRepository();
  repository.writeFile(SKILL_PATH, EDITED_SKILL_TEXT).stage([SKILL_PATH]);

  // when
  const gate = runCommitGate(repository);

  // then
  assert.equal(gate.decision, "deny");
  assert.match(gate.reason, /^commit refused: 1 rules check\(s\) over all files did not run\nSKIPPED {2}vocabulary-consistency: /);
});

test("should deny the commit of a new book quote when the quote check skipped because the book was not found", (context) => {
  // given
  const repository = createRepositoryWithACommittedSkill(context).writeFile(SKILL_PATH, QUOTED_SKILL_TEXT).stage([SKILL_PATH]);

  // when
  const gate = runCommitGate(repository);

  // then
  assert.equal(gate.decision, "deny");
  assert.match(gate.reason, /^commit refused: the rules checks SKIPPED .*quotes.* because the book was not found, and the staged change adds or edits a book quote at plugins\/laminar\/skills\/code-style\/SKILL\.md:9; a person with the book must run /);
});

test("should allow the commit of a change with no book quote when the quote check skipped because the book was not found", (context) => {
  // given
  const repository = createRepositoryWithACommittedSkill(context).writeFile(SKILL_PATH, EDITED_SKILL_TEXT).stage([SKILL_PATH]);

  // when
  const gate = runCommitGate(repository);

  // then
  assert.deepEqual(gate, { decision: "none", reason: "" });
});
