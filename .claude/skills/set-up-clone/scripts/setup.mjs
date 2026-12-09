#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { LOCAL_SETTINGS_PATH, PROJECTS_FOLDER_PATH, findMainWorktreeRoot, findRepositoryRoot, readMaintainerSettings } from "../../run-checklist/scripts/settings/MaintainerSettings.mjs";
import { checkHooks } from "./check-hooks.mjs";
import { getBmadPluginProblems, getBmadSettingsProblems, readClaudeConfigFolder } from "./check-bmad.mjs";

const PACKAGE_FILE_PATH = ".claude/package.json";
const PACKAGES_FOLDER_PATH = ".claude";
const MINIMUM_PYTHON_MAJOR = 3;
const MINIMUM_PYTHON_MINOR = 11;
const MINIMUM_CLAUDE_CODE_VERSION = "2.1.277";
const BUILD_SLICE_SCRIPT = "build-book-slice.mjs";
const BMAD_INSTALL_MARKER_PATH = "_bmad/scripts/config_utils.py";
const PROJECT_FILE_NAME = "project.json";
const READY = "READY";
const MISSING = "MISSING";
const NOTE = "NOTE";
const FOLDER_OPTION_KEYS = Object.freeze({
  "projects-root": "projectsRoot",
  "gate-folder": "gateFolder",
  "measurement-set-folder": "measurementSetFolder",
  "decider-records-folder": "deciderRecordsFolder",
});

export function getLocalSettingsGiven(options) {
  const localSettings = {};

  if (options["book-root"]) {
    localSettings.book = { root: options["book-root"] };
  }

  for (const [optionName, settingKey] of Object.entries(FOLDER_OPTION_KEYS)) {
    if (options[optionName]) {
      localSettings[settingKey] = options[optionName];
    }
  }

  if (options["excluded-folder"]) {
    localSettings.excluded = { folder: options["excluded-folder"] };
  }

  return localSettings;
}

export function writeLocalSettings(mainWorktreeRoot, localSettings) {
  const localSettingsFile = path.join(mainWorktreeRoot, LOCAL_SETTINGS_PATH);

  if (fs.existsSync(localSettingsFile)) {
    return { written: false, text: `${LOCAL_SETTINGS_PATH} exists in ${mainWorktreeRoot} and stays as it is; edit it by hand to change a value` };
  }

  if (Object.keys(localSettings).length === 0) {
    return { written: false, text: `${LOCAL_SETTINGS_PATH} is absent, and no value was given; run again with --book-root <folder of the book>, which the shared settings cannot know` };
  }

  fs.mkdirSync(path.dirname(localSettingsFile), { recursive: true });
  fs.writeFileSync(localSettingsFile, `${JSON.stringify({ $schema: "./maintainer-settings.schema.json#/$defs/localSettings", ...localSettings }, null, 2)}\n`, { flag: "wx" });

  return { written: true, text: `${LOCAL_SETTINGS_PATH} written in ${mainWorktreeRoot} with ${Object.keys(localSettings).join(", ")}; the shared defaults are not copied` };
}

export function writeProjectFiles(mainWorktreeRoot, projectPaths) {
  return projectPaths.map((projectPath) => {
    const [projectName, repositoryPath] = projectPath.split("=");
    const projectFolder = path.join(mainWorktreeRoot, PROJECTS_FOLDER_PATH, projectName);
    const projectFile = path.join(projectFolder, PROJECT_FILE_NAME);

    if (!projectName || !repositoryPath) {
      return `${NOTE}  --project wants <name>=<path of the repository or of the folder that holds its repositories>, and got ${projectPath}`;
    }

    if (fs.existsSync(projectFile)) {
      return `${NOTE}  ${path.join(PROJECTS_FOLDER_PATH, projectName, PROJECT_FILE_NAME)} exists and stays as it is`;
    }

    fs.mkdirSync(projectFolder, { recursive: true });
    fs.writeFileSync(projectFile, `${JSON.stringify({ path: repositoryPath }, null, 2)}\n`, { flag: "wx" });

    return `${READY}  ${path.join(PROJECTS_FOLDER_PATH, projectName, PROJECT_FILE_NAME)} written`;
  });
}

