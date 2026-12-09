#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { isInScope } from "../../run-checklist/scripts/files/PathPatterns.mjs";
import { Decision, REPOSITORY_ROOT, SHARED_SETTINGS_PATH, readSharedSettingsOfTheHooks, runPreToolUseHook, writePreToolUseDecision } from "./HookIo.mjs";

runPreToolUseHook((hookInput) => {
  const filePath = hookInput.tool_input?.file_path;

  if (hookInput.tool_name !== "Write" || typeof filePath !== "string" || fs.existsSync(filePath)) {
    return;
  }

  const settings = readSharedSettingsOfTheHooks();
  const relativePath = path.relative(REPOSITORY_ROOT, path.resolve(filePath)).split(path.sep).join("/");
  const shippedPatterns = [...settings.shipped.prose, ...settings.shipped.code, ...settings.shipped.evals];

  if (relativePath.startsWith(settings.hooks.shippedNewFileFolder) && !isInScope(relativePath, shippedPatterns, settings.shipped.notShipped)) {
    writePreToolUseDecision(
      Decision.ASK,
      `the new file ${relativePath} is under ${settings.hooks.shippedNewFileFolder} and matches no shipped form of ${SHARED_SETTINGS_PATH}, so the next push publishes it; a private file goes under .workspace/ (AGENTS.md, The .gitignore denies by default)`,
    );
  }
});
