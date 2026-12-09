import test from "node:test";
import assert from "node:assert/strict";
import { FixtureRepository } from "./support/FixtureRepository.mjs";

const SKILL_PATH = "plugins/laminar/skills/review/SKILL.md";

const UNWRAPPED_SKILL = [
  "---",
  "name: review",
  "description: Reviews code for design quality.",
  "---",
  "",
  "# Laminar Code Review",
  "",
  "The review runs in 5 steps, and the session decides nothing but the target.",
  "",
  "- Prepare extracts the code graph.",
  "- Screen records the facts.",
  "",
  "| Step | Command |",
  "|---|---|",
  "| 1 | runReview.mjs extract |",
  "",
  "```bash",
  "node runReview.mjs extract",
  "node runReview.mjs prepare",
  "```",
  "",
  "> The book: a quoted block",
  "> that runs on 2 lines.",
  "",
].join("\n");

test("should report nothing when every paragraph stands on 1 line", (context) => {
  // given
  const repository = new FixtureRepository().writeFile(SKILL_PATH, UNWRAPPED_SKILL);
  context.after(() => repository.remove());

  // when
  const result = repository.check("hard-wrap");

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should report a defect when a paragraph is wrapped onto a second line", (context) => {
  // given
  const wrappedSkill = UNWRAPPED_SKILL.replace(
    "The review runs in 5 steps, and the session decides nothing but the target.",
    "The review runs in 5 steps, and the session\ndecides nothing but the target.",
  );
  const repository = new FixtureRepository().writeFile(SKILL_PATH, wrappedSkill);
  context.after(() => repository.remove());

  // when
  const result = repository.check("hard-wrap");

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH}:9 hard-wrapped-paragraph`]);
  assert.equal(result.exitCode, 1);
});

test("should report a defect when a paragraph of an eval README is wrapped onto a second line", (context) => {
  // given
  const evalReadmePath = "plugins/laminar/evals/design/README.md";
  const wrappedReadme = "# Design cases\n\nA case holds a task\nand its expected lines.\n";
  const repository = new FixtureRepository().writeFile(evalReadmePath, wrappedReadme);
  context.after(() => repository.remove());

  // when
  const result = repository.check("hard-wrap");

  // then
  assert.deepEqual(result.places, [`${evalReadmePath}:4 hard-wrapped-paragraph`]);
  assert.equal(result.exitCode, 1);
});

test("should report a defect when a list item is wrapped onto a second line", (context) => {
  // given
  const wrappedSkill = UNWRAPPED_SKILL.replace("- Screen records the facts.", "- Screen records the facts\n  that the judges read.");
  const repository = new FixtureRepository().writeFile(SKILL_PATH, wrappedSkill);
  context.after(() => repository.remove());

  // when
  const result = repository.check("hard-wrap");

  // then
  assert.deepEqual(result.items.map((item) => `${item.key} ${item.className} ${item.category}`), [`${SKILL_PATH}:12 wrapped-list-item DEFECT`]);
  assert.equal(result.exitCode, 1);
});

test("should report an advisory for a wrapped list item when the setting lowers its class to advisory", (context) => {
  // given
  const wrappedSkill = UNWRAPPED_SKILL.replace("- Prepare extracts the code graph.", "- Prepare extracts\nthe code graph.");
  const repository = new FixtureRepository()
    .writeFile(SKILL_PATH, wrappedSkill)
    .writeConfig((config) => ({ ...config, classes: { ...config.classes, "wrapped-list-item": "advisory" } }));
  context.after(() => repository.remove());

  // when
  const result = repository.check("hard-wrap");

  // then
  assert.deepEqual(result.items.map((item) => `${item.key} ${item.category}`), [`${SKILL_PATH}:11 ADVISORY`]);
  assert.equal(result.exitCode, 0);
});

test("should report a wrapped paragraph in the pull request template, the instructions file and the BMad output", (context) => {
  // given
  const wrapped = "# Title\n\nA paragraph that runs\non 2 lines.\n";
  const repository = new FixtureRepository()
    .writeFile(".github/pull_request_template.md", wrapped)
    .writeFile("AGENTS.md", wrapped)
    .writeFile("_bmad-output/initiative/ticket.md", wrapped);
  context.after(() => repository.remove());

  // when
  const result = repository.check("hard-wrap");

  // then
  assert.deepEqual(result.places, [
    ".github/pull_request_template.md:4 hard-wrapped-paragraph",
    "AGENTS.md:4 hard-wrapped-paragraph",
    "_bmad-output/initiative/ticket.md:4 hard-wrapped-paragraph",
  ]);
});
