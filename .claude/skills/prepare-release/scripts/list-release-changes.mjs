#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { matchesAnyPattern } from "../../run-checklist/scripts/files/PathPatterns.mjs";
import { agentFileHashesOf } from "../../run-checklist/scripts/records/AgentFileHashes.mjs";
import { AGENT_FILE_RECORD_LINES, lineProblemsOf, readWordingTestRecords, recordsNaming } from "../../run-checklist/scripts/records/WordingTestRecords.mjs";
import { SHARED_SETTINGS_PATH, findMainWorktreeRoot, readSharedSettings } from "../../run-checklist/scripts/settings/MaintainerSettings.mjs";
import { readFrontmatter } from "../../run-checklist/scripts/text/Frontmatter.mjs";

const USAGE = "usage: list-release-changes.mjs [--remote-branch <ref>] [--from <commit>] [--root <repository>]";
const DEFAULT_REMOTE_BRANCH = "origin/main";
const GIT_OUTPUT_LIMIT = 256 * 1024 * 1024;
const OTHER_KIND = "other files";
const PLUGIN_SKILL_FILES = "plugins/laminar/skills/*/SKILL.md";

const Kind = Object.freeze({
  GUIDE_TEXT: "text of the design guide",
  SKILL_TEXT: "other skill text",
  CODE_REVIEW: "code review scripts and workflows",
  DOCUMENT_REVIEW: "document review scripts and workflows",
  OTHER_PLUGIN_CODE: "other plugin code",
  REVIEW_AGENTS: "review agent bodies",
  QUESTION_AGENTS: "question agents",
  DESIGN_AGENTS: "design agents",
  EVALS: "evals",
  FRONT_TEXTS: "README, manifests and citation",
  MAINTAINER_RULES: "maintainer rules",
  MAINTAINER_SKILLS: "maintainer skills",
});

const PATTERNS_BY_KIND = [
  [Kind.QUESTION_AGENTS, ["plugins/laminar/agents/abstraction-review/**"]],
  [Kind.REVIEW_AGENTS, ["plugins/laminar/agents/review/**"]],
  [Kind.DESIGN_AGENTS, ["plugins/laminar/agents/design/**"]],
  [Kind.GUIDE_TEXT, ["plugins/laminar/skills/abstraction-guide/**/*.md"]],
  [Kind.SKILL_TEXT, ["plugins/laminar/skills/**/*.md"]],
  [Kind.DOCUMENT_REVIEW, ["plugins/laminar/skills/review/scripts/**/document/**", "plugins/laminar/skills/review/scripts/abstractions/**", "plugins/laminar/skills/review/analyse-abstractions/**", "plugins/laminar/skills/review/scripts/{ask,checks,cli,document,enrichments,report,results}/**", "plugins/laminar/skills/review/scripts/run-files/{abstractions,sources}/**", "plugins/laminar/workflows/abstraction-review-*.js"]],
  [Kind.CODE_REVIEW, ["plugins/laminar/skills/review/scripts/**", "plugins/laminar/workflows/review-*.js"]],
  [Kind.EVALS, ["plugins/laminar/evals/**"]],
  [Kind.FRONT_TEXTS, ["README.md", "CITATION.cff", ".claude-plugin/**", "plugins/laminar/.claude-plugin/**", "plugins/laminar/plugin.json"]],
  [Kind.OTHER_PLUGIN_CODE, ["plugins/**"]],
  [Kind.MAINTAINER_RULES, ["AGENTS.md", ".claude/rules/**"]],
  [Kind.MAINTAINER_SKILLS, [".claude/skills/**"]],
];

const AGENT_KINDS = [Kind.REVIEW_AGENTS, Kind.QUESTION_AGENTS];

const CONDITIONAL_STEPS = [
  { label: "4, the audit of the agent bodies", kinds: AGENT_KINDS },
  { label: "5, the consistency of the shipped texts", kinds: [Kind.GUIDE_TEXT, Kind.SKILL_TEXT, Kind.DESIGN_AGENTS, ...AGENT_KINDS] },
  { label: "5, the consistency of the maintainer rules", kinds: [Kind.MAINTAINER_RULES] },
  { label: "5, the design guide against the review", kinds: [Kind.GUIDE_TEXT, ...AGENT_KINDS] },
  { label: "6, the full suite of the code review", kinds: [Kind.CODE_REVIEW, Kind.REVIEW_AGENTS] },
  { label: "6, the eval documents", kinds: [Kind.DOCUMENT_REVIEW, ...AGENT_KINDS] },
];

try {
  printReleaseChanges(readOptions());
} catch (error) {
  process.stderr.write(`ERROR  ${error.message}\n`);
  process.exitCode = 2;
}

function readOptions() {
  const { values } = parseArgs({ options: { "remote-branch": { type: "string", default: DEFAULT_REMOTE_BRANCH }, from: { type: "string" }, root: { type: "string", default: process.cwd() } } });
  const root = path.resolve(values.root);
  const settings = readSharedSettings(path.join(root, SHARED_SETTINGS_PATH));
  const pluginManifest = settings.scopes.manifests.plugin;

  return { root, settings, pluginManifest, from: values.from ?? findLastReleaseCommit(root, values["remote-branch"], pluginManifest) };
}

function findLastReleaseCommit(root, remoteBranch, pluginManifest) {
  const commit = readGit(root, ["log", "-1", "--format=%H", "-G", "\"version\"", remoteBranch, "--", pluginManifest]).trim();

  if (commit === "") {
    throw new Error(`no commit of ${remoteBranch} moved the version of ${pluginManifest}; name the last release with --from. ${USAGE}`);
  }

  return commit;
}

