#!/usr/bin/env node
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { SHARED_SETTINGS_PATH, readSharedSettings } from "../../run-checklist/scripts/settings/MaintainerSettings.mjs";

const PLUGIN_MANIFEST = "plugins/laminar/.claude-plugin/plugin.json";
const MARKETPLACE_MANIFEST = ".claude-plugin/marketplace.json";
const MARKETPLACE_ENTRY_NAME = "laminar";
const DEFAULT_CONTRACT = ".claude/skills/move-the-version/data/consumer-contract.md";
const PLUGIN_FOLDER = "plugins/laminar";
const REVIEW_SCRIPTS_FOLDER = "plugins/laminar/skills/review/scripts";
const SKILLS_SOURCE_PREFIX = "skills/";
const CONFIRMED_ROWS_HEADING = "## Confirmed by a reader";
const TABLE_HEAD_START = "| Format ";
const CELL_SEPARATOR = " | ";
const VALIDATED_FOLDERS = [".", PLUGIN_FOLDER];
const SOURCE_FILE_PATTERN = /\.(mjs|js|md)$/;
const VERSION_PATTERN = /^(\d+)\.(\d+)\.(\d+)$/;
const EXIT_CLEAN = 0;
const EXIT_DEFECT = 1;
const EXIT_TOOL_FAILURE = 2;
const USAGE = "usage: release.mjs (--patch | --minor) [--write] [--no-validate] [--root <repository>] [--contract <consumer-contract.md>] [--settings <maintainer-settings.json>]";

try {
  process.exitCode = runRelease(readOptions());
} catch (error) {
  process.stderr.write(`ERROR  ${error.message}\n`);
  process.exitCode = EXIT_TOOL_FAILURE;
}

function readOptions() {
  const { values } = parseArgs({
    options: {
      patch: { type: "boolean", default: false },
      minor: { type: "boolean", default: false },
      write: { type: "boolean", default: false },
      "no-validate": { type: "boolean", default: false },
      root: { type: "string", default: process.cwd() },
      contract: { type: "string" },
      settings: { type: "string" },
    },
  });

  if (values.patch === values.minor) {
    throw new Error(USAGE);
  }

  return {
    releaseKind: values.patch ? "patch" : "minor",
    writesTheVersion: values.write,
    validatesTheManifests: !values["no-validate"],
    repositoryRoot: path.resolve(values.root),
    contractFile: path.resolve(values.root, values.contract ?? DEFAULT_CONTRACT),
    copilotManifest: readCopilotManifestEntry(path.resolve(values.root, values.settings ?? SHARED_SETTINGS_PATH)),
  };
}

function readCopilotManifestEntry(sharedSettingsFile) {
  const copilotManifest = readSharedSettings(sharedSettingsFile).scopes?.manifests?.copilotPlugin;

  if (typeof copilotManifest?.path !== "string" || typeof copilotManifest?.required !== "boolean") {
    throw new Error(`scopes.manifests.copilotPlugin of ${sharedSettingsFile} is not { "path": <text>, "required": <true or false> }`);
  }

  return copilotManifest;
}

function runRelease(options) {
  if (isMissingAndRequired(options.repositoryRoot, options.copilotManifest)) {
    printLine("DEFECT", `${options.copilotManifest.path} does not exist, and the maintainer settings require it; add it before a release`);
    return EXIT_DEFECT;
  }

  const manifestVersions = readManifestVersions(options.repositoryRoot, options.copilotManifest);
  printLine("VERSION", manifestVersions.map((manifestVersion) => `${manifestVersion.path} ${manifestVersion.version}`).join(" · "));

  if (!haveOneVersion(manifestVersions)) {
    printLine("DEFECT", "the manifests name different versions; make them equal before a release");
    return EXIT_DEFECT;
  }

  const currentVersion = manifestVersions[0].version;
  const proposedVersion = proposeNextVersion(currentVersion, options.releaseKind);
  printLine("PROPOSED", `${proposedVersion} (${options.releaseKind})`);

  if (options.writesTheVersion) {
    writeVersion(options.repositoryRoot, options.copilotManifest, manifestVersions, proposedVersion);
    printLine("WRITTEN", `${proposedVersion} in ${manifestVersions.map((manifestVersion) => manifestVersion.path).join(", ")}`);
  }

  const validationPassed = options.validatesTheManifests ? validateManifests(options.repositoryRoot) : true;
  printContractRowsOfTheRelease(options.repositoryRoot, options.contractFile);

  return validationPassed ? EXIT_CLEAN : EXIT_DEFECT;
}

