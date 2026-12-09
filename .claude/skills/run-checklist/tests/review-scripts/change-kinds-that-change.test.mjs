import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { CHANGE_KINDS, changesTheBoundary, changesTheCode } = await import(path.join(scripts, "code/index.mjs"));

test("should count a created, a widened and a rewritten method as changed code and nothing else", () => {
  // given
  const kinds = Object.values(CHANGE_KINDS);

  // when
  const changingTheCode = kinds.filter(changesTheCode);

  // then
  assert.deepEqual(changingTheCode, [CHANGE_KINDS.CREATED, CHANGE_KINDS.BOUNDARY_CHANGED, CHANGE_KINDS.INTERNALS_CHANGED]);
});

test("should count only a created or a widened class as a changed boundary", () => {
  // given
  const kinds = Object.values(CHANGE_KINDS);

  // when
  const changingTheBoundary = kinds.filter(changesTheBoundary);

  // then
  assert.deepEqual(changingTheBoundary, [CHANGE_KINDS.CREATED, CHANGE_KINDS.BOUNDARY_CHANGED]);
});