function printReleaseChanges({ root, settings, pluginManifest, from }) {
  const filesByKindMap = Map.groupBy(listChangedFiles(root, from), findKind);
  printLine("RELEASED", `${JSON.parse(readTextAt(root, from, pluginManifest)).version} at ${from.slice(0, 8)}`);

  for (const [kind, files] of [...filesByKindMap].sort(([first], [second]) => first.localeCompare(second))) {
    printLine("CHANGED", `${kind}: ${files.length}${formatSkillCounts(files, settings.hostSpec.skillsFolder)}`);
  }

  const changedDescriptions = listSkillsWithAChangedDescription(root, from, [...filesByKindMap.values()].flat());
  changedDescriptions.forEach((skillFile) => printLine("DESCRIPTION", skillFile));

  const agentFiles = AGENT_KINDS.flatMap((kind) => filesByKindMap.get(kind) ?? []);
  const agentFilesWithNoRecord = listAgentFilesWithNoRecord({ root, from, wordingTests: settings.wordingTests, agentFiles });
  agentFilesWithNoRecord.forEach((agentFile) => printLine("NO RECORD", agentFile));

  printLine("STEP", "2, the check and the read of the descriptions: runs");
  printLine("STEP", `2, the trigger eval: ${formatDue(changedDescriptions.length)}`);
  printLine("STEP", "3, the texts of the front page: runs");
  printLine("STEP", `4, the wording-test records: ${agentFilesWithNoRecord.length === 0 ? "none is missing" : `${agentFilesWithNoRecord.length} missing`}`);

  for (const { label, kinds } of CONDITIONAL_STEPS) {
    printLine("STEP", `${label}: ${formatDue(kinds.reduce((sum, kind) => sum + (filesByKindMap.get(kind)?.length ?? 0), 0))}`);
  }
}

function listChangedFiles(root, from) {
  const trackedFiles = readGit(root, ["diff", "--name-only", "--no-renames", from]);
  const untrackedFiles = readGit(root, ["ls-files", "--others", "--exclude-standard"]);

  return `${trackedFiles}\n${untrackedFiles}`.split("\n").filter(Boolean);
}

function findKind(file) {
  return PATTERNS_BY_KIND.find(([, patterns]) => matchesAnyPattern(file, patterns))?.[0] ?? OTHER_KIND;
}

function formatSkillCounts(files, skillsFolder) {
  const skillFiles = files.filter((file) => file.startsWith(`${skillsFolder}/`));
  const counts = [...Map.groupBy(skillFiles, (file) => file.slice(skillsFolder.length + 1).split("/")[0])].map(([skill, filesOfTheSkill]) => `${skill} ${filesOfTheSkill.length}`);

  return counts.length === 0 ? "" : ` (${counts.join(", ")})`;
}

function listSkillsWithAChangedDescription(root, from, files) {
  return files
    .filter((file) => matchesAnyPattern(file, [PLUGIN_SKILL_FILES]))
    .filter((file) => readDescription(readTextAt(root, from, file)) !== readDescription(readTextOnDisk(root, file)));
}

function readDescription(skillText) {
  return skillText === null ? undefined : readFrontmatter(skillText).fields.description;
}

function listAgentFilesWithNoRecord({ root, from, wordingTests, agentFiles }) {
  const records = readWordingTestRecords([root, findMainWorktreeRoot(root)], wordingTests.folders);

  return agentFiles
    .filter((agentFile) => fs.existsSync(path.join(root, agentFile)))
    .map((agentFile) => ({
      agentFile,
      releasedHashes: agentFileHashesOf(readTextAt(root, from, agentFile), wordingTests.behaviourFields),
      hashes: agentFileHashesOf(readTextOnDisk(root, agentFile), wordingTests.behaviourFields),
    }))
    .filter(({ releasedHashes, hashes }) => releasedHashes.bodyHash !== hashes.bodyHash || releasedHashes.behaviourHash !== hashes.behaviourHash)
    .filter(({ agentFile, hashes }) => !hasAWholeRecord(records, agentFile, hashes))
    .map(({ agentFile }) => agentFile);
}

function hasAWholeRecord(records, agentFile, hashes) {
  return recordsNaming(records, { File: agentFile, "New body hash": hashes.bodyHash, "New behaviour hash": hashes.behaviourHash })
    .some((record) => lineProblemsOf(record, AGENT_FILE_RECORD_LINES, { stagedBodyHash: hashes.bodyHash }).length === 0);
}

function readTextAt(root, commit, file) {
  try {
    return execFileSync("git", ["show", `${commit}:${file}`], { cwd: root, encoding: "utf8", maxBuffer: GIT_OUTPUT_LIMIT, stdio: ["ignore", "pipe", "ignore"] });
  } catch {
    return null;
  }
}

function readTextOnDisk(root, file) {
  const filePath = path.join(root, file);

  return fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf8") : null;
}

function formatDue(changedCount) {
  return changedCount === 0 ? "not needed, nothing it reads changed" : `runs, ${changedCount} changed`;
}

function readGit(root, gitArguments) {
  return execFileSync("git", gitArguments, { cwd: root, encoding: "utf8", maxBuffer: GIT_OUTPUT_LIMIT });
}

function printLine(label, value) {
  process.stdout.write(`${label}  ${value}\n`);
}
