import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const BMAD_MARKETPLACE_NAME = "bmad";
export const REQUIRED_BMAD_PLUGIN_NAMES = ["bmad-core-tools@bmad", "bmad-method@bmad"];
const INSTALLED_PLUGINS_FILE = "plugins/installed_plugins.json";

export function readClaudeConfigFolder(environment = process.env) {
  return environment.CLAUDE_CONFIG_DIR || path.join(os.homedir(), ".claude");
}

export function getBmadSettingsProblems(projectSettings) {
  const enabledPlugins = projectSettings.enabledPlugins ?? {};
  const marketplace = projectSettings.extraKnownMarketplaces?.[BMAD_MARKETPLACE_NAME];

  return [
    ...REQUIRED_BMAD_PLUGIN_NAMES.filter((pluginName) => enabledPlugins[pluginName] !== true).map((pluginName) => `${pluginName} is not enabled in .claude/settings.json`),
    ...(marketplace?.autoUpdate === true ? [] : [`auto-update of the marketplace ${BMAD_MARKETPLACE_NAME} is not on in .claude/settings.json; set "autoUpdate": true beside its source`]),
  ];
}

export function getBmadPluginProblems(claudeConfigFolder) {
  const installedFile = path.join(claudeConfigFolder, INSTALLED_PLUGINS_FILE);

  if (!fs.existsSync(installedFile)) {
    return { problems: [], text: `no list of installed plugins at ${installedFile}; the BMad plugins install on the first start of Claude Code in this folder` };
  }

  const installedByName = JSON.parse(fs.readFileSync(installedFile, "utf8")).plugins ?? {};
  const missingNames = REQUIRED_BMAD_PLUGIN_NAMES.filter((pluginName) => (installedByName[pluginName] ?? []).length === 0);

  return {
    problems: missingNames.map((pluginName) => `${pluginName} is not installed; start Claude Code in this folder and trust it, so the marketplace installs it`),
    text: "the BMad plugins are installed, enabled and update themselves",
  };
}
