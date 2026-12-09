import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { CHANGE_MODES, chooseRepositoryToRead, findRepositoryToRead } = await import(path.join(scripts, "code/index.mjs"));

test("should read the checkout of the billing service only when the change is reviewed in repository mode", () => {
  // given
  const repository = "/work/billing-service";

  // when
  const inRepositoryMode = chooseRepositoryToRead(CHANGE_MODES.REPOSITORY, repository);
  const inPatchMode = chooseRepositoryToRead(CHANGE_MODES.PATCH, repository);

  // then
  assert.equal(inRepositoryMode, repository);
  assert.equal(inPatchMode, null);
});

test("should read no repository when a change in repository mode names no checkout", () => {
  // given
  const change = { mode: CHANGE_MODES.REPOSITORY, repository: "" };

  // when
  const read = findRepositoryToRead(change);

  // then
  assert.equal(read, null);
});