function isMissingAndRequired(repositoryRoot, copilotManifest) {
  return copilotManifest.required && !fs.existsSync(path.join(repositoryRoot, copilotManifest.path));
}

function readManifestVersions(repositoryRoot, copilotManifest) {
  const pluginManifest = readJson(path.join(repositoryRoot, PLUGIN_MANIFEST));
  const marketplaceManifest = readJson(path.join(repositoryRoot, MARKETPLACE_MANIFEST));
  const marketplaceEntry = (marketplaceManifest.plugins ?? []).find((plugin) => plugin.name === MARKETPLACE_ENTRY_NAME);

  if (!marketplaceEntry) {
    throw new Error(`${MARKETPLACE_MANIFEST} holds no plugin named ${MARKETPLACE_ENTRY_NAME}`);
  }

  const requiredVersions = [
    { path: PLUGIN_MANIFEST, version: pluginManifest.version },
    { path: MARKETPLACE_MANIFEST, version: marketplaceEntry.version },
  ];
  const copilotManifestFile = path.join(repositoryRoot, copilotManifest.path);

  if (!fs.existsSync(copilotManifestFile)) {
    return requiredVersions;
  }

  return [...requiredVersions, { path: copilotManifest.path, version: readJson(copilotManifestFile).version }];
}

function haveOneVersion(manifestVersions) {
  return manifestVersions.every((manifestVersion) => manifestVersion.version === manifestVersions[0].version);
}

function proposeNextVersion(currentVersion, releaseKind) {
  const parts = VERSION_PATTERN.exec(currentVersion ?? "");

  if (!parts) {
    throw new Error(`the version ${currentVersion} is not in the form MAJOR.MINOR.PATCH`);
  }

  const [major, minor, patch] = parts.slice(1).map(Number);

  return releaseKind === "minor" ? `${major}.${minor + 1}.0` : `${major}.${minor}.${patch + 1}`;
}

function writeVersion(repositoryRoot, copilotManifest, manifestVersions, nextVersion) {
  for (const manifestVersion of manifestVersions) {
    const manifestFile = path.join(repositoryRoot, manifestVersion.path);
    const manifestText = fs.readFileSync(manifestFile, "utf8");
    fs.writeFileSync(manifestFile, replaceVersionAfter(manifestText, findVersionSearchStart(manifestVersion.path, manifestText), manifestVersion.version, nextVersion));
  }

  const writtenVersions = readManifestVersions(repositoryRoot, copilotManifest);

  if (!writtenVersions.every((writtenVersion) => writtenVersion.version === nextVersion)) {
    throw new Error(`the manifests read ${writtenVersions.map((writtenVersion) => writtenVersion.version).join(", ")} after the write of ${nextVersion}`);
  }
}

function findVersionSearchStart(manifestPath, manifestText) {
  return manifestPath === MARKETPLACE_MANIFEST ? findMarketplaceEntryStart(manifestText) : 0;
}

function findMarketplaceEntryStart(marketplaceText) {
  const entryName = new RegExp(`"name"\\s*:\\s*"${MARKETPLACE_ENTRY_NAME}"`);
  const entryStart = marketplaceText.search(entryName);

  if (entryStart < 0) {
    throw new Error(`${MARKETPLACE_MANIFEST} holds no plugin named ${MARKETPLACE_ENTRY_NAME}`);
  }

  return entryStart;
}

function replaceVersionAfter(text, startIndex, currentVersion, nextVersion) {
  const versionField = new RegExp(`("version"\\s*:\\s*")${escapeForPattern(currentVersion)}(")`, "g");
  versionField.lastIndex = startIndex;
  const match = versionField.exec(text);

  if (!match) {
    throw new Error(`no version field ${currentVersion} found to replace`);
  }

  return `${text.slice(0, match.index)}${match[1]}${nextVersion}${match[2]}${text.slice(match.index + match[0].length)}`;
}

