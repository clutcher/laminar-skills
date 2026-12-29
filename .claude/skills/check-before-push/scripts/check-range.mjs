#!/usr/bin/env node
// The per-line publish check of a range of commits; see README.md beside this file.
// It runs only reading git subcommands (log, show, diff, rev-parse) and never prints a matched text.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { findRepositoryRoot, readMaintainerSettings } from "../../run-checklist/scripts/settings/MaintainerSettings.mjs";
import { lineNumbersHoldingWholeWord } from "../../run-checklist/scripts/text/LineSearch.mjs";

const EMPTY_TREE = "4b825dc642cb6eb9a060e54bf8d69288fbee4904";
const PUBLISHED_ROOT_FILES = ["LICENSE", "LICENSE-CC-BY-4.0", "README.md", "CITATION.cff", "AGENTS.md", ".gitignore", ".gitattributes"];
const PUBLISHED_FOLDERS = ["plugins/", ".claude/", ".github/", "docs/", "_bmad/", "_bmad-output/"];
const PUBLISHED_NESTED_FILES = [".claude-plugin/marketplace.json"];
const EVAL_RESULTS_PATTERN = /^plugins\/laminar\/evals\/results\//;
const PRIVATE_PATH_PATTERN = /(^|\/)\.workspace\/|^\.claude\/(settings\.local\.json|maintainer-settings\.local\.json|worktrees\/|node_modules\/|agents\/design-text-designer\.md$|agents\/ab-arm-)|(^|\/)node_modules\/|\.user\.toml$/;
const PATH_START = String.raw`(?<=^|[\s"'\x60(=:,])`;
const MACHINE_PATH_PATTERN = new RegExp(String.raw`${PATH_START}(\/home\/|\/tmp\/claude|\/Users\/)|(^|[^A-Za-z0-9_])[A-Za-z]:\\{1,2}[A-Za-z0-9_]`);
const TMP_PATH_PATTERN = new RegExp(String.raw`${PATH_START}\/tmp\/(?!laminar-review\/)`);
const EMAIL_PATTERN = /(?<![A-Za-z0-9._%+-])[A-Za-z0-9][A-Za-z0-9._%+-]*@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+)/g;
const FICTIONAL_MAIL_DOMAIN_PATTERN = /(^|\.)(example\.(com|org|net)|example|test|invalid|localhost)$/i;
const SESSION_ID_PATTERN = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i;
const REPOSITORY_SLUG = "/laminar-skills";
// The website of the book has the user name as its domain, such as https://name.dev/book, so the name may stand there and only there.
const DOMAIN_ENDING_PATTERN = /^\.[a-z]{2,}(?:[/)\s]|$)/;
// GitHub reads the code owner from this file by handle, which is also the owner of the repository address, so the user name may stand here only.
const USER_NAME_ALLOWED_PATH = "docs/CODEOWNERS";
const MANIFEST_PATHS = { plugin: "plugins/laminar/.claude-plugin/plugin.json", copilotPlugin: "plugins/laminar/plugin.json", marketplace: ".claude-plugin/marketplace.json" };
const MARKETPLACE_ENTRY = "laminar";

const range = readRangeArguments(process.argv.slice(2));
const startedAt = Date.now();
const repositoryRoot = range.root ?? findRepositoryRoot(path.dirname(fileURLToPath(import.meta.url)));
const searchTerms = readSearchTerms(repositoryRoot);
const commits = listCommits(range);
const defectCountsByClass = {};
let commitsWithDefects = 0;

commits.forEach((commit, index) => {
  const findings = findCommitDefects(commit, searchTerms);
  addToCounts(defectCountsByClass, findings);

  if (findings.length > 0) {
    commitsWithDefects += 1;
  }

  printCommitResult(index + 1, commit, findings);
});

const rangeDefects = [...findAuthorEmailDefects(range), ...findTreeDefects(range.to)];
addToCounts(defectCountsByClass, rangeDefects);
printRangeResult(rangeDefects);

const defectCount = sumCounts(defectCountsByClass);
const seconds = ((Date.now() - startedAt) / 1000).toFixed(1);
console.log(`TOTAL ${commits.length} commits, ${commits.length - commitsWithDefects} PASS, ${commitsWithDefects} with defects, ${rangeDefects.length} range defects, ${defectCount} defects${formatCounts(defectCountsByClass)}, ${seconds} s`);
process.exit(defectCount > 0 ? 1 : 0);

