import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SHARED_SETTINGS_PATH, findRepositoryRoot } from "../../run-checklist/scripts/settings/MaintainerSettings.mjs";
import { BUILT_IN_GIT_SETTINGS, GUARD_SETTING_KEYS } from "../scripts/rules/GitSettings.mjs";

const testsFolder = path.dirname(fileURLToPath(import.meta.url));
const skillsFolder = path.resolve(testsFolder, "../..");
const sharedSettingsFile = path.join(findRepositoryRoot(testsFolder), SHARED_SETTINGS_PATH);
const COPIED_SKILLS_PATH = ".claude/skills";
const COPIED_SKILL_FOLDERS = ["hook-scripts/scripts", "run-checklist/scripts/settings", "run-checklist/scripts/files", "run-checklist/scripts/report", "run-checklist/scripts/text"];
const COPIED_CONFIG_PATH = SHARED_SETTINGS_PATH;
const COPY_PREFIX = "rules-fail-closed-";
const SUBAGENT_ID = "a8f31c2e";
const BROKEN_CONFIG_TEXT = "{ \"hooks\": { \"git\": ";

function getCopyParentFolder() {
  // A copy under a folder inside this repository would find the settings file of this repository by walking up.
  const insideRepository = !path.relative(findRepositoryRoot(testsFolder), os.tmpdir()).startsWith("..");

  return insideRepository ? path.parse(os.tmpdir()).root + "tmp" : os.tmpdir();
}

function repositoryWithCopiedHooks(context, { configText = null } = {}) {
  const repositoryRoot = fs.mkdtempSync(path.join(getCopyParentFolder(), COPY_PREFIX));
  COPIED_SKILL_FOLDERS.forEach((skillFolder) => fs.cpSync(path.join(skillsFolder, skillFolder), path.join(repositoryRoot, COPIED_SKILLS_PATH, skillFolder), { recursive: true }));
  execFileSync("git", ["init", "--quiet"], { cwd: repositoryRoot });

  if (configText !== null) {
    fs.mkdirSync(path.dirname(path.join(repositoryRoot, COPIED_CONFIG_PATH)), { recursive: true });
    fs.writeFileSync(path.join(repositoryRoot, COPIED_CONFIG_PATH), configText);
  }

  context.after(() => removeCopy(repositoryRoot));
  return repositoryRoot;
}

function removeCopy(repositoryRoot) {
  if (path.dirname(repositoryRoot) === getCopyParentFolder() && path.basename(repositoryRoot).startsWith(COPY_PREFIX)) {
    fs.rmSync(repositoryRoot, { recursive: true, force: true });
  }
}

function runCopiedHook(repositoryRoot, hookName, hookInput) {
  const hookScript = path.join(repositoryRoot, COPIED_SKILLS_PATH, "hook-scripts/scripts", hookName);
  const result = spawnSync(process.execPath, [hookScript], { input: JSON.stringify(hookInput), encoding: "utf8" });
  const output = result.stdout.trim() ? JSON.parse(result.stdout) : {};

  return {
    decision: output.hookSpecificOutput?.permissionDecision ?? "none",
    reason: output.hookSpecificOutput?.permissionDecisionReason ?? "",
    additionalContext: output.hookSpecificOutput?.additionalContext ?? "",
  };
}

function bashInput(repositoryRoot, command, { agentId = null } = {}) {
  return { session_id: "s1", cwd: repositoryRoot, hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command }, ...(agentId ? { agent_id: agentId } : {}) };
}

test("should deny a push by the built-in list and name the missing config when the shared maintainer settings are missing", (context) => {
  // given
  const repositoryRoot = repositoryWithCopiedHooks(context);

  // when
  const guard = runCopiedHook(repositoryRoot, "bashCommandGuard.mjs", bashInput(repositoryRoot, "git push origin main"));

  // then
  assert.equal(guard.decision, "deny");
  assert.match(guard.reason, /^git push is never run here: .*; \.claude\/maintainer-settings\.json is missing; run \/set-up-clone to write the maintainer settings, so the guard denied by its built-in list$/);
});