export function checkNodeVersion(repositoryRoot, runningVersion = process.versions.node) {
  const wantedRange = JSON.parse(fs.readFileSync(path.join(repositoryRoot, PACKAGE_FILE_PATH), "utf8")).engines?.node ?? "";
  const wantedMajor = Number(wantedRange.match(/\d+/)?.[0] ?? 0);
  const runningMajor = Number(runningVersion.split(".")[0]);

  return runningMajor >= wantedMajor
    ? { ready: true, text: `node ${runningVersion} meets ${wantedRange}` }
    : { ready: false, text: `node ${runningVersion} does not meet ${wantedRange}; install a newer node outside this session` };
}

export function checkPythonVersion(versionText) {
  const [, major, minor] = versionText.match(/Python (\d+)\.(\d+)/) ?? [];

  if (!major) {
    return { ready: false, text: "python3 is missing; the BMad scripts and the cost scripts of run-eval need Python 3.11 or later" };
  }

  return Number(major) > MINIMUM_PYTHON_MAJOR || (Number(major) === MINIMUM_PYTHON_MAJOR && Number(minor) >= MINIMUM_PYTHON_MINOR)
    ? { ready: true, text: versionText.trim() }
    : { ready: false, text: `${versionText.trim()} is older than ${MINIMUM_PYTHON_MAJOR}.${MINIMUM_PYTHON_MINOR}; install Python ${MINIMUM_PYTHON_MAJOR}.${MINIMUM_PYTHON_MINOR} or later, which the BMad scripts need` };
}

export function checkPython() {
  const run = spawnSync("python3", ["--version"], { encoding: "utf8" });

  return checkPythonVersion(run.stdout || run.stderr || "");
}

export function readUvVersionText() {
  const run = spawnSync("uv", ["--version"], { encoding: "utf8" });

  return run.status === 0 ? run.stdout.trim() : "";
}

export function checkUv(versionText) {
  return /^uv \d+\.\d+/.test(versionText)
    ? { ready: true, text: versionText }
    : { ready: false, text: "uv is missing; the scripts under _bmad/scripts/ run with uv run, so install uv (https://docs.astral.sh/uv/) outside this session" };
}

export function readListedPlugins() {
  const run = spawnSync("claude", ["plugin", "list", "--json"], { encoding: "utf8" });

  try {
    return run.status === 0 ? JSON.parse(run.stdout) : null;
  } catch {
    return null;
  }
}

export function checkEnabledPlugins(repositoryRoot, listedPlugins) {
  const projectSettings = JSON.parse(fs.readFileSync(path.join(repositoryRoot, ".claude/settings.json"), "utf8"));
  const marketplaces = projectSettings.extraKnownMarketplaces ?? {};
  const enabledNames = Object.entries(projectSettings.enabledPlugins ?? {}).filter(([, isEnabled]) => isEnabled === true).map(([pluginName]) => pluginName);

  if (listedPlugins === null) {
    return { ready: false, text: "claude plugin list --json gave no list; update Claude Code, then run it again" };
  }

  const installedNames = new Set(listedPlugins.filter((plugin) => plugin.enabled && (plugin.scope === "user" || path.resolve(plugin.projectPath ?? "") === path.resolve(repositoryRoot))).map((plugin) => plugin.id));
  const problems = enabledNames.filter((pluginName) => !installedNames.has(pluginName)).map((pluginName) => {
    const marketplaceName = pluginName.split("@")[1];
    const source = marketplaces[marketplaceName]?.source?.repo;
    const addCommand = source ? `claude plugin marketplace add ${source}, then ` : "";

    return `${pluginName} is enabled in .claude/settings.json but not installed on this machine, so it does not load; run ${addCommand}claude plugin install ${pluginName} --scope project, check git status after, and run /reload-plugins`;
  });

  return { ready: problems.length === 0, text: problems.length === 0 ? `${enabledNames.join(", ")} installed` : problems.join("; ") };
}

