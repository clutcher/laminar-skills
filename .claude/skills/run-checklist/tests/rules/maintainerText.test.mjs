import test from "node:test";
import assert from "node:assert/strict";
import { FixtureRepository } from "./support/FixtureRepository.mjs";

const SKILL_PATH = ".claude/skills/run-things/SKILL.md";
const SCRIPT_PATH = ".claude/skills/run-things/scripts/run.mjs";

const createRepository = skillText => new FixtureRepository()
  .writeFile(SCRIPT_PATH, 'import { read } from "./options.mjs";\nparseArgs({ options: { repeats: { type: "string" } } });\n')
  .writeFile(".claude/skills/run-things/scripts/options.mjs", 'export const read = ["--checks"];\n')
  .writeFile(SKILL_PATH, skillText);

const checkTheText = (context, skillText) => {
  const repository = createRepository(skillText);
  context.after(() => repository.remove());
  return repository.check("maintainer-text");
};

test("should report nothing when each path, script and option exists", (context) => {
  // when
  const result = checkTheText(context, [
    "Run `node .claude/skills/run-things/scripts/run.mjs --repeats 3 --checks UP1 --help` from `.claude/skills/run-things/`, and see `scripts/run.mjs` and `.claude/skills/<name>/SKILL.md`.",
    "",
    "```bash",
    "node .claude/skills/run-things/scripts/run.mjs --repeats 2 | grep --count done",
    "```",
    "",
  ].join("\n"));

  // then
  assert.deepEqual(result.places, []);
});

test("should report a defect for a missing path, a missing script and an unknown option", (context) => {
  // when
  const result = checkTheText(context, "See `docs/records/gone.md`.\n\nRun `node .claude/skills/run-things/scripts/gone.mjs`.\n\nRun `node .claude/skills/run-things/scripts/run.mjs --repeat 3`.\n");

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH}:1 stale-path`, `${SKILL_PATH}:3 stale-script`, `${SKILL_PATH}:5 stale-option`]);
  assert.equal(result.exitCode, 1);
});

test("should only advise where the missing path can mean another place", (context) => {
  // when
  const result = checkTheText(context, "See `references/other.md` and `.claude/rules/conventions/`.\n");

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH}:1 path-not-found`, `${SKILL_PATH}:1 path-not-found`]);
  assert.equal(result.exitCode, 0);
});