const COMMANDS_DENIED_WITHOUT_CONFIG = [
  ["a tag", "git tag v0.70.8"],
  ["a tag delete", "git tag -d v0.70.7"],
  ["a clean", "git clean -xdf"],
  ["a stash", "git stash push -m wip"],
  ["a forced add", "git add -f .workspace/notes.md"],
  ["a hard reset", "git reset --hard HEAD~1"],
  ["a merge reset", "git reset --merge HEAD~1"],
  ["a checkout with --", "git checkout -- README.md"],
  ["a forced checkout", "git checkout -f main"],
  ["a restore", "git restore README.md"],
  ["a forced branch move", "git branch -f main HEAD~1"],
  ["an update-ref", "git update-ref refs/heads/main 87ead5b"],
  ["a push that deletes a branch", "git push --delete origin old-work"],
  ["a push of an empty source that deletes a branch", "git push origin :old-work"],
];

for (const [description, command] of COMMANDS_DENIED_WITHOUT_CONFIG) {
  test(`should deny ${description} by the built-in list when the shared maintainer settings are missing`, (context) => {
    // given
    const repositoryRoot = repositoryWithCopiedHooks(context);

    // when
    const guard = runCopiedHook(repositoryRoot, "bashCommandGuard.mjs", bashInput(repositoryRoot, command));

    // then
    assert.equal(guard.decision, "deny", command);
    assert.match(guard.reason, /maintainer-settings\.json is missing; run \/set-up-clone to write the maintainer settings, so the guard denied by its built-in list$/);
  });
}

test("should deny a subagent commit by the built-in list when the shared maintainer settings are missing", (context) => {
  // given
  const repositoryRoot = repositoryWithCopiedHooks(context);

  // when
  const guard = runCopiedHook(repositoryRoot, "bashCommandGuard.mjs", bashInput(repositoryRoot, "git commit -m 'fix: x'", { agentId: SUBAGENT_ID }));

  // then
  assert.equal(guard.decision, "deny");
  assert.match(guard.reason, /^a subagent never writes to git/);
});

test("should allow a status by the built-in list when the shared maintainer settings are missing", (context) => {
  // given
  const repositoryRoot = repositoryWithCopiedHooks(context);

  // when
  const mainSessionGuard = runCopiedHook(repositoryRoot, "bashCommandGuard.mjs", bashInput(repositoryRoot, "git status --short"));
  const subagentGuard = runCopiedHook(repositoryRoot, "bashCommandGuard.mjs", bashInput(repositoryRoot, "git status --short", { agentId: SUBAGENT_ID }));

  // then
  assert.deepEqual([mainSessionGuard.decision, subagentGuard.decision], ["none", "none"]);
});

test("should deny a branch delete of main and allow one of another branch when the shared maintainer settings are missing", (context) => {
  // given
  const repositoryRoot = repositoryWithCopiedHooks(context);

  // when
  const mainDelete = runCopiedHook(repositoryRoot, "bashCommandGuard.mjs", bashInput(repositoryRoot, "git branch -D main"));
  const otherDelete = runCopiedHook(repositoryRoot, "bashCommandGuard.mjs", bashInput(repositoryRoot, "git branch -D old-work"));

  // then
  assert.deepEqual([mainDelete.decision, otherDelete.decision], ["deny", "none"]);
  assert.match(mainDelete.reason, /main is never deleted, locally or on origin \(D348\).*maintainer-settings\.json is missing; run \/set-up-clone to write the maintainer settings, so the guard denied by its built-in list$/);
});

test("should deny a branch delete of a subagent by the built-in list when the shared maintainer settings are missing", (context) => {
  // given
  const repositoryRoot = repositoryWithCopiedHooks(context);

  // when
  const guard = runCopiedHook(repositoryRoot, "bashCommandGuard.mjs", bashInput(repositoryRoot, "git branch -d old-work", { agentId: SUBAGENT_ID }));

  // then
  assert.equal(guard.decision, "deny");
  assert.match(guard.reason, /^a subagent never writes to git/);
});

test("should ask on a push that deletes a branch and deny one that deletes main when the copied hooks read a copy of the shared maintainer settings", (context) => {
  // given
  const repositoryRoot = repositoryWithCopiedHooks(context, { configText: fs.readFileSync(sharedSettingsFile, "utf8") });

  // when
  const branchDelete = runCopiedHook(repositoryRoot, "bashCommandGuard.mjs", bashInput(repositoryRoot, "git push origin --delete old-work"));
  const mainDelete = runCopiedHook(repositoryRoot, "bashCommandGuard.mjs", bashInput(repositoryRoot, "git push origin :main"));

  // then
  assert.deepEqual([branchDelete.decision, mainDelete.decision], ["ask", "deny"]);
});

