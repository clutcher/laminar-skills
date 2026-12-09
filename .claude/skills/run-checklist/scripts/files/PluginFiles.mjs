import fs from "node:fs";
import path from "node:path";

const SKILL_FILE_NAME = "SKILL.md";

export function skillFilesPatternOf(skillsFolder) {
  return `${skillsFolder}/*/${SKILL_FILE_NAME}`;
}

export function skillTextsPatternOf(skillsFolder) {
  return `${skillsFolder}/**/*.md`;
}

export function skillFolderNameOf(relativePath, skillsFolder) {
  return relativePath.slice(skillsFolder.length + 1).split("/")[0];
}

export function skillFilePathOf(relativePath, skillsFolder) {
  return `${skillsFolder}/${skillFolderNameOf(relativePath, skillsFolder)}/${SKILL_FILE_NAME}`;
}

export function listSkillFolderNames(repositoryRoot, skillsFolder) {
  const skillsFolderPath = path.join(repositoryRoot, skillsFolder);

  if (!fs.existsSync(skillsFolderPath)) {
    return [];
  }

  return fs.readdirSync(skillsFolderPath, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(skillsFolderPath, entry.name, SKILL_FILE_NAME)))
    .map((entry) => entry.name);
}

export function agentFilePathsOf(pluginManifestPath, pluginManifestText) {
  const pluginFolder = path.posix.dirname(path.posix.dirname(pluginManifestPath));
  const agentEntries = JSON.parse(pluginManifestText).agents ?? [];

  return agentEntries.map((agentEntry) => path.posix.join(pluginFolder, agentEntry));
}
