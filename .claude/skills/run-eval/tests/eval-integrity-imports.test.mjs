// Checks that the eval-integrity script imports spawnSync, because a call to a missing import fails only when a case runs.
// usage: node --test .claude/skills/run-eval/tests/eval-integrity-imports.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CHECK_SCRIPT = path.join(HERE, "../scripts/eval-integrity/check.mjs");
const SPAWN_SYNC_IMPORT = /^import \{[^}]*\bspawnSync\b[^}]*\} from "node:child_process";$/m;

test("the eval-integrity script imports spawnSync where it calls it", () => {
  const text = fs.readFileSync(CHECK_SCRIPT, "utf8");

  assert.match(text, /\bspawnSync\(/);
  assert.match(text, SPAWN_SYNC_IMPORT);
});
