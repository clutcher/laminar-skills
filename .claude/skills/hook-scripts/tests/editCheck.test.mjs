import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FixtureRepository } from "../../run-checklist/tests/rules/support/FixtureRepository.mjs";
import { BOOK_QUOTE, CLASS_JUDGE_PATH, JUDGE_SECTIONS, METHOD_JUDGE_PATH, RULED_SENTENCES_PATH, RULED_SENTENCES_TEXT, judgeBodyOf } from "../../run-checklist/tests/rules/support/JudgeBodyFixture.mjs";
import { writeVocabularyFixture } from "../../run-checklist/tests/rules/support/VocabularyFixture.mjs";

const EDIT_CHECK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../scripts/editCheck.mjs");
const REFERENCE_PATH = "plugins/laminar/skills/code-style/references/tests.md";

function repositoryWithTheRules() {
  const repository = writeVocabularyFixture(new FixtureRepository())
    .writeFile(RULED_SENTENCES_PATH, RULED_SENTENCES_TEXT)
    .writeFile(CLASS_JUDGE_PATH, judgeBodyOf());

  return repository.writeSettingsIntoTheRepository();
}

function runEditCheck(repository, relativePath, toolName = "Edit", editFields = {}) {
  const hookInput = { tool_name: toolName, cwd: repository.repositoryRoot, tool_input: { file_path: path.join(repository.repositoryRoot, relativePath), ...editFields } };
  const result = spawnSync(process.execPath, [EDIT_CHECK], { input: JSON.stringify(hookInput), env: repository.environment, encoding: "utf8" });

  return result.stdout.trim() === "" ? null : JSON.parse(result.stdout);
}

const BODY_WITH_A_DEFECT_OF_EACH_CLASS = judgeBodyOf({
  ...JUDGE_SECTIONS,
  whatYouJudge: [
    "## What you judge",
    "",
    "You judge 1 method, as .workspace/notes.md and Ch8 S8.2 say, at the level of detail of its caller.",
    "This judge reads each construct and reports a working-memory overload under better abstraction levels",
    "on a line that continues the paragraph.",
    "",
  ],
  words: ["### Words", "", "Where a rule uses 1 of these words, read it only in this sense.", "", `- Gizmo: "${BOOK_QUOTE}"`, "- Part: \"An operation that belongs to what the boundary name describes is a part of the whole.\"", ""],
  principles: ["### Principles", "", "- Prediction Failure: a method \"guards every change of its own state\" with `orderTotal`.", ""],
  derivedPatterns: ["### Derived patterns", "", "- Unnamed Part Failure: a mapper that maps 1 request is a part.", ""],
  reviewConventions: ["### Notes", "", "- A note.", ""],
  whenToReport: [],
  output: ["## Output", "", "Return the list.", ""],
});

test("should block an edit of a shipped body with a planted defect of each blocking class and list every defect", (context) => {
  // given
  const repository = repositoryWithTheRules().writeFile(METHOD_JUDGE_PATH, BODY_WITH_A_DEFECT_OF_EACH_CLASS);
  context.after(() => repository.remove());

  // when
  const output = runEditCheck(repository, METHOD_JUDGE_PATH);

  // then
  const blockedClasses = new Set(output.reason.split("\n").slice(1).map((line) => line.split("  ")[1]));
  assert.equal(output.decision, "block");
  assert.deepEqual([...blockedClasses].sort(), [
    "bare-construct",
    "bare-level",
    "book-quote-not-in-manuscript",
    "code-span-in-a-rules-entry",
    "derived-entry-without-its-rule",
    "forbidden-reference",
    "glossary-retired-wording",
    "hard-wrapped-paragraph",
    "judge-headings-out-of-form",
    "level-of-detail",
    "mechanism-spelling",
    "numbered-book-citation",
    "ruled-sentence-missing",
    "rules-entry-without-a-book-quote",
    "rules-subsections-out-of-order",
    "words-entry-not-in-the-book",
    "words-entry-read-differently",
    "words-entry-unknown-word",
  ]);
  assert.match(output.reason, new RegExp(`^${METHOD_JUDGE_PATH}:10  forbidden-reference`, "m"));
});

test("should say nothing on a clean edit of a shipped file", (context) => {
  // given
  const repository = repositoryWithTheRules().writeFile(REFERENCE_PATH, "# Tests\n\nWrite 1 test per behavior, and replace a database with a substitute only past the entry boundary.\n");
  context.after(() => repository.remove());

  // when
  const output = runEditCheck(repository, REFERENCE_PATH, "Write");

  // then
  assert.equal(output, null);
});

