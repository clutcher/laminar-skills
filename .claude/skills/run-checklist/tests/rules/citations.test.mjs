import test from "node:test";
import assert from "node:assert/strict";
import { FixtureRepository } from "./support/FixtureRepository.mjs";

const REFERENCE_PATH = "plugins/laminar/skills/code-style/references/correctness.md";

test("should report nothing when the book is cited by titles and a skill file by its section sign", (context) => {
  // given
  const repository = new FixtureRepository().writeFile(
    REFERENCE_PATH,
    "# Correctness\n\n- Book (*How Abstraction Design Prevents Errors*, *Protect the State*): \"controls every transition into it\"\n\nA finding names it as `code-style correctness.md §10`, and the check S1 holds the repeated decision.\n",
  );
  context.after(() => repository.remove());

  // when
  const result = repository.check("citations");

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should report a defect when a rule cites the book by chapter and section numbers", (context) => {
  // given
  const repository = new FixtureRepository().writeFile(
    REFERENCE_PATH,
    "# Correctness\n\nProtect the state (Ch8 S8.2).\n\nSee ch8:51 and Chapter 8 for the reason.\n",
  );
  context.after(() => repository.remove());

  // when
  const result = repository.check("citations");

  // then
  assert.deepEqual(result.places, [
    `${REFERENCE_PATH}:3 numbered-book-citation`,
    `${REFERENCE_PATH}:3 numbered-book-citation`,
    `${REFERENCE_PATH}:5 numbered-book-citation`,
    `${REFERENCE_PATH}:5 numbered-book-citation`,
  ]);
  assert.equal(result.exitCode, 1);
});
