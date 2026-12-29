import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";

const BASH_GUARD = path.join(import.meta.dirname, "../scripts/bashCommandGuard.mjs");

function runGuardForASubagent(command) {
  const run = spawnSync(process.execPath, [BASH_GUARD], { input: JSON.stringify({ hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command }, cwd: import.meta.dirname, agent_id: "a1" }), encoding: "utf8" });
  return run.stdout.trim() ? JSON.parse(run.stdout).hookSpecificOutput.permissionDecision : "none";
}

const READING_COMMANDS = [
  "git ls-tree -r --name-only HEAD",
  "git merge-base main HEAD",
  "git rev-list --count main..HEAD",
  "git rev-list --objects --all",
  "git for-each-ref refs/heads",
  "git archive HEAD shop/cart.md",
  "git archive --format=tar --prefix=shop/ HEAD shop | tar -x -C /var/tmp/shop",
  "git -C /var/tmp/shop archive --verbose HEAD",
];

const WRITING_OR_RUNNING_COMMANDS = [
  "git archive --output=/var/tmp/shop.tar HEAD",
  "git archive --output /var/tmp/shop.tar HEAD",
  "git archive --outp=/var/tmp/shop.tar HEAD",
  "git archive --o=/var/tmp/shop.tar HEAD",
  "git archive -o /var/tmp/shop.tar HEAD",
  "git archive -oshop.tar HEAD",
  "git archive -o/var/tmp/shop.tar HEAD",
  "git archive -vo shop.tar HEAD",
  "git archive --prefix -- --output=shop.tar HEAD",
  "git archive --remote=../shop HEAD",
  "git archive --rem ../shop HEAD",
  "git archive --exec=./upload.sh HEAD",
  "git archive --exe ./upload.sh HEAD",
  "git archive \"$OPTION\" HEAD",
  "echo --output=shop.tar | xargs git archive HEAD",
  "git -c tar.zip.command=./run.sh archive --format=zip HEAD",
  "git --config-env=tar.zip.command=RUN archive --format=zip HEAD",
  "git rev-list --output=shop.txt HEAD",
  "git rev-list --out shop.txt HEAD",
];

for (const command of READING_COMMANDS) {
  test(`should let a subagent read with ${command}`, () => {
    assert.equal(runGuardForASubagent(command), "none");
  });
}

for (const command of WRITING_OR_RUNNING_COMMANDS) {
  test(`should deny a subagent ${command}`, () => {
    assert.equal(runGuardForASubagent(command), "deny");
  });
}

for (const command of ["git add cart.md", "git merge main", "git apply cart.patch", "git archive HEAD | git apply"]) {
  test(`should still deny a subagent ${command}`, () => {
    assert.equal(runGuardForASubagent(command), "deny");
  });
}
