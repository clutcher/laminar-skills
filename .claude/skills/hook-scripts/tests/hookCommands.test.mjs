import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { findRepositoryRoot } from "../../run-checklist/scripts/settings/MaintainerSettings.mjs";
import { getScriptPathOf, readHookEntries, runHookCommand } from "../../set-up-clone/scripts/check-hooks.mjs";

const repositoryRoot = findRepositoryRoot(import.meta.dirname);
const HOOK_ENTRIES = readHookEntries(JSON.parse(fs.readFileSync(path.join(repositoryRoot, ".claude/settings.json"), "utf8")));
const BLOCKING_EXIT_STATUS = 2;

function createEmptyProjectFolder(context) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "hook-command-"));
  context.after(() => {
    if (path.dirname(folder) === os.tmpdir() && path.basename(folder).startsWith("hook-command-")) {
      fs.rmSync(folder, { recursive: true, force: true });
    }
  });

  return folder;
}

test("should run 4 hook commands", () => {
  assert.equal(HOOK_ENTRIES.length, 4);
});

for (const entry of HOOK_ENTRIES) {
  const scriptName = path.basename(getScriptPathOf(entry.command));

  test(`should block the call with exit 2 where the script of ${scriptName} is missing`, (context) => {
    // given
    const emptyFolder = createEmptyProjectFolder(context);

    // when
    const run = runHookCommand(entry.command, { tool_name: "Bash", tool_input: { command: "git status" }, cwd: emptyFolder }, emptyFolder);

    // then
    assert.equal(run.status, BLOCKING_EXIT_STATUS);
  });

  test(`should end the command of ${scriptName} in || exit 2`, () => {
    assert.match(entry.command, /\|\| exit 2$/);
  });
}
