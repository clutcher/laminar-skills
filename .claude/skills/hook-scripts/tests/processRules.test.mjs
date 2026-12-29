import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";

const BASH_GUARD = path.join(import.meta.dirname, "../scripts/bashCommandGuard.mjs");

function runGuard(command) {
  const run = spawnSync(process.execPath, [BASH_GUARD], { input: JSON.stringify({ hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command }, cwd: import.meta.dirname }), encoding: "utf8" });
  return run.stdout.trim() ? JSON.parse(run.stdout).hookSpecificOutput.permissionDecision : "none";
}

const DENIED_COMMANDS = [
  ["a while loop on pgrep -f", "while pgrep -f run-suite.mjs; do sleep 5; done"],
  ["an until loop on pgrep -f", "until ! pgrep -f run-suite.mjs > /dev/null; do sleep 5; done; cat end.txt"],
  ["a loop that counts with pgrep -fc in its condition", "while [ \"$(pgrep -fc 'run-suite')\" -ge 2 ]; do sleep 5; done"],
  ["a loop that reads pgrep in backticks", "while [ -n \"`pgrep -f run-suite`\" ]; do sleep 5; done"],
  ["a loop that leaves by pgrep --full", "while true; do pgrep --full run-suite || break; sleep 5; done"],
  ["a waiting loop inside another loop", "for run in 1 2; do while pgrep -f run-$run; do sleep 1; done; done"],
  ["a waiting loop in bash -c", "timeout 60 bash -c 'while pgrep -f run-suite; do sleep 1; done'"],
  ["pkill with a pattern", "pkill -f run-suite"],
  ["pkill with a name and a signal", "pkill -9 node"],
  ["killall", "killall node"],
];

const ALLOWED_COMMANDS = [
  ["1 look with pgrep -f", "pgrep -f run-suite"],
  ["a look with pgrep -f before a waiting loop", "pgrep -f run-suite; while [ ! -f end.txt ]; do sleep 5; done"],
  ["a look with pgrep -f after a waiting loop", "while [ ! -f end.txt ]; do sleep 5; done; pgrep -f run-suite"],
  ["a loop with pgrep -f that never sleeps", "while read -r name; do pgrep -f \"$name\"; done < names.txt"],
  ["a loop on a process id", "while kill -0 4242; do sleep 5; done"],
  ["a loop on the children of a process", "while pgrep -P 4242; do sleep 5; done"],
  ["pkill of the children of a process", "pkill -P 4242"],
  ["pkill by a file with the process id", "pkill -F run.pid"],
  ["a text that names pkill", "echo 'never run pkill -f node'"],
  ["the list of the signals", "killall -l"],
];

for (const [description, command] of DENIED_COMMANDS) {
  test(`should deny ${description}`, () => {
    assert.equal(runGuard(command), "deny");
  });
}

for (const [description, command] of ALLOWED_COMMANDS) {
  test(`should say nothing on ${description}`, () => {
    assert.equal(runGuard(command), "none");
  });
}
