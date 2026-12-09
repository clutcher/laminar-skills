import test from "node:test";
import assert from "node:assert/strict";
import { FixtureRepository } from "../rules/support/FixtureRepository.mjs";

const PROJECT_NAME = "acmecorp";
const PROJECT_WORD = "Ledgerline";
const PROJECT_FILE = { alias: "p1" };

function createRepositoryWithAProject(context) {
  const repository = new FixtureRepository().writeProjectFolder(PROJECT_NAME, { projectFile: PROJECT_FILE, words: [PROJECT_WORD] });
  context.after(() => repository.remove());
  return repository;
}

test("should pass, skip nothing and note 0 projects registered when no local settings and no project folder exist", (context) => {
  // given
  const repository = new FixtureRepository().withoutLocalSettings().writeFile("README.md", "# Laminar\n");
  context.after(() => repository.remove());

  // when
  const result = repository.check("client-words");

  // then
  assert.deepEqual(result.skipped, []);
  assert.deepEqual(result.items, []);
  assert.equal(result.notes[0].text, "0 projects registered");
  assert.equal(result.exitCode, 0);
});

test("should pass when a project folder holds words and no other file holds one", (context) => {
  // given
  const repository = createRepositoryWithAProject(context).writeFile("README.md", "# Laminar\n");

  // when
  const result = repository.check("client-words");

  // then
  assert.deepEqual(result.skipped, []);
  assert.deepEqual(result.items, []);
  assert.equal(result.exitCode, 0);
});

test("should report nothing in a file under the project folders that holds a client word", (context) => {
  // given
  const repository = createRepositoryWithAProject(context).writeFile(`.workspace/projects/${PROJECT_NAME}/notes.md`, `The ${PROJECT_WORD} review of ${PROJECT_NAME} ran today.\n`);

  // when
  const result = repository.check("client-words");

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should report a client word in another file with the alias of its project and never the word or its file", (context) => {
  // given
  const repository = createRepositoryWithAProject(context)
    .writeFile(".workspace/reports/review.md", `The ${PROJECT_WORD.toUpperCase()} review ran today.\n`)
    .writeFile("README.md", `Measured on ${PROJECT_NAME}.\n`);

  // when
  const result = repository.check("client-words");

  // then
  assert.deepEqual(result.places.sort(), [".workspace/reports/review.md:1 client-word", "README.md:1 client-word"]);
  assert.deepEqual(result.items.map((item) => item.message).sort(), [
    "holds a client word of project p1, its folder name",
    "holds a client word of project p1, word 1 of its words.txt",
  ]);
  assert.equal(result.exitCode, 1);
});

test("should report a client word only as a whole word and treat a separator as a boundary", (context) => {
  // given
  const repository = createRepositoryWithAProject(context)
    .writeFile("inside-a-word.md", `The ${PROJECT_NAME}ified rules and un${PROJECT_NAME} stay.\n`)
    .writeFile("beside-a-digit.md", `Ran ${PROJECT_NAME}2 and 2${PROJECT_NAME}.\n`)
    .writeFile("with-boundaries.md", `Seen in ${PROJECT_NAME}-billing, ${PROJECT_NAME}.example, /${PROJECT_NAME}/ and _${PROJECT_NAME}_.\n`);

  // when
  const result = repository.check("client-words");

  // then
  assert.deepEqual(result.places, ["with-boundaries.md:1 client-word"]);
});

test("should match a client word that holds separators as 1 word", (context) => {
  // given
  const repository = new FixtureRepository().writeProjectFolder(PROJECT_NAME, { projectFile: PROJECT_FILE, words: ["Some.Name", "some-name"] });
  context.after(() => repository.remove());
  repository.writeFile("dotted.md", "Built Some.Name today.\n").writeFile("split.md", "Built Some Name and SomeXName today.\n").writeFile("dashed.md", "Built (SOME-NAME).\n");

  // when
  const result = repository.check("client-words");

  // then
  assert.deepEqual(result.places.sort(), ["dashed.md:1 client-word", "dotted.md:1 client-word"]);
});