export function readClaudeCodeVersionText() {
  const run = spawnSync("claude", ["--version"], { encoding: "utf8" });

  return run.status === 0 ? run.stdout.trim() : "";
}

export function checkClaudeCodeVersion(versionText) {
  const runningVersion = versionText.match(/\d+\.\d+\.\d+/)?.[0];

  if (!runningVersion) {
    return { ready: false, text: `claude --version gave no version; install Claude Code ${MINIMUM_CLAUDE_CODE_VERSION} or later, which reads AGENTS.md by default` };
  }

  return compareVersions(runningVersion, MINIMUM_CLAUDE_CODE_VERSION) >= 0
    ? { ready: true, text: `Claude Code ${runningVersion} reads AGENTS.md by default` }
    : { ready: false, text: `Claude Code ${runningVersion} is older than ${MINIMUM_CLAUDE_CODE_VERSION} and does not read AGENTS.md by default, so a session here starts without the rules of the repository; update Claude Code outside this session` };
}

function compareVersions(leftVersion, rightVersion) {
  const leftParts = leftVersion.split(".").map(Number);
  const rightParts = rightVersion.split(".").map(Number);
  const differentIndex = leftParts.findIndex((part, index) => part !== rightParts[index]);

  return differentIndex === -1 ? 0 : leftParts[differentIndex] - rightParts[differentIndex];
}

function installPackages(repositoryRoot) {
  const run = spawnSync("npm", ["ci", "--prefix", PACKAGES_FOLDER_PATH], { cwd: repositoryRoot, encoding: "utf8" });

  return run.status === 0
    ? { ready: true, text: "npm ci --prefix .claude installed the packages" }
    : { ready: false, text: `npm ci --prefix .claude failed: ${(run.stderr || run.error?.message || "").trim().split("\n").slice(-3).join(" ")}` };
}

export function listProjects(config) {
  if (config.projects.length === 0) {
    return [`${NOTE}  no registered project under ${PROJECTS_FOLDER_PATH}; the folder <name> alone registers <projectsRoot>/<name>, and its words.txt and project.json are optional`];
  }

  return config.projects.flatMap((project) => {
    const projectName = path.basename(project.folder);

    if (!project.isRegistered) {
      return [`${MISSING}  project ${projectName}: no git repository at or below ${project.repositoryPath}`];
    }

    return [
      `${READY}  project ${projectName}: ${project.repositories.length} ${project.repositories.length === 1 ? "repository" : "repositories"} at or below ${project.repositoryPath}`,
      ...project.repositories.filter((repository) => repository.relativePath !== "").map((repository) => `${READY}    repository ${projectName}/${repository.relativePath}`),
    ];
  });
}

function buildBookSlice(repositoryRoot, config) {
  const sliceFile = path.join(repositoryRoot, config.vocabulary.bookSlice);

  if (!config.book.found || !fs.existsSync(config.book.glossaryFile)) {
    return fs.existsSync(sliceFile)
      ? { ready: true, text: `the tracked slice at ${config.vocabulary.bookSlice} is used; building it is skipped, because no glossary file was found (a book with a glossary, or build-book-slice.mjs --glossary <file>)` }
      : { ready: false, text: `the tracked slice ${config.vocabulary.bookSlice} is missing and no glossary file was found to build it` };
  }

  const run = spawnSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), BUILD_SLICE_SCRIPT), "--root", repositoryRoot], { encoding: "utf8" });

  return run.status === 0
    ? { ready: true, text: `glossary slice built: ${run.stdout.trim().split("\n").at(-1)}` }
    : { ready: false, text: `the glossary slice failed: ${(run.stderr || run.stdout).trim().split("\n").at(-1)}` };
}

export function checkBmad(repositoryRoot, claudeConfigFolder) {
  const projectSettings = JSON.parse(fs.readFileSync(path.join(repositoryRoot, ".claude/settings.json"), "utf8"));
  const plugins = getBmadPluginProblems(claudeConfigFolder);
  const problems = [...getBmadSettingsProblems(projectSettings), ...plugins.problems];

  return { ready: problems.length === 0, text: problems.length === 0 ? plugins.text : problems.join("; ") };
}

