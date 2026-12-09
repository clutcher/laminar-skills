#!/usr/bin/env node
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { readSharedSettings } from "../../run-checklist/scripts/settings/MaintainerSettings.mjs";
import { RepositoryFiles } from "../../run-checklist/scripts/files/RepositoryFiles.mjs";
import { CHECK_SCRIPT, Decision, MISSING_PACKAGES_HINT, MISSING_SETUP_HINT, REPOSITORY_ROOT, SHARED_SETTINGS_PATH, runPreToolUseHook, writePreToolUseDecision } from "./HookIo.mjs";
import { checklistStampRefusalOf } from "./rules/ChecklistStamp.mjs";
import { messageRefusalOf } from "./rules/CommitMessages.mjs";
import { stagesWhileItCommits } from "./rules/CommitRules.mjs";
import { gitInvocationOf } from "./rules/GitInvocation.mjs";
import { executedCommandsOf } from "./shell/ExecutedCommands.mjs";

const DEFECT = "DEFECT";
const COMMIT_SUBCOMMAND = "commit";
const CHECKS_THAT_GUARD_THE_PUBLIC_TREE = ["staged-private", "client-words"];

runPreToolUseHook((hookInput) => {
  if (hookInput.tool_name !== "Bash" || hookInput.agent_id || typeof hookInput.tool_input?.command !== "string") {
    return;
  }

  const gitInvocations = executedCommandsOf(hookInput.tool_input.command)
    .map((command) => ({ ...gitInvocationOf(command.words), heredocs: command.heredocs ?? [], hereStrings: command.hereStrings ?? [] }))
    .filter((invocation) => invocation.subcommand);
  const commit = gitInvocations.find((invocation) => invocation.subcommand === COMMIT_SUBCOMMAND);
  const workingFolder = commit ? path.resolve(hookInput.cwd ?? process.cwd(), commit.workingFolder ?? ".") : null;
  const repositoryRoot = commit ? repositoryRootOf(workingFolder) : null;
  const sharedSettingsFile = repositoryRoot ? path.join(repositoryRoot, SHARED_SETTINGS_PATH) : null;

  if (!sharedSettingsFile) {
    return;
  }

  if (!fs.existsSync(sharedSettingsFile)) {
    refuseWhenTheGateGuardsTheRepository(repositoryRoot);
    return;
  }

  try {
    gateTheCommit({ commit, gitInvocations, repositoryRoot, sharedSettingsFile, workingFolder });
  } catch (error) {
    writePreToolUseDecision(Decision.DENY, `commit refused: the commit gate failed: ${error.message}`);
  }
});

function gateTheCommit({ commit, gitInvocations, repositoryRoot, sharedSettingsFile, workingFolder }) {
  const settings = readGateSettings(sharedSettingsFile);
  const gitSettings = settings.hooks.git;

  if (stagesWhileItCommits(commit.argumentWords) || gitInvocations.some((invocation) => gitSettings.stagingSubcommands.includes(invocation.subcommand))) {
    writePreToolUseDecision(Decision.DENY, `commit refused: ${gitSettings.commitStagingReason}`);
    return;
  }

  const messageRefusal = messageRefusalOf({ commitArguments: commit.arguments, heredocs: commit.heredocs, hereStrings: commit.hereStrings, workingFolder });

  if (messageRefusal) {
    writePreToolUseDecision(Decision.DENY, `commit refused: ${messageRefusal}`);
    return;
  }

  answerFromTheStagedFiles(repositoryRoot, settings);
}

function refuseWhenTheGateGuardsTheRepository(repositoryRoot) {
  if (fs.realpathSync(repositoryRoot) === fs.realpathSync(REPOSITORY_ROOT)) {
    writePreToolUseDecision(Decision.DENY, `commit refused: ${SHARED_SETTINGS_PATH} is missing, so the commit gate cannot check the commit; ${MISSING_SETUP_HINT}`);
  }
}

function readGateSettings(sharedSettingsFile) {
  try {
    return readSharedSettings(sharedSettingsFile);
  } catch (error) {
    throw new Error(`${SHARED_SETTINGS_PATH} is not readable: ${error.message}`);
  }
}

function repositoryRootOf(folder) {
  try {
    return execFileSync("git", ["-C", folder, "rev-parse", "--show-toplevel"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
}

function answerFromTheStagedFiles(repositoryRoot, settings) {
  const run = spawnSync(
    process.execPath,
    [CHECK_SCRIPT, "--staged", "--format", "json", "--root", repositoryRoot],
    { cwd: repositoryRoot, encoding: "utf8" },
  );

  const report = getRulesCheckReport(run);

  if (!report) {
    writePreToolUseDecision(Decision.DENY, `commit refused: the rules check failed as a tool: ${getRulesCheckFailureText(run)}; ${MISSING_PACKAGES_HINT}`);
    return;
  }

  const { items, skipped } = report;
  const defects = items.filter((item) => item.category === DEFECT);

  if (defects.length > 0) {
    const defectLines = defects.map((item) => `${item.key}  ${item.className}  ${item.message}`);
    writePreToolUseDecision(Decision.DENY, [`commit refused: ${defects.length} defect(s) in the staged files`, ...defectLines].join("\n"));
    return;
  }

  const skippedGuards = skipped.filter((skip) => CHECKS_THAT_GUARD_THE_PUBLIC_TREE.includes(skip.check));

  if (skippedGuards.length > 0) {
    const skipLines = skippedGuards.map((skip) => `SKIPPED  ${skip.check}: ${skip.reason}`);
    writePreToolUseDecision(Decision.DENY, [`commit refused: ${skippedGuards.length} check(s) that keep private files and client words out of the public tree did not run`, ...skipLines].join("\n"));
    return;
  }

  const checklistRefusal = checklistStampRefusalOf({ repositoryRoot, stagedFiles: RepositoryFiles.forStagedFiles(repositoryRoot), settings });

  if (checklistRefusal) {
    writePreToolUseDecision(Decision.DENY, `commit refused: ${checklistRefusal}`);
  }
}

function getRulesCheckReport(run) {
  try {
    const report = JSON.parse(run.stdout);

    return Array.isArray(report?.items) && Array.isArray(report?.skipped) ? report : null;
  } catch {
    return null;
  }
}

function getRulesCheckFailureText(run) {
  const firstStderrLine = (run.stderr ?? "").split("\n").map((line) => line.trim()).find((line) => line !== "");

  return firstStderrLine ?? run.error?.message ?? `exit status ${run.status}`;
}
