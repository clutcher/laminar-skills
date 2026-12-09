import test from "node:test";
import assert from "node:assert/strict";
import { BANNED_PROGRAM_SIZE, BANNED_PROMPT_SOURCE, FixtureRepository } from "./support/FixtureRepository.mjs";

test("should report nothing when the published tree holds none of the banned strings", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile("README.md", "# Laminar\n\nThe review keeps the newest 64 indexes, each a few MB.\n");
  context.after(() => repository.remove());

  // when
  const result = repository.check("banned-strings");

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should report a defect for each banned string when a published file quotes an excluded file", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile("README.md", `# Laminar\n\nThe prompt was ${BANNED_PROMPT_SOURCE} of ${BANNED_PROGRAM_SIZE}.\n`)
    .writeFile("plugins/laminar/evals/README.md", `Cases come from the ${BANNED_PROGRAM_SIZE} binary.\n`);
  context.after(() => repository.remove());

  // when
  const result = repository.check("banned-strings");

  // then
  assert.deepEqual(result.places.sort(), [
    "README.md:3 banned-string",
    "README.md:3 banned-string",
    "plugins/laminar/evals/README.md:1 banned-string",
  ]);
  assert.equal(result.exitCode, 1);
});

test("should leave a word of the client word file to the client word check when a published file holds it", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile("LICENSE", "Copyright Northwind-orders\n")
    .writeClientWords(["Northwind-orders"]);
  context.after(() => repository.remove());

  // when
  const result = repository.check("banned-strings,client-words");

  // then
  assert.deepEqual(result.places, ["LICENSE:1 client-word"]);
});

test("should report a banned string in an ignored workspace file and leave out the config that defines the strings", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile(".gitignore", "/*\n!/.gitignore\n")
    .writeFile(".workspace/briefs/prompt-notes.md", `The prompt was ${BANNED_PROMPT_SOURCE}.\n`)
    .writeFile(".claude/maintainer-settings.local.json", `{ "excluded": { "bannedStrings": ["${BANNED_PROMPT_SOURCE}"] } }\n`);
  context.after(() => repository.remove());

  // when
  const result = repository.check("banned-strings");

  // then
  assert.deepEqual(result.places, [".workspace/briefs/prompt-notes.md:1 banned-string"]);
  assert.equal(result.exitCode, 1);
});
