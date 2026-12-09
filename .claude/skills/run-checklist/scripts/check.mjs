#!/usr/bin/env node
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { CHECKS } from "./checks/index.mjs";
import { findRepositoryRoot, readMaintainerSettings } from "./settings/MaintainerSettings.mjs";
import { RepositoryFiles } from "./files/RepositoryFiles.mjs";
import { applyAllowances } from "./report/Allowances.mjs";
import { CheckReport } from "./report/CheckReport.mjs";

const EXIT_TOOL_FAILURE = 2;
const SEVERITY_OFF = "off";
const toolFolder = path.dirname(fileURLToPath(import.meta.url));
const USAGE = "usage: check.mjs (--file <path> | --staged | --all) [--format text|json] [--root <repository>] [--settings <maintainer-settings.json>] [--local-settings <maintainer-settings.local.json>] [--only <check,...>]";

try {
  process.exitCode = runChecks(readOptions());
} catch (error) {
  process.stderr.write(`ERROR  ${error.message}\n`);
  process.exitCode = EXIT_TOOL_FAILURE;
}

function readOptions() {
  const { values } = parseArgs({
    options: {
      file: { type: "string" },
      staged: { type: "boolean", default: false },
      all: { type: "boolean", default: false },
      format: { type: "string", default: "text" },
      root: { type: "string", default: findRepositoryRoot(toolFolder) },
      settings: { type: "string" },
      "local-settings": { type: "string" },
      only: { type: "string" },
    },
  });
  const chosenModes = [values.file !== undefined, values.staged, values.all].filter(Boolean).length;

  if (chosenModes !== 1 || !["text", "json"].includes(values.format)) {
    throw new Error(USAGE);
  }

  return values;
}

function runChecks(options) {
  const repositoryRoot = path.resolve(options.root);
  const config = readMaintainerSettings({ repositoryRoot, sharedSettingsFile: options.settings && path.resolve(options.settings), localSettingsFile: options["local-settings"] && path.resolve(options["local-settings"]) });
  const files = repositoryFilesFor(options, repositoryRoot, config.scopes);
  const report = new CheckReport();

  const checksThatRan = checksToRun(config, files.mode, options.only);

  for (const check of checksThatRan) {
    check.run({ config, files }, report.recorderFor(check, config.checkSeverities[check.name], config.classSeverities));
  }

  applyAllowances({ report, config, files, checksThatRan });

  process.stdout.write(`${options.format === "json" ? report.asJson() : report.asText()}\n`);

  return report.exitCode();
}

function repositoryFilesFor(options, repositoryRoot, scopes) {
  if (options.all) {
    return RepositoryFiles.forEveryPublishableFile(repositoryRoot, { included: scopes.maintainerFiles, leftOut: scopes.maintainerFilesLeftOut });
  }

  if (options.staged) {
    return RepositoryFiles.forStagedFiles(repositoryRoot);
  }

  return RepositoryFiles.forOneFile(repositoryRoot, options.file);
}

function checksToRun(config, mode, onlyList) {
  const chosenNames = onlyList ? onlyList.split(",") : null;

  return CHECKS
    .filter((check) => check.modes.includes(mode))
    .filter((check) => config.checkSeverities[check.name] !== SEVERITY_OFF)
    .filter((check) => !chosenNames || chosenNames.includes(check.name));
}