function readRangeArguments(argumentList) {
  const fromIndex = argumentList.indexOf("--from");
  const toIndex = argumentList.indexOf("--to");
  const rootIndex = argumentList.indexOf("--root");

  if (fromIndex < 0 || toIndex < 0 || !argumentList[fromIndex + 1] || !argumentList[toIndex + 1]) {
    console.error("usage: node .claude/skills/check-before-push/scripts/check-range.mjs --from <commit> --to <commit> [--root <repository>]");
    process.exit(2);
  }

  return { from: argumentList[fromIndex + 1], to: argumentList[toIndex + 1], root: rootIndex < 0 ? null : path.resolve(argumentList[rootIndex + 1]) };
}

function readSearchTerms(root) {
  const config = readMaintainerSettings({ repositoryRoot: root });

  if (config.excluded && !fs.existsSync(config.excluded.folder)) {
    console.error("STOP: no excluded folder at the path of excluded.folder of the local settings");
    process.exit(2);
  }

  return {
    clientWords: config.clientWords.map((clientWord) => clientWord.word),
    bannedStrings: config.bannedStrings,
    excludedFileNames: config.excluded ? listExcludedFileNames(config.excluded) : new Set(),
    userName: os.userInfo().username,
  };
}

function listExcludedFileNames(excluded) {
  const excludedFileNames = new Set();

  for (const entry of fs.readdirSync(excluded.folder, { withFileTypes: true, recursive: true })) {
    if (entry.isFile() && !excluded.namesThatAreNotExcludedFiles.includes(entry.name)) {
      excludedFileNames.add(entry.name);
    }
  }

  return excludedFileNames;
}

function listCommits({ from, to }) {
  return runGit(["log", "--reverse", "--format=%H", `${from}..${to}`])
    .split("\n")
    .filter((line) => line !== "");
}

function findCommitDefects(commit, terms) {
  const defects = [];
  const message = runGit(["log", "-1", "--format=%B", commit]);
  message.split("\n").forEach((line, index) => defects.push(...findLineDefects(line, terms, `message:${index + 1}`)));

  for (const change of listChangedPaths(commit)) {
    defects.push(...findPathDefects(change, terms));
  }

  for (const addedLine of listAddedLines(commit)) {
    defects.push(...findLineDefects(addedLine.text, terms, `${addedLine.path}:${addedLine.lineNumber}`));
  }

  return defects;
}

function listChangedPaths(commit) {
  const fields = runGit(["show", "--format=", "--name-status", "-z", "-M", "--diff-merges=first-parent", commit]).split("\0");
  const changes = [];
  let index = 0;

  while (index < fields.length && fields[index] !== "") {
    const status = fields[index];
    const pathCount = /^[RC]/.test(status) ? 2 : 1;
    const paths = fields.slice(index + 1, index + 1 + pathCount);
    changes.push({ status: status[0], path: paths[paths.length - 1] });
    index += 1 + pathCount;
  }

  return changes;
}

function findPathDefects(change, terms) {
  const defects = [];
  const isPublished = PUBLISHED_ROOT_FILES.includes(change.path)
    || PUBLISHED_NESTED_FILES.includes(change.path)
    || PUBLISHED_FOLDERS.some((folder) => change.path.startsWith(folder));

  if (!isPublished || PRIVATE_PATH_PATTERN.test(change.path) || EVAL_RESULTS_PATTERN.test(change.path)) {
    defects.push({ place: `${change.path} (${change.status})`, defectClass: "private-path" });
  }

  if (terms.excludedFileNames.has(path.posix.basename(change.path))) {
    defects.push({ place: `${path.posix.dirname(change.path)}/<name withheld> (${change.status})`, defectClass: "excluded-name-path" });
  }

  defects.push(...findLineDefects(change.path, terms, `path ${change.status}`).filter((defect) => defect.defectClass !== "excluded-name"));

  return defects;
}

