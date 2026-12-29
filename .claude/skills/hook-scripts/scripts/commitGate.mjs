#!/usr/bin/env node
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { readSharedSettings } from "../../run-checklist/scripts/settings/MaintainerSettings.mjs";
import { RepositoryFiles } from "../../run-checklist/scripts/files/RepositoryFiles.mjs";
import { isSkippedForTheBook } from "../../run-checklist/scripts/report/ChecklistStampDecision.mjs";
import { CHECK_SCRIPT, Decision, MISSING_PACKAGES_HINT, MISSING_SETUP_HINT, REPOSITORY_ROOT, SHARED_SETTINGS_PATH, runPreToolUseHook, writePreToolUseDecision } from "./HookIo.mjs";
import { uncheckedBookQuoteRefusalOf } from "./rules/BookQuotes.mjs";
import { messageRefusalOf } from "./rules/CommitMessages.mjs";
import { stagesWhileItCommits } from "./rules/CommitRules.mjs";
import { gitInvocationOf } from "./rules/GitInvocation.mjs";
import { WORDING_TEST_RECORD_CLASSES, isOnTheWordingTestExemptBranch } from "./rules/WordingTestExemptBranch.mjs";
import { executedCommandsOf } from "./shell/ExecutedCommands.mjs";

const DEFECT = "DEFECT";
const COMMIT_SUBCOMMAND = "commit";
const CHECKS_THAT_GUARD_THE_PUBLIC_TREE = ["staged-private", "client-words"];
const STAGED_FILES = Object.freeze({ modeOption: "--staged", place: "the staged files" });
const WHOLE_WORKING_TREE = Object.freeze({ modeOption: "--all", place: "the files of the working tree, staged or not" });
// The hook of the commit gate in .claude/settings.json ends at 30 s, and a hook that times out lets the commit through.
const RULES_CHECKS_BUDGET_MILLISECONDS = 24000;
const RULES_CHECKS_OUTPUT_LIMIT = 64 * 1024 * 1024;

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

  const rulesChecksRefusal = rulesChecksRefusalOf(repositoryRoot, settings, isOnTheWordingTestExemptBranch({ workingFolder, settings }));

  if (rulesChecksRefusal) {
    writePreToolUseDecision(Decision.DENY, `commit refused: ${rulesChecksRefusal}`);
  }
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

function rulesChecksRefusalOf(repositoryRoot, settings, waivesTheWordingTestRecords) {
  const deadline = Date.now() + RULES_CHECKS_BUDGET_MILLISECONDS;
  const stagedRun = runRulesChecks(STAGED_FILES, repositoryRoot, deadline);

  if (stagedRun.failure) {
    return stagedRun.failure;
  }

  const stagedRefusal = defectRefusalOf(getStagedDefects(stagedRun.report, waivesTheWordingTestRecords), STAGED_FILES) ?? skippedGuardRefusalOf(stagedRun.report);

  if (stagedRefusal) {
    return stagedRefusal;
  }

  const wholeRun = runRulesChecks(WHOLE_WORKING_TREE, repositoryRoot, deadline);

  if (wholeRun.failure) {
    return wholeRun.failure;
  }

  return defectRefusalOf(getDefects(wholeRun.report), WHOLE_WORKING_TREE)
    ?? skippedCheckRefusalOf(wholeRun.report)
    ?? uncheckedBookQuoteRefusalOf({ stagedFiles: RepositoryFiles.forStagedFiles(repositoryRoot), settings, checksSkippedForTheBook: wholeRun.report.skipped });
}

function runRulesChecks({ modeOption }, repositoryRoot, deadline) {
  const run = spawnSync(
    process.execPath,
    [CHECK_SCRIPT, modeOption, "--format", "json", "--root", repositoryRoot],
    { cwd: repositoryRoot, encoding: "utf8", timeout: Math.max(deadline - Date.now(), 1), maxBuffer: RULES_CHECKS_OUTPUT_LIMIT },
  );

  if (run.error?.code === "ETIMEDOUT") {
    return { failure: `the rules checks (check.mjs ${modeOption}) did not end within the time of the commit gate; commit again when the machine is less busy` };
  }

  const report = getRulesCheckReport(run);

  return report ? { report } : { failure: `the rules check failed as a tool: ${getRulesCheckFailureText(run)}; ${MISSING_PACKAGES_HINT}` };
}

function getDefects(report) {
  return report.items.filter((item) => item.category === DEFECT);
}

function getStagedDefects(report, waivesTheWordingTestRecords) {
  return getDefects(report).filter((item) => !(waivesTheWordingTestRecords && WORDING_TEST_RECORD_CLASSES.includes(item.className)));
}

function defectRefusalOf(defects, { place }) {
  if (defects.length === 0) {
    return null;
  }

  const defectLines = defects.map((item) => `${item.key}  ${item.className}  ${item.message}`);

  return [`${defects.length} defect(s) in ${place}`, ...defectLines].join("\n");
}

function skippedGuardRefusalOf({ skipped }) {
  const skippedGuards = skipped.filter((skip) => CHECKS_THAT_GUARD_THE_PUBLIC_TREE.includes(skip.check));

  return skippedGuards.length > 0 ? [`${skippedGuards.length} check(s) that keep private files and client words out of the public tree did not run`, ...skipLinesOf(skippedGuards)].join("\n") : null;
}

function skippedCheckRefusalOf({ skipped }) {
  const skippedChecks = skipped.filter((skip) => !isSkippedForTheBook(skip));

  return skippedChecks.length > 0 ? [`${skippedChecks.length} rules check(s) over all files did not run`, ...skipLinesOf(skippedChecks)].join("\n") : null;
}

function skipLinesOf(skippedChecks) {
  return skippedChecks.map((skip) => `SKIPPED  ${skip.check}: ${skip.reason}`);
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
