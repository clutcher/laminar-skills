import test from "node:test";
import assert from "node:assert/strict";
import { FIXTURE_HOME_FOLDER, FixtureRepository } from "./support/FixtureRepository.mjs";

const JUDGE_BODY_PATH = "plugins/laminar/agents/review/simplicity/judge-method.md";
const SCRIPT_PATH = "plugins/laminar/skills/review/scripts/code/inputs/source/text/Brackets.mjs";

test("should report nothing when shipped files name only shipped scripts and use the bitwise not", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile(JUDGE_BODY_PATH, "## How to work\n\nRead the place list that `runReview.mjs prepare` wrote.\n")
    .writeFile(SCRIPT_PATH, "export function isOpening(character) {\n  return ~\"([{\".indexOf(character);\n}\n");
  context.after(() => repository.remove());

  // when
  const result = repository.check("forbidden-references");

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should report a defect when an agent body points at a maintainer brief and a home folder", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile(JUDGE_BODY_PATH, "## How to work\n\nRead .workspace/briefs/wording-standard.md first.\n\nThe book lives in ~/projects/book.\n")
    .writeFile(SCRIPT_PATH, `const bookRoot = "${FIXTURE_HOME_FOLDER}/projects/book";\n`);
  context.after(() => repository.remove());

  // when
  const result = repository.check("forbidden-references");

  // then
  assert.deepEqual(result.places.sort(), [
    `${JUDGE_BODY_PATH}:3 forbidden-reference`,
    `${JUDGE_BODY_PATH}:5 forbidden-reference`,
    `${SCRIPT_PATH}:1 forbidden-reference`,
  ]);
  assert.equal(result.exitCode, 1);
});

test("should report nothing when a planted reference stands in a file outside the scope of the check", (context) => {
  // given
  const repository = new FixtureRepository().writeFile("plugins/laminar/evals/results/run-1/review.md", "Run read .workspace/evals/case-1.\n");
  context.after(() => repository.remove());

  // when
  const result = repository.check("forbidden-references");

  // then
  assert.deepEqual(result.places, []);
});

test("should check only the given file when it runs on 1 file", (context) => {
  // given
  const otherBodyPath = "plugins/laminar/agents/review/simplicity/judge-class.md";
  const repository = new FixtureRepository()
    .writeFile(JUDGE_BODY_PATH, "Grade it with .workspace/scripts/grade.sh.\n")
    .writeFile(otherBodyPath, "Grade it with .workspace/scripts/grade.sh.\n");
  context.after(() => repository.remove());

  // when
  const result = repository.check("forbidden-references", ["--file", `${repository.repositoryRoot}/${JUDGE_BODY_PATH}`]);

  // then
  assert.deepEqual(result.places, [`${JUDGE_BODY_PATH}:1 forbidden-reference`]);
});

test("should report a reference when it stands in the check-conventions skill, the hooks folder or the readme", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile("plugins/laminar/skills/check-conventions/SKILL.md", "Read .workspace/decisions.md first.\n")
    .writeFile("plugins/laminar/hooks/conventionHints.mjs", "const brief = \".workspace/briefs/x.md\";\n")
    .writeFile("README.md", "Grade it with .workspace/scripts/grade.sh.\n");
  context.after(() => repository.remove());

  // when
  const result = repository.check("forbidden-references");

  // then
  assert.deepEqual(result.places.sort(), [
    "README.md:1 forbidden-reference",
    "plugins/laminar/hooks/conventionHints.mjs:1 forbidden-reference",
    "plugins/laminar/skills/check-conventions/SKILL.md:1 forbidden-reference",
  ]);
});

test("should allow the user cache folder of the readme when the allow list names that string for that file", (context) => {
  // given
  const cacheLine = "- **A cache.** It lives in your user cache folder: `~/.cache/` on Linux, `~/Library/Caches/` on macOS.\n";
  const repository = new FixtureRepository()
    .writeFile("README.md", cacheLine)
    .writeFile("plugins/laminar/skills/code-style/SKILL.md", cacheLine);
  context.after(() => repository.remove());

  // when
  const result = repository.check("forbidden-references");

  // then
  assert.deepEqual(result.places, ["plugins/laminar/skills/code-style/SKILL.md:1 forbidden-reference"]);
});

test("should report another home path in the readme when only the cache folder is allowed", (context) => {
  // given
  const repository = new FixtureRepository().writeFile("README.md", "The cache is `~/.cache/`, and the book is in ~/projects/book.\n");
  context.after(() => repository.remove());

  // when
  const result = repository.check("forbidden-references");

  // then
  assert.deepEqual(result.places, ["README.md:1 forbidden-reference"]);
});