function validateManifests(repositoryRoot) {
  return VALIDATED_FOLDERS
    .map((folder) => validateManifestFolder(repositoryRoot, folder))
    .every(Boolean);
}

function validateManifestFolder(repositoryRoot, folder) {
  const validation = spawnSync("claude", ["plugin", "validate", folder], { cwd: repositoryRoot, encoding: "utf8" });

  if (validation.error) {
    throw new Error(`claude plugin validate ${folder} could not run: ${validation.error.message}`);
  }

  const passed = validation.status === 0;
  printLine("VALIDATE", `${folder} ${passed ? "passed" : `failed: ${firstLineOf(validation.stderr || validation.stdout)}`}`);

  return passed;
}

function printContractRowsOfTheRelease(repositoryRoot, contractFile) {
  if (!fs.existsSync(contractFile)) {
    printLine("SKIPPED", `contract rows: no consumer contract at ${contractFile}`);
    return;
  }

  const lastReleaseCommit = findLastReleaseCommit(repositoryRoot);

  if (!lastReleaseCommit) {
    printLine("SKIPPED", `contract rows: no commit changed the version of ${PLUGIN_MANIFEST}`);
    return;
  }

  printLine("SINCE", lastReleaseCommit);

  const changedFiles = new Set(listFilesChangedSince(repositoryRoot, lastReleaseCommit));
  const touchedRows = readConfirmedRows(fs.readFileSync(contractFile, "utf8"))
    .map((row) => ({ format: row.format, changedSources: row.sources.map(repositoryPathOf).filter((source) => changedFiles.has(source)) }))
    .filter((row) => row.changedSources.length > 0);

  new Set(touchedRows.flatMap((row) => row.changedSources)).forEach((source) => printLine("CHANGED SOURCE", source));
  touchedRows.forEach((row) => printLine("ROW", row.format));
  printLine("ROWS", `${touchedRows.length === 0 ? "none" : touchedRows.length} touched`);
}

function findLastReleaseCommit(repositoryRoot) {
  return readGit(repositoryRoot, ["log", "-1", "--format=%H", "-G", "\"version\"", "--", PLUGIN_MANIFEST]).trim() || null;
}

function listFilesChangedSince(repositoryRoot, commit) {
  const changedTrackedFiles = readGit(repositoryRoot, ["diff", "--name-only", commit]);
  const untrackedFiles = readGit(repositoryRoot, ["ls-files", "--others", "--exclude-standard"]);

  return `${changedTrackedFiles}\n${untrackedFiles}`.split("\n").filter(Boolean);
}

function repositoryPathOf(source) {
  return source.startsWith(SKILLS_SOURCE_PREFIX) ? `${PLUGIN_FOLDER}/${source}` : `${REVIEW_SCRIPTS_FOLDER}/${source}`;
}

function readConfirmedRows(contractText) {
  const lines = contractText.split("\n");
  const sectionStart = lines.indexOf(CONFIRMED_ROWS_HEADING);

  if (sectionStart < 0) {
    return [];
  }

  const sectionLength = lines.slice(sectionStart + 1).findIndex((line) => line.startsWith("## "));
  const sectionLines = lines.slice(sectionStart + 1, sectionLength < 0 ? undefined : sectionStart + 1 + sectionLength);

  return sectionLines
    .filter((line) => line.startsWith("| ") && !line.startsWith(TABLE_HEAD_START))
    .map(readContractRow);
}

function readContractRow(line) {
  const cells = line.replace(/^\| /, "").replace(/ \|$/, "").split(CELL_SEPARATOR);

  return { format: cells[0].trim(), sources: readSourcePaths(cells[cells.length - 1]) };
}

function readSourcePaths(sourceCell) {
  return [...sourceCell.matchAll(/`([^`]+)`/g)]
    .map((match) => match[1])
    .filter((span) => SOURCE_FILE_PATTERN.test(span));
}

function readGit(repositoryRoot, gitArguments) {
  return execFileSync("git", gitArguments, { cwd: repositoryRoot, encoding: "utf8" });
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function escapeForPattern(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function firstLineOf(text) {
  return (text ?? "").trim().split("\n")[0];
}

function printLine(label, value) {
  process.stdout.write(`${label}  ${value}\n`);
}
