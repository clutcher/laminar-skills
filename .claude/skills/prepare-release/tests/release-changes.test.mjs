import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { FixtureRepository } from "../../run-checklist/tests/rules/support/FixtureRepository.mjs";

const LIST_SCRIPT = fileURLToPath(new URL("../scripts/list-release-changes.mjs", import.meta.url));
const PLUGIN_MANIFEST = "plugins/laminar/.claude-plugin/plugin.json";
const PARCEL_SKILL = "plugins/laminar/skills/parcel-check/SKILL.md";
const JUDGE_BODY = "plugins/laminar/agents/review/judge-parcel.md";
const RELEASED_BRANCH = "HEAD";

function skillFile(description, body = "# The parcel check") {
  return `---\nname: parcel-check\ndescription: ${description}\n---\n${body}\n`;
}

function judgeFile(body) {
  return `---\nname: judge-parcel\ndescription: Judges a parcel.\nmodel: sonnet\n---\n${body}\n`;
}

function createReleasedRepository(context) {
  const repository = new FixtureRepository()
    .writeSettingsIntoTheRepository()
    .writeFile(PLUGIN_MANIFEST, "{\n  \"version\": \"0.80.2\"\n}\n")
    .writeFile(PARCEL_SKILL, skillFile("Checks a parcel."))
    .writeFile(JUDGE_BODY, judgeFile("Judge the label."));
  context.after(() => repository.remove());
  execFileSync("git", ["add", "--all"], { cwd: repository.repositoryRoot });

  return repository.commit();
}

function listChanges(repository) {
  const run = spawnSync("node", [LIST_SCRIPT, "--root", repository.repositoryRoot, "--remote-branch", RELEASED_BRANCH], { encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);

  return run.stdout;
}

test("should ask for no conditional step when nothing changed since the release", (context) => {
  // given
  const repository = createReleasedRepository(context);

  // when
  const output = listChanges(repository);

  // then
  assert.match(output, /^RELEASED {2}0\.80\.2 at /);
  assert.match(output, /the trigger eval: not needed/);
  assert.match(output, /the full suite of the code review: not needed/);
});

test("should ask for the trigger eval when a description changed", (context) => {
  // given
  const repository = createReleasedRepository(context).writeFile(PARCEL_SKILL, skillFile("Checks a parcel or a pallet."));

  // when
  const output = listChanges(repository);

  // then
  assert.match(output, new RegExp(`^DESCRIPTION {2}${PARCEL_SKILL}$`, "m"));
  assert.match(output, /the trigger eval: runs, 1 changed/);
});

test("should ask for no trigger eval when only the body of a skill changed", (context) => {
  // given
  const repository = createReleasedRepository(context).writeFile(PARCEL_SKILL, skillFile("Checks a parcel.", "# The check of a parcel"));

  // when
  const output = listChanges(repository);

  // then
  assert.match(output, /the trigger eval: not needed/);
  assert.match(output, /the consistency of the shipped texts: runs, 1 changed/);
});

test("should name the agent file when its body changed with no wording-test record", (context) => {
  // given
  const repository = createReleasedRepository(context).writeFile(JUDGE_BODY, judgeFile("Judge the label and the weight."));

  // when
  const output = listChanges(repository);

  // then
  assert.match(output, new RegExp(`^NO RECORD {2}${JUDGE_BODY}$`, "m"));
  assert.match(output, /the audit of the agent bodies: runs, 1 changed/);
});

test("should stop when no commit moved the version", (context) => {
  // given
  const repository = new FixtureRepository().writeSettingsIntoTheRepository();
  context.after(() => repository.remove());
  execFileSync("git", ["add", "--all"], { cwd: repository.repositoryRoot });
  repository.commit();

  // when
  const run = spawnSync("node", [LIST_SCRIPT, "--root", repository.repositoryRoot, "--remote-branch", RELEASED_BRANCH], { encoding: "utf8" });

  // then
  assert.equal(run.status, 2);
  assert.match(run.stderr, /name the last release with --from/);
});
