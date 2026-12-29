#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { parse as parseYaml } from "yaml";
import { listSkillFolderNames } from "../../run-checklist/scripts/files/PluginFiles.mjs";
import { SHARED_SETTINGS_PATH, readSharedSettings } from "../../run-checklist/scripts/settings/MaintainerSettings.mjs";

const README_FILE = "README.md";
const CITATION_FILE = "CITATION.cff";
const EVALS_FOLDER = "plugins/laminar/evals";
const WORKFLOWS_FOLDER = "plugins/laminar/workflows";
const LICENCE_HEADING = "## Licence";
const SCRIPT_SUFFIX = ".mjs";
const NEXT_SECTION = "\n## ";
const EVAL_SCRIPTS = `${EVALS_FOLDER}/*${SCRIPT_SUFFIX}`;
const NODE_VERSION_FILE = ".claude/package.json";
const NODE_VERSION_OF_THE_README = /Node\.js (\d+) or later/;
const RESULTS_FOLDER = "results";
const EXTERNAL_LINK = /^[a-z]+:/;
const MARKDOWN_LINK = /\]\(([^)\s]+)\)/g;
const PATH_SPAN = /`((?:plugins|docs|\.claude\/skills|_bmad|_bmad-output)\/[^`\s<>*]*)`/g;
const PLUGIN_NAME_SPAN = /laminar:([a-z][a-z-]*)/g;
const WORKFLOW_NAME = /name: ["']([a-z-]+)["']/;
const HEADING_LINE = /^#+ (.+)$/gm;

try {
  const defects = listDefects(readOptions());
  defects.forEach(({ className, place, message }) => process.stdout.write(`DEFECT  ${className}  ${place}  ${message}\n`));
  process.stdout.write(`TOTAL  ${defects.length} defects\n`);
  process.exitCode = defects.length === 0 ? 0 : 1;
} catch (error) {
  process.stderr.write(`ERROR  ${error.message}\n`);
  process.exitCode = 2;
}

function readOptions() {
  const { values } = parseArgs({ options: { root: { type: "string", default: process.cwd() }, "next-version": { type: "string" } } });
  const root = path.resolve(values.root);
  const { scopes, hostSpec } = readSharedSettings(path.join(root, SHARED_SETTINGS_PATH));
  const manifests = readManifests(root, scopes.manifests);

  return {
    root,
    manifests,
    version: values["next-version"] ?? manifests[0].content.version,
    readmeText: readText(root, README_FILE),
    skillsFolder: hostSpec.skillsFolder,
    skillNames: listSkillFolderNames(root, hostSpec.skillsFolder),
  };
}

function readManifests(root, { plugin, copilotPlugin, marketplace, marketplaceEntry }) {
  return [
    { path: plugin, content: JSON.parse(readText(root, plugin)) },
    { path: copilotPlugin.path, content: JSON.parse(readText(root, copilotPlugin.path)) },
    { path: marketplace, content: JSON.parse(readText(root, marketplace)).plugins.find((entry) => entry.name === marketplaceEntry) },
  ];
}

function listDefects(release) {
  return [
    ...listDifferentManifestDescriptions(release),
    ...listSkillsTheReadmeLeavesOut(release),
    ...listUnknownPluginNames(release),
    ...listMissingPaths(release),
    ...listBrokenLinks(release),
    ...listEvalFoldersTheReadmeLeavesOut(release),
    ...listCodeTheLicenceLeavesOut(release),
    ...listNodeVersionDifferences(release),
    ...listMissingReleaseNotes(release),
    ...listCitationDifferences(release),
  ];
}

function listDifferentManifestDescriptions({ manifests: [pluginManifest, ...otherManifests] }) {
  return otherManifests
    .filter((manifest) => manifest.content.description !== pluginManifest.content.description)
    .map((manifest) => createDefect("manifest-description-differs", manifest.path, `its description is not the one of ${pluginManifest.path}`));
}

function listSkillsTheReadmeLeavesOut({ readmeText, skillNames }) {
  return skillNames
    .filter((skillName) => !readmeText.includes(`\`laminar:${skillName}\``) && !readmeText.includes(`\`${skillName}\``))
    .map((skillName) => createDefect("skill-not-in-readme", README_FILE, `no line names the skill ${skillName}`));
}

function listUnknownPluginNames({ root, readmeText, skillNames }) {
  const knownNames = new Set([...skillNames, ...listWorkflowNames(root)]);

  return findPlaces(readmeText, PLUGIN_NAME_SPAN)
    .filter(({ value }) => !knownNames.has(value))
    .map(({ value, place }) => createDefect("unknown-plugin-name", place, `the plugin holds no skill and no workflow ${value}`));
}

