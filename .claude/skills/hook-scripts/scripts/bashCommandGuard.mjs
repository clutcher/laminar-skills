#!/usr/bin/env node
import path from "node:path";
import { Decision, REPOSITORY_ROOT, runPreToolUseHook, writePreToolUseDecision } from "./HookIo.mjs";
import { gitInvocationOf } from "./rules/GitInvocation.mjs";
import { gitRulingOf } from "./rules/GitRules.mjs";
import { readGuardGitSettings } from "./rules/GitSettings.mjs";
import { processDenialOf } from "./rules/ProcessRules.mjs";
import { removeDenialOf } from "./rules/RemoveRules.mjs";
import { executedCommandsOf } from "./shell/ExecutedCommands.mjs";

const ASKED_REASON_SEPARATOR = "; ";

runPreToolUseHook((hookInput) => {
  if (hookInput.tool_name !== "Bash" || typeof hookInput.tool_input?.command !== "string") {
    return;
  }

  const { gitSettings, configProblem } = readGuardGitSettings(REPOSITORY_ROOT);
  const ruling = strictestRulingOf(hookInput.tool_input.command, {
    isSubagent: Boolean(hookInput.agent_id),
    sessionFolder: hookInput.cwd ?? process.cwd(),
    gitSettings,
  });

  if (ruling) {
    writePreToolUseDecision(ruling.decision, configProblem ? `${ruling.reason}; ${configProblem}` : ruling.reason);
  }
});

function strictestRulingOf(commandText, commandContext) {
  const rulings = executedCommandsOf(commandText).map((command) => rulingOf(command, commandContext)).filter(Boolean);
  const denial = rulings.find((ruling) => ruling.decision === Decision.DENY);

  if (denial) {
    return denial;
  }

  const askedReasons = [...new Set(rulings.map((ruling) => ruling.reason))];
  return askedReasons.length > 0 ? { decision: Decision.ASK, reason: askedReasons.join(ASKED_REASON_SEPARATOR) } : null;
}

function rulingOf({ words, appendsInputWords, isInWaitLoop }, { isSubagent, sessionFolder, gitSettings }) {
  const invocation = gitInvocationOf(words);

  if (invocation) {
    return gitRulingOf(invocation, { isSubagent, workingFolder: path.resolve(sessionFolder, invocation.workingFolder ?? "."), gitSettings, appendsInputWords });
  }

  const denialReason = removeDenialOf(words) ?? processDenialOf(words, { isInWaitLoop });
  return denialReason ? { decision: Decision.DENY, reason: denialReason } : null;
}