test("should deny a push and name the broken config when the shared maintainer settings are not valid JSON", (context) => {
  // given
  const repositoryRoot = repositoryWithCopiedHooks(context, { configText: BROKEN_CONFIG_TEXT });

  // when
  const guard = runCopiedHook(repositoryRoot, "bashCommandGuard.mjs", bashInput(repositoryRoot, "git push"));

  // then
  assert.equal(guard.decision, "deny");
  assert.match(guard.reason, /; \.claude\/maintainer-settings\.json is not readable \(.+\), so the guard denied by its built-in list$/);
});

test("should deny a push and name the missing key when the shared maintainer settings hold no subagent reading forms", (context) => {
  // given
  const config = JSON.parse(fs.readFileSync(sharedSettingsFile, "utf8"));
  delete config.hooks.git.subagentReadingForms;
  const repositoryRoot = repositoryWithCopiedHooks(context, { configText: JSON.stringify(config) });

  // when
  const guard = runCopiedHook(repositoryRoot, "bashCommandGuard.mjs", bashInput(repositoryRoot, "git push"));

  // then
  assert.equal(guard.decision, "deny");
  assert.match(guard.reason, /not readable \(hooks\.git has no subagentReadingForms\)/);
});

test("should hold the same lists in the shared maintainer settings as the built-in list of the guard, except a push, which the config asks on and the built-in list denies", () => {
  // given
  const configuredGitSettings = JSON.parse(fs.readFileSync(sharedSettingsFile, "utf8")).hooks.git;
  const { push: builtInPushReason, ...builtInDeniedWithoutPush } = BUILT_IN_GIT_SETTINGS.deniedSubcommands;

  // when
  const configuredGuardSettings = Object.fromEntries(GUARD_SETTING_KEYS.map((key) => [key, configuredGitSettings[key]]));

  // then
  assert.match(builtInPushReason, /denies every push$/);
  assert.deepEqual(configuredGuardSettings.deniedSubcommands, builtInDeniedWithoutPush);
  assert.deepEqual(Object.keys(configuredGuardSettings.askedSubcommands), ["push"]);
  assert.deepEqual(BUILT_IN_GIT_SETTINGS.askedSubcommands, {});
  assert.deepEqual(configuredGuardSettings.readingForms, structuredClone(BUILT_IN_GIT_SETTINGS.readingForms));
  assert.deepEqual(configuredGuardSettings.subagentReadingForms, structuredClone(BUILT_IN_GIT_SETTINGS.subagentReadingForms));
});

test("should deny a push dry run by the built-in list when the shared maintainer settings are missing", (context) => {
  // given
  const repositoryRoot = repositoryWithCopiedHooks(context);

  // when
  const guard = runCopiedHook(repositoryRoot, "bashCommandGuard.mjs", bashInput(repositoryRoot, "git push --dry-run"));

  // then
  assert.equal(guard.decision, "deny");
  assert.match(guard.reason, /^git push is never run here: .*denied by its built-in list$/);
});

test("should deny a push and name the missing key when the shared maintainer settings hold no asked subcommands", (context) => {
  // given
  const config = JSON.parse(fs.readFileSync(sharedSettingsFile, "utf8"));
  delete config.hooks.git.askedSubcommands;
  const repositoryRoot = repositoryWithCopiedHooks(context, { configText: JSON.stringify(config) });

  // when
  const guard = runCopiedHook(repositoryRoot, "bashCommandGuard.mjs", bashInput(repositoryRoot, "git push"));

  // then
  assert.equal(guard.decision, "deny");
  assert.match(guard.reason, /not readable \(hooks\.git has no askedSubcommands\)/);
});

test("should deny a push by the publish check when the copied hooks read a copy of the shared maintainer settings and origin/main names no commit", (context) => {
  // given
  const repositoryRoot = repositoryWithCopiedHooks(context, { configText: fs.readFileSync(sharedSettingsFile, "utf8") });

  // when
  const guard = runCopiedHook(repositoryRoot, "bashCommandGuard.mjs", bashInput(repositoryRoot, "git push origin rules-step-3"));

  // then
  assert.equal(guard.decision, "deny");
  assert.match(guard.reason, /^git push is refused, because the publish check cannot run: origin\/main names no commit/);
});

