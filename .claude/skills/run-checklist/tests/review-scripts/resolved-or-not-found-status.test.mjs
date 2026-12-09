import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { CALL_STATUS, chooseResolvedOrNotFoundStatus } = await import(path.join(scripts, "code/graph/relations/Reference.mjs"));

test("should mark a call resolved when it reaches a declaration of the repository", () => {
  // given
  const targets = [14];

  // when
  const status = chooseResolvedOrNotFoundStatus(targets);

  // then
  assert.equal(status, CALL_STATUS.RESOLVED);
});

test("should mark a call not found when its type declares no method of that name", () => {
  // given
  const targets = [];

  // when
  const status = chooseResolvedOrNotFoundStatus(targets);

  // then
  assert.equal(status, CALL_STATUS.NOT_FOUND);
});
