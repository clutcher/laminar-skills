#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { findRepositoryRoot } from "../../run-checklist/scripts/settings/MaintainerSettings.mjs";

const PROJECT_SETTINGS_PATH = ".claude/settings.json";
const FAIL_CLOSED_SUFFIX = "|| exit 2";
const BLOCKING_EXIT_STATUS = 2;
const SCRIPT_PATH_PATTERN = /"\$CLAUDE_PROJECT_DIR"(\/\S+\.mjs)/;
const HARMLESS_BASH_COMMAND = "git status";
const HARMLESS_WRITTEN_FILE = ".workspace/check-hooks-unused.md";
const DENIED_FORCE_PUSH = "git push --force origin check-hooks-branch";
const DENIED_PUSH_OF_MAIN = "git push origin main";
const BASH_GUARD_SCRIPT = "bashCommandGuard.mjs";
const PULL_REQUEST_PUSH_RULE = "pull-request";

export function readHookEntries(projectSettings) {
  return Object.entries(projectSettings.hooks ?? {}).flatMap(([event, groups]) =>
    groups.flatMap((group) => group.hooks.map((hook) => ({ event, matcher: group.matcher ?? "", command: hook.command, timeout: hook.timeout }))));
}

export function getScriptPathOf(command) {
  return command.match(SCRIPT_PATH_PATTERN)?.[1] ?? null;
}

export function getHarmlessInput(entry, repositoryRoot) {
  const toolName = entry.matcher.split("|")[0] || "Bash";
  const toolInput = toolName === "Bash" ? { command: HARMLESS_BASH_COMMAND } : { file_path: path.join(repositoryRoot, HARMLESS_WRITTEN_FILE), content: "x\n", old_string: "x", new_string: "y" };

  return { session_id: "check-hooks", cwd: repositoryRoot, hook_event_name: entry.event, tool_name: toolName, tool_input: toolInput };
}

export function runHookCommand(command, input, repositoryRoot) {
  const run = spawnSync("sh", ["-c", command], { input: JSON.stringify(input), encoding: "utf8", env: { ...process.env, CLAUDE_PROJECT_DIR: repositoryRoot }, cwd: repositoryRoot });
  const decision = run.stdout.trim() ? JSON.parse(run.stdout).hookSpecificOutput?.permissionDecision ?? "none" : "none";

  return { status: run.status, decision, stderr: run.stderr.trim() };
}

export function getEntryProblems(entry, repositoryRoot) {
  const scriptPath = getScriptPathOf(entry.command);

  if (!scriptPath) {
    return [`the command names no script under "$CLAUDE_PROJECT_DIR": ${entry.command}`];
  }

  if (!fs.existsSync(path.join(repositoryRoot, scriptPath))) {
    return [`${scriptPath} does not exist; a missing guard blocks every call, so run /set-up-clone and read its output`];
  }

  if (!entry.command.trimEnd().endsWith(FAIL_CLOSED_SUFFIX)) {
    return [`${scriptPath} does not end its command with "${FAIL_CLOSED_SUFFIX}", so a missing or broken script would switch the guard off`];
  }

  const run = runHookCommand(entry.command, getHarmlessInput(entry, repositoryRoot), repositoryRoot);
  const problems = [];

  if (run.status !== 0) {
    problems.push(`${scriptPath} exits with ${run.status} on a harmless input: ${run.stderr}`);
  }

  if (run.decision === "deny") {
    problems.push(`${scriptPath} denies a harmless input`);
  }

  return problems;
}

export function getDeniedInputProblems(entries, projectSettings, sharedSettings, repositoryRoot) {
  const guardEntry = entries.find((entry) => getScriptPathOf(entry.command)?.endsWith(BASH_GUARD_SCRIPT));

  if (!guardEntry) {
    return [`${PROJECT_SETTINGS_PATH} runs no ${BASH_GUARD_SCRIPT}, so no push is guarded`];
  }

  const deniedCommands = [DENIED_FORCE_PUSH];

  if (sharedSettings.hooks?.git?.pushRule === PULL_REQUEST_PUSH_RULE) {
    deniedCommands.push(DENIED_PUSH_OF_MAIN);
  }

  return deniedCommands
    .filter((deniedCommand) => runHookCommand(guardEntry.command, { ...getHarmlessInput(guardEntry, repositoryRoot), tool_input: { command: deniedCommand } }, repositoryRoot).decision !== "deny")
    .map((deniedCommand) => `the git guard does not deny "${deniedCommand}"`);
}

export function checkHooks(repositoryRoot) {
  const projectSettings = JSON.parse(fs.readFileSync(path.join(repositoryRoot, PROJECT_SETTINGS_PATH), "utf8"));
  const sharedSettings = JSON.parse(fs.readFileSync(path.join(repositoryRoot, ".claude/maintainer-settings.json"), "utf8"));
  const entries = readHookEntries(projectSettings);
  const problems = entries.flatMap((entry) => getEntryProblems(entry, repositoryRoot).map((problem) => `${entry.event} ${entry.matcher}: ${problem}`));

  if (problems.length === 0) {
    problems.push(...getDeniedInputProblems(entries, projectSettings, sharedSettings, repositoryRoot));
  }

  return { entryCount: entries.length, problems };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { entryCount, problems } = checkHooks(findRepositoryRoot(path.dirname(fileURLToPath(import.meta.url))));

  problems.forEach((problem) => process.stdout.write(`FAIL  ${problem}\n`));
  process.stdout.write(problems.length === 0 ? `OK  ${entryCount} hook command(s) resolve, end in "${FAIL_CLOSED_SUFFIX}" and answer a harmless input; the git guard denies its fixed inputs\n` : `${problems.length} problem(s) in the hooks of ${PROJECT_SETTINGS_PATH}\n`);
  process.exitCode = problems.length === 0 ? 0 : 1;
}
