import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const TESTS_FOLDER = path.dirname(fileURLToPath(import.meta.url));
const PYTHON_TEST_FILE = path.join(TESTS_FOLDER, "test_list_id_references.py");

test("should pass every Python test of the list of id references", () => {
  // given
  const python = spawnSync("python3", ["--version"], { encoding: "utf8" });

  // when
  const run = python.error
    ? null
    : spawnSync("python3", [PYTHON_TEST_FILE], { encoding: "utf8", env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" } });

  // then
  assert.ok(run, "python3 is the only need of the list of id references, and it was not found");
  assert.equal(run.status, 0, run.stderr);
});