export function checkBmadInstall(repositoryRoot) {
  const installedFile = path.join(repositoryRoot, BMAD_INSTALL_MARKER_PATH);

  return fs.existsSync(installedFile)
    ? { ready: true, text: `${BMAD_INSTALL_MARKER_PATH} exists` }
    : { ready: false, text: `${BMAD_INSTALL_MARKER_PATH} is missing; the plugins alone do not install BMad in this project, so run /bmad setup in Claude Code, BMad's own install` };
}

export function runSetup(repositoryRoot, options, probes = { claudeConfigFolder: readClaudeConfigFolder(), claudeCodeVersionText: readClaudeCodeVersionText(), uvVersionText: readUvVersionText(), listedPlugins: readListedPlugins() }) {
  const mainWorktreeRoot = findMainWorktreeRoot(repositoryRoot);
  const lines = [];
  const report = (result, label) => lines.push(`${result.ready ? READY : MISSING}  ${label}: ${result.text}`);
  const nodeResult = checkNodeVersion(repositoryRoot);
  report(nodeResult, "node");
  report(checkPython(), "python3");
  report(checkUv(probes.uvVersionText ?? readUvVersionText()), "uv");
  report(checkClaudeCodeVersion(probes.claudeCodeVersionText ?? readClaudeCodeVersionText()), "claude code");

  if (nodeResult.ready && !options["skip-packages"]) {
    report(installPackages(repositoryRoot), "packages");
  }

  const localSettingsResult = writeLocalSettings(mainWorktreeRoot, getLocalSettingsGiven(options));
  lines.push(`${localSettingsResult.written ? READY : NOTE}  local settings: ${localSettingsResult.text}`);
  lines.push(...writeProjectFiles(mainWorktreeRoot, options.project ?? []));

  const config = readSettingsOrNull(repositoryRoot, lines);

  if (config) {
    lines.push(...listProjects(config));
    report(options["skip-slice"] ? { ready: true, text: "skipped by --skip-slice" } : buildBookSlice(repositoryRoot, config), "glossary slice");
  }

  report(checkEnabledPlugins(repositoryRoot, probes.listedPlugins === undefined ? readListedPlugins() : probes.listedPlugins), "plugins");

  const bmadResult = checkBmad(repositoryRoot, probes.claudeConfigFolder);
  report(bmadResult.ready ? checkBmadInstall(repositoryRoot) : bmadResult, "bmad");

  const hooks = checkHooks(repositoryRoot);
  report({ ready: hooks.problems.length === 0, text: hooks.problems.length === 0 ? `${hooks.entryCount} hook command(s) resolve and the git guard denies its fixed inputs` : hooks.problems.join("; ") }, "hooks");

  return { lines, missingCount: lines.filter((line) => line.startsWith(MISSING)).length };
}

function readSettingsOrNull(repositoryRoot, lines) {
  try {
    return readMaintainerSettings({ repositoryRoot });
  } catch (error) {
    lines.push(`${MISSING}  settings: ${error.message}`);
    return null;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values: options } = parseArgs({
    options: {
      root: { type: "string" },
      "book-root": { type: "string" },
      "projects-root": { type: "string" },
      "gate-folder": { type: "string" },
      "measurement-set-folder": { type: "string" },
      "decider-records-folder": { type: "string" },
      "excluded-folder": { type: "string" },
      project: { type: "string", multiple: true },
      "skip-packages": { type: "boolean" },
      "skip-slice": { type: "boolean" },
    },
  });
  const repositoryRoot = options.root ? path.resolve(options.root) : findRepositoryRoot(path.dirname(fileURLToPath(import.meta.url)));
  const { lines, missingCount } = runSetup(repositoryRoot, options);

  process.stdout.write(`${lines.join("\n")}\n${missingCount === 0 ? "Setup is complete." : `${missingCount} item(s) are still missing; read the lines marked ${MISSING}.`}\n`);
  process.exitCode = missingCount === 0 ? 0 : 1;
}