test("should pass an advisory of a new file as context and not block", (context) => {
  // given
  const repository = repositoryWithTheRules().writeFile(REFERENCE_PATH, "# Tests\n\nA test should utilize 1 substitute.\n");
  context.after(() => repository.remove());

  // when
  const output = runEditCheck(repository, REFERENCE_PATH, "Write");

  // then
  assert.equal(output.decision, undefined);
  assert.equal(output.hookSpecificOutput.hookEventName, "PostToolUse");
  assert.match(output.hookSpecificOutput.additionalContext, /tests\.md:3 {2}plain-word {2}"utilize": write use/);
});

test("should say nothing on a file that is not shipped", (context) => {
  // given
  const repository = repositoryWithTheRules().writeFile("notes/plan.md", "The plan holds .workspace/notes.md and Ch8 S8.2.\n");
  context.after(() => repository.remove());

  // when
  const output = runEditCheck(repository, "notes/plan.md", "Write");

  // then
  assert.equal(output, null);
});

test("should say nothing on a file under .workspace", (context) => {
  // given
  const repository = repositoryWithTheRules().writeFile(".workspace/reports/step.md", `The level of detail of ${["", "home", "someone"].join("/")}/notes.\n`);
  context.after(() => repository.remove());

  // when
  const output = runEditCheck(repository, ".workspace/reports/step.md");

  // then
  assert.equal(output, null);
});

test("should say nothing on a tool call that edits no file", (context) => {
  // given
  const repository = repositoryWithTheRules().writeFile(METHOD_JUDGE_PATH, BODY_WITH_A_DEFECT_OF_EACH_CLASS);
  context.after(() => repository.remove());

  // when
  const output = runEditCheck(repository, METHOD_JUDGE_PATH, "Read");

  // then
  assert.equal(output, null);
});

const REFERENCE_WITH_AN_ADVISORY = "# Tests\n\nWrite 1 test per behavior.\n\nA test should utilize 1 substitute.\n";

function committedReferenceRepository(context, configChange = (config) => config) {
  const repository = repositoryWithTheRules().writeConfig(configChange).writeFile(REFERENCE_PATH, REFERENCE_WITH_AN_ADVISORY).stage([REFERENCE_PATH]).commit();
  repository.writeSettingsIntoTheRepository();
  context.after(() => repository.remove());
  return repository;
}

test("should leave out an advisory on a line the edit did not change", (context) => {
  // given
  const repository = committedReferenceRepository(context);

  // when
  const output = runEditCheck(repository, REFERENCE_PATH, "Edit", { old_string: "Write 1 test", new_string: "Write 1 test per behavior." });

  // then
  assert.equal(output, null);
});

test("should pass an advisory on a line that a MultiEdit changed", (context) => {
  // given
  const repository = committedReferenceRepository(context);

  // when
  const output = runEditCheck(repository, REFERENCE_PATH, "MultiEdit", { edits: [{ old_string: "x", new_string: "# Tests" }, { old_string: "y", new_string: "should utilize 1 substitute" }] });

  // then
  assert.match(output.hookSpecificOutput.additionalContext, /tests\.md:5 {2}plain-word {2}"utilize": write use/);
});

test("should compare a Write with the committed text and pass only the advisories of changed lines", (context) => {
  // given
  const repository = committedReferenceRepository(context);
  repository.writeFile(REFERENCE_PATH, `${REFERENCE_WITH_AN_ADVISORY}\nThe report should demonstrate the result.\n`);

  // when
  const output = runEditCheck(repository, REFERENCE_PATH, "Write");

  // then
  const advisoryLines = output.hookSpecificOutput.additionalContext.split("\n").slice(1);
  assert.deepEqual(advisoryLines.map((line) => line.split("  ")[0]), [`${REFERENCE_PATH}:7`, `${REFERENCE_PATH}:7`]);
});

test("should pass every advisory of the file when the setting turns the changed-line filter off", (context) => {
  // given
  const repository = committedReferenceRepository(context, (config) => ({ ...config, hooks: { ...config.hooks, editCheck: { advisoriesOnChangedLinesOnly: false } } }));

  // when
  const output = runEditCheck(repository, REFERENCE_PATH, "Edit", { old_string: "Write 1 test", new_string: "Write 1 test per behavior." });

  // then
  assert.match(output.hookSpecificOutput.additionalContext, /tests\.md:5 {2}plain-word/);
});
