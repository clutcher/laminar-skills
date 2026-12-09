import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SHARED_SETTINGS_PATH, findRepositoryRoot, readSharedSettings } from "../../run-checklist/scripts/settings/MaintainerSettings.mjs";

const GUARDS_FOLDER_TO_ROOT = "../../../..";
const hooksFolder = path.dirname(fileURLToPath(import.meta.url));

export const REPOSITORY_ROOT = getRepositoryRootOfTheGuards();
export const CHECK_SCRIPT = path.resolve(hooksFolder, "../../run-checklist/scripts/check.mjs");
export { SHARED_SETTINGS_PATH };

export const MISSING_SETUP_HINT = "run /set-up-clone to write the maintainer settings";
export const MISSING_PACKAGES_HINT = "run /set-up-clone to install the packages of .claude/package.json";

export const Decision = Object.freeze({ DENY: "deny", ASK: "ask" });

function getRepositoryRootOfTheGuards() {
  try {
    return findRepositoryRoot(hooksFolder);
  } catch {
    return path.resolve(hooksFolder, GUARDS_FOLDER_TO_ROOT);
  }
}

export function readHookInput() {
  return JSON.parse(fs.readFileSync(0, "utf8"));
}

export function readSharedSettingsOfTheHooks() {
  const sharedSettingsFile = path.join(REPOSITORY_ROOT, SHARED_SETTINGS_PATH);

  if (!fs.existsSync(sharedSettingsFile)) {
    throw new Error(`${SHARED_SETTINGS_PATH} is missing; ${MISSING_SETUP_HINT}`);
  }

  return readSharedSettings(sharedSettingsFile);
}

export function repositoryRootHolding(folder) {
  for (let candidate = folder; ; candidate = path.dirname(candidate)) {
    if (fs.existsSync(path.join(candidate, SHARED_SETTINGS_PATH))) {
      return candidate;
    }

    if (path.dirname(candidate) === candidate) {
      return null;
    }
  }
}

export function writePreToolUseDecision(decision, reason) {
  process.stdout.write(`${JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: decision, permissionDecisionReason: reason } })}\n`);
}

export function runPreToolUseHook(hookBody) {
  try {
    hookBody(readHookInput());
  } catch (error) {
    writePreToolUseDecision(Decision.DENY, `the rules hook failed, so it denies the call: ${error.message}`);
  }
}

export function runPostToolUseHook(hookBody) {
  try {
    hookBody(readHookInput());
  } catch (error) {
    writePostToolUseOutput({ additionalContext: `the rules hook failed and checked nothing: ${error.message}` });
  }
}

export function writePostToolUseOutput({ blockReason, additionalContext }) {
  const output = {
    ...(blockReason ? { decision: "block", reason: blockReason } : {}),
    ...(additionalContext ? { hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext } } : {}),
  };

  if (Object.keys(output).length > 0) {
    process.stdout.write(`${JSON.stringify(output)}\n`);
  }
}
