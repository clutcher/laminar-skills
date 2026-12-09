import test from "node:test";
import assert from "node:assert/strict";
import { FixtureRepository } from "./support/FixtureRepository.mjs";

const SKILL_PATH = "plugins/laminar/skills/review/SKILL.md";

test("should report nothing when only a changed shipped file is staged", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeExcludedFiles(["README.md", "private-notes.md"])
    .writeFile(SKILL_PATH, "# Review\n")
    .stage([SKILL_PATH])
    .commit()
    .writeFile(SKILL_PATH, "# Review\n\nRun the 5 steps.\n")
    .stage([SKILL_PATH]);
  context.after(() => repository.remove());

  // when
  const result = repository.check("staged-private", ["--staged"]);

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should report a defect when a workspace file and a file named like an excluded file are staged", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeExcludedFiles(["README.md", "private-notes.md"])
    .writeFile(".workspace/notes.md", "Next: the vocabulary.\n")
    .writeFile("docs/private-notes.md", "A comparison.\n")
    .stage([".workspace/notes.md", "docs/private-notes.md"], { force: true });
  context.after(() => repository.remove());

  // when
  const result = repository.check("staged-private", ["--staged"]);

  // then
  assert.deepEqual(result.places.sort(), [
    ".workspace/notes.md staged-new-file",
    ".workspace/notes.md staged-workspace-file",
    "docs/private-notes.md staged-excluded-file-name",
    "docs/private-notes.md staged-new-file",
  ]);
  assert.equal(result.exitCode, 1);
});

test("should report a new file as informational when a shipped README is staged for the first time", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeExcludedFiles(["README.md", "private-notes.md"])
    .writeFile("plugins/laminar/evals/README.md", "# Evals\n")
    .stage(["plugins/laminar/evals/README.md"]);
  context.after(() => repository.remove());

  // when
  const result = repository.check("staged-private", ["--staged"]);

  // then
  assert.deepEqual(result.places, ["plugins/laminar/evals/README.md staged-new-file"]);
  assert.equal(result.exitCode, 0);
});

test("should skip the file name part when the excluded folder does not exist", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile(".workspace/decisions.md", "D1.\n")
    .stage([".workspace/decisions.md"], { force: true });
  context.after(() => repository.remove());

  // when
  const result = repository.check("staged-private", ["--staged"]);

  // then
  assert.deepEqual(result.skipped.map((skip) => skip.check), ["staged-private"]);
  assert.ok(result.places.includes(".workspace/decisions.md staged-workspace-file"));
  assert.equal(result.exitCode, 1);
});