function listWorkflowNames(root) {
  return listNames(root, WORKFLOWS_FOLDER)
    .map((name) => WORKFLOW_NAME.exec(readText(root, `${WORKFLOWS_FOLDER}/${name}`))?.[1])
    .filter(Boolean);
}

function listMissingPaths({ root, readmeText }) {
  return findPlaces(readmeText, PATH_SPAN)
    .filter(({ value }) => !fs.existsSync(path.join(root, value)))
    .map(({ value, place }) => createDefect("path-not-found", place, `${value} does not exist`));
}

function listBrokenLinks({ root, readmeText }) {
  return findPlaces(readmeText, MARKDOWN_LINK)
    .filter(({ value }) => !EXTERNAL_LINK.test(value) && !leadsToATarget(root, value))
    .map(({ value, place }) => createDefect("broken-link", place, `${value} leads to no file or heading`));
}

function leadsToATarget(root, link) {
  const [file, anchor] = link.split("#");
  const targetFile = path.join(root, file === "" ? README_FILE : file);

  if (!fs.existsSync(targetFile)) {
    return false;
  }

  return anchor === undefined || listHeadingAnchors(fs.readFileSync(targetFile, "utf8")).includes(anchor);
}

function listHeadingAnchors(markdownText) {
  return [...markdownText.matchAll(HEADING_LINE)].map(([, heading]) => heading.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").trim().replace(/\s/g, "-"));
}

function listEvalFoldersTheReadmeLeavesOut({ root, readmeText }) {
  return fs.readdirSync(path.join(root, EVALS_FOLDER), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== RESULTS_FOLDER)
    .filter((entry) => !readmeText.includes(`\`${entry.name}/\``))
    .map((entry) => createDefect("eval-folder-not-in-readme", README_FILE, `no line names the eval cases under ${entry.name}/`));
}

function listCodeTheLicenceLeavesOut({ root, readmeText, skillsFolder, skillNames }) {
  const licenceStart = readmeText.indexOf(LICENCE_HEADING);
  const nextSection = readmeText.indexOf(NEXT_SECTION, licenceStart + LICENCE_HEADING.length);
  const licenceText = licenceStart < 0 ? "" : readmeText.slice(licenceStart, nextSection < 0 ? undefined : nextSection);
  const codeFolders = skillNames.flatMap((skillName) => listCodeFolders(root, `${skillsFolder}/${skillName}`)).map((folder) => `${folder}/`);

  return [...codeFolders, EVAL_SCRIPTS]
    .filter((codePath) => !licenceText.includes(codePath))
    .map((codePath) => createDefect("code-not-in-licence", README_FILE, `the section Licence does not list ${codePath} as code`));
}

function listCodeFolders(root, skillFolder) {
  return listNames(root, skillFolder)
    .map((name) => `${skillFolder}/${name}`)
    .filter((folder) => fs.statSync(path.join(root, folder)).isDirectory())
    .filter((folder) => fs.readdirSync(path.join(root, folder), { recursive: true }).some((name) => name.endsWith(SCRIPT_SUFFIX)));
}

function listNodeVersionDifferences({ root, readmeText }) {
  const nodeRange = JSON.parse(readText(root, NODE_VERSION_FILE)).engines.node;
  const readmeRange = `>=${NODE_VERSION_OF_THE_README.exec(readmeText)?.[1]}`;

  return readmeRange === nodeRange ? [] : [createDefect("node-version-differs", README_FILE, `it does not ask for the Node.js version ${nodeRange} of ${NODE_VERSION_FILE}`)];
}

function listMissingReleaseNotes({ readmeText, version }) {
  return readmeText.includes(`\n### ${version}\n`) ? [] : [createDefect("release-notes-missing", README_FILE, `the release notes hold no section ${version}`)];
}

function listCitationDifferences({ root, readmeText, manifests: [pluginManifest] }) {
  const citation = parseYaml(readText(root, CITATION_FILE));
  const differences = [
    [citation["repository-code"] === pluginManifest.content.homepage, `repository-code is not the homepage of ${pluginManifest.path}`],
    [readmeText.startsWith(`# ${citation.title}\n`), `title is not the title of ${README_FILE}`],
    [citation.license.join(" AND ") === pluginManifest.content.license, `license is not the license of ${pluginManifest.path}`],
  ];

  return differences.filter(([isEqual]) => !isEqual).map(([, message]) => createDefect("citation-differs", CITATION_FILE, message));
}

function findPlaces(text, pattern) {
  return text.split("\n").flatMap((line, index) => [...line.matchAll(pattern)].map((match) => ({ value: match[1], place: `${README_FILE}:${index + 1}` })));
}

function listNames(root, folder) {
  return fs.readdirSync(path.join(root, folder));
}

function readText(root, file) {
  return fs.readFileSync(path.join(root, file), "utf8");
}

function createDefect(className, place, message) {
  return { className, place, message };
}
