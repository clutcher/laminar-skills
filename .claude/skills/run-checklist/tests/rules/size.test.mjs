import test from "node:test";
import assert from "node:assert/strict";
import { FixtureRepository } from "./support/FixtureRepository.mjs";

const JUDGE_BODY_PATH = "plugins/laminar/agents/review/simplicity/judge-class.md";
const SKILL_PATH = "plugins/laminar/skills/code-style/SKILL.md";
const REFERENCE_PATH = "plugins/laminar/skills/code-style/references/naming.md";
const CONVENTIONS_PATH = "plugins/laminar/skills/code-style/conventions/java.md";
const RULE_LINE = "- Prediction Failure: a name that predicts behavior the code does not have forces model revision after reading.\n";

function judgeBodyOfBytes(bodyBytes) {
  return `---\nname: review-judge-simplicity-class\nmodel: sonnet\n---\n${RULE_LINE.repeat(Math.ceil(bodyBytes / RULE_LINE.length))}`;
}

function referenceFile(sectionCount, { withContents }) {
  const contentsLines = withContents ? ["Contents: 1. Verbs · 2. Nouns", ""] : [];
  const sectionLines = Array.from({ length: sectionCount }, (_, index) => `## ${index + 1}. Section\n\n${RULE_LINE}`);
  return ["# Naming", "", ...contentsLines, ...sectionLines].join("\n");
}

test("should report nothing when every file stays inside its limits", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile(JUDGE_BODY_PATH, judgeBodyOfBytes(20000))
    .writeFile(SKILL_PATH, "# Code style\n".repeat(99))
    .writeFile(REFERENCE_PATH, referenceFile(3, { withContents: true }))
    .writeFile(CONVENTIONS_PATH, "# Java\n\nWrite records for values.\n");
  context.after(() => repository.remove());

  // when
  const result = repository.check("size");

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should report a defect for each file that grows past its limit", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile(JUDGE_BODY_PATH, judgeBodyOfBytes(50000))
    .writeFile(SKILL_PATH, "# Code style\n".repeat(100))
    .writeFile(REFERENCE_PATH, referenceFile(3, { withContents: false }))
    .writeFile(CONVENTIONS_PATH, `# Java\n\n${RULE_LINE.repeat(90)}`);
  context.after(() => repository.remove());

  // when
  const result = repository.check("size");

  // then
  assert.deepEqual(result.places, [
    `${JUDGE_BODY_PATH} agent-body-too-large`,
    `${SKILL_PATH} skill-file-too-long`,
    `${REFERENCE_PATH} reference-file-without-contents`,
    `${CONVENTIONS_PATH} conventions-file-too-large`,
  ]);
  assert.equal(result.exitCode, 1);
});

test("should report a defect when a short skill file holds sections and no Contents line", (context) => {
  // given
  const conventionCheckSkillPath = "plugins/laminar/skills/check-conventions/SKILL.md";
  const repository = new FixtureRepository()
    .writeFile(SKILL_PATH, ["# Code style", "", "Contents: 1. Scope · 2. Order", "", "## 1. Scope", "", "## 2. Order", ""].join("\n"))
    .writeFile(conventionCheckSkillPath, ["# Check conventions", "", "## 1. The target", "", "## 2. The rules", ""].join("\n"));
  context.after(() => repository.remove());

  // when
  const result = repository.check("size");

  // then
  assert.deepEqual(result.places, [`${conventionCheckSkillPath} skill-file-without-contents`]);
  assert.equal(result.exitCode, 1);
});

test("should accept a reference file at the reference line limit and report one a line over it", (context) => {
  // given
  const fullPath = "plugins/laminar/skills/code-style/references/naming.md";
  const longPath = "plugins/laminar/skills/code-style/references/tests.md";
  const bodyLines = (count) => ["# Naming", "", ...Array.from({ length: count - 2 }, () => "Write a name that says what it returns.")].join("\n");
  const repository = new FixtureRepository()
    .writeFile(fullPath, bodyLines(150))
    .writeFile(longPath, bodyLines(151));
  context.after(() => repository.remove());

  // when
  const result = repository.check("size");

  // then
  assert.deepEqual(result.places, [`${longPath} reference-file-too-long`]);
  assert.equal(result.exitCode, 1);
});