test("should refuse every commit in its own repository when the shared maintainer settings are missing", (context) => {
  // given
  const repositoryRoot = repositoryWithCopiedHooks(context);

  // when
  const gate = runCopiedHook(repositoryRoot, "commitGate.mjs", bashInput(repositoryRoot, "git commit -m 'docs: the readme names the cache'"));

  // then
  assert.deepEqual([gate.decision, gate.reason], ["deny", "commit refused: .claude/maintainer-settings.json is missing, so the commit gate cannot check the commit; run /set-up-clone to write the maintainer settings"]);
});

test("should refuse the commit and name the config when the shared maintainer settings are not valid JSON", (context) => {
  // given
  const repositoryRoot = repositoryWithCopiedHooks(context, { configText: BROKEN_CONFIG_TEXT });

  // when
  const gate = runCopiedHook(repositoryRoot, "commitGate.mjs", bashInput(repositoryRoot, "git commit -m 'docs: the readme names the cache'"));

  // then
  assert.equal(gate.decision, "deny");
  assert.match(gate.reason, /^commit refused: the commit gate failed: \.claude\/maintainer-settings\.json is not readable: /);
});

test("should refuse the commit and name the missing packages when the rules check crashes with no report", (context) => {
  // given
  const repositoryRoot = repositoryWithCopiedHooks(context, { configText: fs.readFileSync(sharedSettingsFile, "utf8") });
  fs.writeFileSync(path.join(repositoryRoot, "staged.txt"), "x\n");
  execFileSync("git", ["add", "staged.txt"], { cwd: repositoryRoot });

  // when
  const gate = runCopiedHook(repositoryRoot, "commitGate.mjs", bashInput(repositoryRoot, "git commit -m \"fix(x): y\""));

  // then
  assert.equal(gate.decision, "deny");
  assert.match(gate.reason, /^commit refused: the rules check failed as a tool: .+; run \/set-up-clone/);
  assert.doesNotMatch(gate.reason, /Unexpected end of JSON/);
});

test("should ask nothing of a commit in another repository that holds no shared maintainer settings", (context) => {
  // given
  const hooksRepositoryRoot = repositoryWithCopiedHooks(context);
  const otherRepositoryRoot = repositoryWithCopiedHooks(context);

  // when
  const gate = runCopiedHook(hooksRepositoryRoot, "commitGate.mjs", bashInput(otherRepositoryRoot, "git commit -m 'docs: the readme names the cache'"));

  // then
  assert.equal(gate.decision, "none");
});

test("should deny a new file when the new-file guard cannot read the shared maintainer settings", (context) => {
  // given
  const repositoryRoot = repositoryWithCopiedHooks(context);
  const hookInput = { session_id: "s1", cwd: repositoryRoot, hook_event_name: "PreToolUse", tool_name: "Write", tool_input: { file_path: path.join(repositoryRoot, "plugins/laminar/notes.md"), content: "x\n" } };

  // when
  const guard = runCopiedHook(repositoryRoot, "newPluginFileGuard.mjs", hookInput);

  // then
  assert.equal(guard.decision, "deny");
  assert.match(guard.reason, /^the rules hook failed, so it denies the call: .*is missing; run \/set-up-clone/);
});

test("should tell the model that the edit check failed when the shared maintainer settings are not valid JSON", (context) => {
  // given
  const repositoryRoot = repositoryWithCopiedHooks(context, { configText: BROKEN_CONFIG_TEXT });
  const editedFile = path.join(repositoryRoot, "README.md");
  fs.writeFileSync(editedFile, "# Laminar\n");
  const hookInput = { session_id: "s1", cwd: repositoryRoot, hook_event_name: "PostToolUse", tool_name: "Write", tool_input: { file_path: editedFile, content: "# Laminar\n" } };

  // when
  const editCheck = runCopiedHook(repositoryRoot, "editCheck.mjs", hookInput);

  // then
  assert.match(editCheck.additionalContext, /^the rules hook failed and checked nothing: /);
});