function listAddedLines(commit) {
  const patch = runGit(["show", "--format=", "--text", "-U0", "-M", "--no-color", "--no-ext-diff", "--diff-merges=first-parent", "--src-prefix=a/", "--dst-prefix=b/", commit]);
  const addedLines = [];
  let currentPath = null;
  let inHunk = false;
  let nextLineNumber = 0;

  for (const line of patch.split("\n")) {
    if (line.startsWith("diff --git ")) {
      inHunk = false;
      currentPath = null;
    } else if (!inHunk && line.startsWith("+++ ")) {
      currentPath = readPatchPath(line.slice(4));
    } else if (line.startsWith("@@")) {
      inHunk = true;
      nextLineNumber = Number(line.match(/\+(\d+)/)[1]);
    } else if (inHunk && line.startsWith("+")) {
      addedLines.push({ path: currentPath, lineNumber: nextLineNumber, text: line.slice(1) });
      nextLineNumber += 1;
    }
  }

  return addedLines;
}

function readPatchPath(patchPath) {
  const unquotedPath = patchPath.startsWith("\"") ? JSON.parse(patchPath) : patchPath;

  return unquotedPath.replace(/^b\//, "");
}

function findLineDefects(text, terms, place) {
  const defectClasses = [];
  const lowerText = text.toLowerCase();

  if (terms.clientWords.some((clientWord) => lineNumbersHoldingWholeWord(text, clientWord).length > 0)) {
    defectClasses.push("client-word");
  }

  if (terms.bannedStrings.some((bannedString) => text.includes(bannedString))) {
    defectClasses.push("banned-string");
  }

  if ([...terms.excludedFileNames].some((fileName) => holdsWholeName(text, fileName))) {
    defectClasses.push("excluded-name");
  }

  if (MACHINE_PATH_PATTERN.test(text) || TMP_PATH_PATTERN.test(text)) {
    defectClasses.push("machine-path");
  }

  if (!place.startsWith(`${USER_NAME_ALLOWED_PATH}:`) && holdsUserNameOutsidePublicAddresses(text, terms.userName)) {
    defectClasses.push("user-name");
  }

  if ([...text.matchAll(EMAIL_PATTERN)].some((match) => !isFictionalOrNoReplyEmail(match[0]))) {
    defectClasses.push("email");
  }

  if (SESSION_ID_PATTERN.test(text)) {
    defectClasses.push("session-id");
  }

  return defectClasses.map((defectClass) => ({ place, defectClass }));
}

function holdsWholeName(text, fileName) {
  let index = text.indexOf(fileName);

  while (index >= 0) {
    const before = text[index - 1] ?? "";
    const after = text[index + fileName.length] ?? "";

    if (!/[\w.-]/.test(before) && !/[\w-]/.test(after)) {
      return true;
    }

    index = text.indexOf(fileName, index + 1);
  }

  return false;
}

// The login counts only as a whole word, with the boundary of lineNumbersHoldingWholeWord, so a login such as node or dev does not flag ordinary text.
function holdsUserNameOutsidePublicAddresses(text, userName) {
  const escapedUserName = userName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const wholeWordPattern = new RegExp(`(?<![\\p{L}\\p{N}])${escapedUserName}(?![\\p{L}\\p{N}])`, "giu");
  const lowerText = text.toLowerCase();

  return [...text.matchAll(wholeWordPattern)].some((match) => {
    const textBefore = lowerText.slice(0, match.index);
    const textAfter = lowerText.slice(match.index + userName.length);
    const isRepositoryOwner = textBefore.endsWith("github.com/") || textAfter.startsWith(REPOSITORY_SLUG);
    const isWebsiteOfTheOwner = textBefore.endsWith("https://") && DOMAIN_ENDING_PATTERN.test(textAfter);

    return !isRepositoryOwner && !isWebsiteOfTheOwner;
  });
}

function findAuthorEmailDefects({ from, to }) {
  const knownEmails = new Set([...listEmailsOfHistory(from), ...listSessionEmails()]);
  const unknownEmails = new Set(listEmailsOfHistory(`${from}..${to}`).filter((email) => !knownEmails.has(email) && !isFictionalOrNoReplyEmail(email)));

  if (unknownEmails.size === 0) {
    return [];
  }

  return [{ place: `${unknownEmails.size} author or committer email(s) in the range stand in neither the history of --from nor the git config of this session`, defectClass: "author-email" }];
}

function listEmailsOfHistory(revisionRange) {
  return runGit(["log", "--format=%ae%n%ce", revisionRange]).split("\n").filter((line) => line !== "");
}

function listSessionEmails() {
  try {
    return [runGit(["config", "user.email"]).trim()].filter((email) => email !== "");
  } catch {
    return [];
  }
}

function isFictionalOrNoReplyEmail(email) {
  const domain = email.split("@")[1] ?? "";

  return FICTIONAL_MAIL_DOMAIN_PATTERN.test(domain) || /(^|\.)noreply\.github\.com$/i.test(domain) || email === "noreply@github.com";
}

function findTreeDefects(to) {
  const trackedPaths = runGit(["diff", "--name-only", "-z", "--no-renames", EMPTY_TREE, to]).split("\0").filter((line) => line !== "");
  const defects = [];

  for (const trackedPath of trackedPaths) {
    const isPublished = PUBLISHED_ROOT_FILES.includes(trackedPath)
      || PUBLISHED_NESTED_FILES.includes(trackedPath)
      || PUBLISHED_FOLDERS.some((folder) => trackedPath.startsWith(folder));

    if (!isPublished || PRIVATE_PATH_PATTERN.test(trackedPath) || EVAL_RESULTS_PATTERN.test(trackedPath)) {
      defects.push({ place: `${trackedPath} (tracked at --to)`, defectClass: "tree-private-path" });
    }
  }

  const rootFiles = trackedPaths.filter((trackedPath) => !trackedPath.includes("/")).sort();

  if (rootFiles.join("\n") !== [...PUBLISHED_ROOT_FILES].sort().join("\n")) {
    defects.push({ place: `root of --to holds ${rootFiles.length} files, not the ${PUBLISHED_ROOT_FILES.length} published ones`, defectClass: "tree-root-files" });
  }

  const manifestVersions = readManifestVersions(to);

  if (new Set(Object.values(manifestVersions)).size !== 1) {
    defects.push({ place: `manifest versions at --to: ${formatCounts(manifestVersions)}`, defectClass: "tree-manifest-versions" });
  }

  return defects;
}

function readManifestVersions(to) {
  const plugin = JSON.parse(runGit(["show", `${to}:${MANIFEST_PATHS.plugin}`]));
  const copilotPlugin = JSON.parse(runGit(["show", `${to}:${MANIFEST_PATHS.copilotPlugin}`]));
  const marketplace = JSON.parse(runGit(["show", `${to}:${MANIFEST_PATHS.marketplace}`]));
  const marketplaceEntry = marketplace.plugins.find((entry) => entry.name === MARKETPLACE_ENTRY);

  return { plugin: plugin.version, copilotPlugin: copilotPlugin.version, marketplace: marketplaceEntry?.version };
}

function addToCounts(countsByClass, defects) {
  for (const defect of defects) {
    countsByClass[defect.defectClass] = (countsByClass[defect.defectClass] ?? 0) + 1;
  }
}

function printCommitResult(number, commit, defects) {
  const defectCountsOfCommit = {};
  addToCounts(defectCountsOfCommit, defects);
  const verdict = defects.length === 0 ? "PASS" : `DEFECT${formatCounts(defectCountsOfCommit)}`;
  console.log(`#${number} ${commit.slice(0, 8)} ${verdict}`);

  for (const finding of defects) {
    console.log(`    ${finding.defectClass}  ${finding.place}`);
  }
}

function sumCounts(countsByClass) {
  return Object.values(countsByClass).reduce((sum, count) => sum + count, 0);
}

function printRangeResult(defects) {
  if (defects.length === 0) {
    console.log("RANGE author emails, tracked tree, root files, manifest versions: PASS");
    return;
  }

  for (const defect of defects) {
    console.log(`RANGE ${defect.defectClass}  ${defect.place}`);
  }
}

function formatCounts(countsByName) {
  const entries = Object.entries(countsByName);

  return entries.length === 0 ? "" : ` (${entries.map(([name, count]) => `${name}=${count}`).join(", ")})`;
}

function runGit(argumentList) {
  return execFileSync("git", ["-C", repositoryRoot, ...argumentList], { encoding: "utf8", maxBuffer: 1024 * 1024 * 1024 });
}
