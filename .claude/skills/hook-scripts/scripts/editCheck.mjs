#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { isInScope } from "../../run-checklist/scripts/files/PathPatterns.mjs";
import { changedLineNumbersOf } from "./ChangedLines.mjs";
import { readSharedSettings } from "../../run-checklist/scripts/settings/MaintainerSettings.mjs";
import { CHECK_SCRIPT, SHARED_SETTINGS_PATH, repositoryRootHolding, runPostToolUseHook, writePostToolUseOutput } from "./HookIo.mjs";

const EDITING_TOOLS = ["Write", "Edit", "MultiEdit"];
const EXIT_TOOL_FAILURE = 2;
const DEFECT = "DEFECT";
const ADVISORY = "ADVISORY";

runPostToolUseHook((hookInput) => {
  const filePath = hookInput.tool_input?.file_path;

  if (!EDITING_TOOLS.includes(hookInput.tool_name) || typeof filePath !== "string") {
    return;
  }

  const absolutePath = path.resolve(hookInput.cwd ?? process.cwd(), filePath);
  const repositoryRoot = repositoryRootHolding(path.dirname(absolutePath));

  if (!repositoryRoot || !fs.existsSync(absolutePath)) {
    return;
  }

  const { shipped, hooks } = readSharedSettings(path.join(repositoryRoot, SHARED_SETTINGS_PATH));
  const relativePath = path.relative(repositoryRoot, absolutePath).split(path.sep).join("/");

  if (!isInScope(relativePath, [...shipped.prose, ...shipped.code, ...shipped.evals], shipped.notShipped)) {
    return;
  }

  const isAdvisoryShown = hooks?.editCheck?.advisoriesOnChangedLinesOnly
    ? standsOnALineOf(changedLineNumbersOf({ hookInput, absolutePath, relativePath, repositoryRoot }))
    : () => true;

  answerFromTheFileCheck({ absolutePath, relativePath, repositoryRoot, isAdvisoryShown });
});

function standsOnALineOf(changedLineNumbers) {
  return (item) => {
    const lineNumber = Number(item.key.slice(item.key.lastIndexOf(":") + 1));

    return !Number.isInteger(lineNumber) || changedLineNumbers.has(lineNumber);
  };
}

function answerFromTheFileCheck({ absolutePath, relativePath, repositoryRoot, isAdvisoryShown }) {
  const run = spawnSync(
    process.execPath,
    [CHECK_SCRIPT, "--file", absolutePath, "--format", "json", "--root", repositoryRoot],
    { cwd: repositoryRoot, encoding: "utf8" },
  );

  if (run.status === EXIT_TOOL_FAILURE || run.status === null) {
    writePostToolUseOutput({ additionalContext: `the rules check of ${relativePath} failed as a tool and checked nothing: ${(run.stderr || run.error?.message || "").trim()}` });
    return;
  }

  const { items } = JSON.parse(run.stdout);
  const defects = items.filter((item) => item.category === DEFECT);
  const advisories = items.filter((item) => item.category === ADVISORY).filter(isAdvisoryShown);

  writePostToolUseOutput({
    blockReason: defects.length > 0 ? [`the edit of ${relativePath} left ${defects.length} defect(s); fix each one now`, ...defects.map(itemLineOf)].join("\n") : null,
    additionalContext: advisories.length > 0 ? [`the rules check of ${relativePath} gives ${advisories.length} advisory item(s); read each one`, ...advisories.map(itemLineOf)].join("\n") : null,
  });
}

function itemLineOf(item) {
  return `${item.key}  ${item.className}  ${item.message}`;
}
