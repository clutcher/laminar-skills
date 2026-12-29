import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { findRepositoryRoot } from "../../run-checklist/scripts/settings/MaintainerSettings.mjs";
import { checkHooks, getHarmlessInput, getScriptPathOf, readHookEntries } from "../scripts/check-hooks.mjs";
import { FixtureRepository } from "../../run-checklist/tests/rules/support/FixtureRepository.mjs";

const LIVE_ROOT = findRepositoryRoot(import.meta.dirname);

function createCloneWithTheHooks(context, changeProjectSettings = (settings) => settings) {
  const repository = new FixtureRepository();
  context.after(() => repository.remove());
  fs.cpSync(path.join(LIVE_ROOT, ".claude/skills/hook-scripts/scripts"), path.join(repository.repositoryRoot, ".claude/skills/hook-scripts/scripts"), { recursive: true });

  for (const skillFolder of ["settings", "files", "report", "text"]) {
    fs.cpSync(path.join(LIVE_ROOT, ".claude/skills/run-checklist/scripts", skillFolder), path.join(repository.repositoryRoot, ".claude/skills/run-checklist/scripts", skillFolder), { recursive: true });
  }

  const projectSettings = JSON.parse(fs.readFileSync(path.join(LIVE_ROOT, ".claude/settings.json"), "utf8"));
  repository.writeFile(".claude/settings.json", JSON.stringify(changeProjectSettings(projectSettings), null, 2));

  return repository.writeSettingsIntoTheRepository();
}

test("should read 5 hook entries of the live project settings", () => {
  const entries = readHookEntries(JSON.parse(fs.readFileSync(path.join(LIVE_ROOT, ".claude/settings.json"), "utf8")));

  assert.deepEqual(entries.map((entry) => path.basename(getScriptPathOf(entry.command))), ["bashCommandGuard.mjs", "commitGate.mjs", "newPluginFileGuard.mjs", "subagentRules.mjs", "editCheck.mjs"]);
});

test("should pass on the live hooks", () => {
  const result = checkHooks(LIVE_ROOT);

  assert.deepEqual(result.problems, []);
  assert.equal(result.entryCount, 5);
});

test("should pass on a clone that holds the guard scripts", (context) => {
  const repository = createCloneWithTheHooks(context);

  assert.deepEqual(checkHooks(repository.repositoryRoot).problems, []);
});

test("should name a renamed script", (context) => {
  const repository = createCloneWithTheHooks(context);
  fs.renameSync(path.join(repository.repositoryRoot, ".claude/skills/hook-scripts/scripts/commitGate.mjs"), path.join(repository.repositoryRoot, ".claude/skills/hook-scripts/scripts/commitGate.old.mjs"));

  const { problems } = checkHooks(repository.repositoryRoot);

  assert.equal(problems.length, 1);
  assert.match(problems[0], /commitGate\.mjs does not exist/);
});

test("should name a command that does not end in || exit 2", (context) => {
  const repository = createCloneWithTheHooks(context, (settings) => {
    settings.hooks.PostToolUse[0].hooks[0].command = settings.hooks.PostToolUse[0].hooks[0].command.replace(" || exit 2", "");

    return settings;
  });

  const { problems } = checkHooks(repository.repositoryRoot);

  assert.match(problems.join("\n"), /editCheck\.mjs does not end its command with "\|\| exit 2"/);
});

test("should name a guard that does not deny a force push", (context) => {
  const repository = createCloneWithTheHooks(context, (settings) => {
    settings.hooks.PreToolUse[0].hooks = settings.hooks.PreToolUse[0].hooks.filter((hook) => hook.command.includes("commitGate"));

    return settings;
  });

  const { problems } = checkHooks(repository.repositoryRoot);

  assert.match(problems.join("\n"), /runs no bashCommandGuard\.mjs/);
});

test("should build a harmless input that fits the matcher of the entry", () => {
  const input = getHarmlessInput({ event: "PostToolUse", matcher: "Write|Edit|MultiEdit", command: "x" }, "/repository");

  assert.equal(input.tool_name, "Write");
  assert.ok(input.tool_input.file_path.endsWith(".md"));
});
