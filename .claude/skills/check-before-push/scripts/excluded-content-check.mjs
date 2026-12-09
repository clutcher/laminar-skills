#!/usr/bin/env node
// Counts the added lines of a commit range that repeat text of the excluded files; prints counts and commit ids only, never a matched text.
//
// Match rule: a line is normalized by lowercasing, dropping leading list, heading and quote marks, and collapsing every run of non-letter, non-digit characters to 1 space.
// A normalized added line of 40 or more characters that equals a normalized line of an excluded file counts as a line match.
// Any run of 12 consecutive words of an added line that also stands, in the same order, in an excluded file counts as a shingle match.
// The excluded files are the files of the excluded folder of the local settings, except the names of excluded.namesThatAreNotExcludedFiles.
// A line that only imports or declares a package names a public library, so it is left out on both sides.
// Text that is already public is subtracted from each excluded file before the compare: every line and run of words that also stands in the tree at the start of the range, or in the manuscript of the book (book.root of the settings; where the book is not set up, that subtraction is skipped and a line says so).
// With --locate it also prints the place of each match, as the commit, path:line and the number of the excluded file, never the matched text.
// Usage: node excluded-content-check.mjs <repository> <range> [--locate]   (exit 1 on a match, 2 on a missing excluded folder)
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { findRepositoryRoot, readMaintainerSettings } from "../../run-checklist/scripts/settings/MaintainerSettings.mjs";

const FEWEST_LINE_CHARACTERS = 40;
const SHINGLE_WORDS = 12;
const EXIT_MATCH = 1;
const EXIT_USAGE = 2;
const LEADING_MARKS = /^[\s>#*+\-\d.)]+/;
const NON_ALPHANUMERIC_RUN = /[^a-z0-9]+/g;
const IMPORT_LINE_PATTERNS = [
  /^(import|package|using)\s+(static\s+)?[\w$.*]+(\s+as\s+[\w$]+)?;?$/,
  /^from\s+[\w.]+\s+import\s+[\w$.*, ()]+$/,
  /^import\s*(["'`]|[{*\w][^;]*\bfrom\s+["'`])/,
];
const EMBEDDED_IMPORT_PATTERN = /\b(import|package)\s+(static\s+)?[\w$.*]+;/g;
const HUNK_START = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/;
const NEW_FILE_PREFIX = "+++ ";
const NEW_FILE_PATH_PREFIX = "+++ b/";
const LOCATE_OPTION = "--locate";
export const COMMIT_MESSAGE_PLACE = "commit message";

export function normalizeLine(line) {
  return line.toLowerCase().replace(LEADING_MARKS, "").replace(NON_ALPHANUMERIC_RUN, " ").trim();
}

export function isImportLine(line) {
  const trimmedLine = line.trim();

  return IMPORT_LINE_PATTERNS.some((pattern) => pattern.test(trimmedLine));
}

// A line of code in a string, such as a test that holds a Java file, may carry import statements among other text.
export function dropEmbeddedImports(line) {
  return line.replace(EMBEDDED_IMPORT_PATTERN, " ");
}

export function listShingles(words) {
  const shingles = new Set();

  for (let start = 0; start + SHINGLE_WORDS <= words.length; start += 1) {
    shingles.add(words.slice(start, start + SHINGLE_WORDS).join(" "));
  }

  return shingles;
}

export function readExcludedTexts(excludedFiles) {
  return excludedFiles.map((excludedFile) => buildTextIndex([fs.readFileSync(excludedFile, "utf8")]));
}

// The lines and the runs of words of the given texts; each text is 1 file, so a run of words never crosses 2 files.
export function buildTextIndex(texts) {
  const lines = new Set();
  const shingles = new Set();

  for (const text of texts) {
    const normalizedLines = text.split(/\r?\n/).filter((line) => !isImportLine(line)).map((line) => normalizeLine(dropEmbeddedImports(line)));

    normalizedLines.filter((line) => line.length >= FEWEST_LINE_CHARACTERS).forEach((line) => lines.add(line));
    listShingles(normalizedLines.join(" ").split(/\s+/).filter(Boolean)).forEach((shingle) => shingles.add(shingle));
  }

  return { lines, shingles };
}

// Text that is public already cannot leak: it is removed from each excluded text, and the removed counts are returned per excluded text.
export function removePublicText(excludedTexts, publicText) {
  const removedCounts = [];
  const remainingTexts = excludedTexts.map((excludedText) => {
    const lines = new Set([...excludedText.lines].filter((line) => !publicText.lines.has(line)));
    const shingles = new Set([...excludedText.shingles].filter((shingle) => !publicText.shingles.has(shingle)));
    removedCounts.push({ lines: excludedText.lines.size - lines.size, shingles: excludedText.shingles.size - shingles.size });

    return { lines, shingles };
  });

  return { remainingTexts, removedCounts };
}

export function readTreeTexts(repository, commit) {
  const paths = git(repository, ["ls-tree", "-r", "--full-tree", "--name-only", "-z", commit]).split("\0").filter(Boolean);
  const output = execFileSync("git", ["-C", repository, "cat-file", "--batch"], { input: paths.map((treePath) => `${commit}:${treePath}\n`).join(""), maxBuffer: 1024 * 1024 * 1024 });
  const texts = [];
  let offset = 0;

  while (offset < output.length) {
    const headerEnd = output.indexOf(10, offset);
    const [, type, size] = output.toString("utf8", offset, headerEnd).split(" ");
    const bodyStart = headerEnd + 1;

    if (type === "blob") {
      texts.push(output.toString("utf8", bodyStart, bodyStart + Number(size)));
    }

    offset = bodyStart + Number(size ?? 0) + 1;
  }

  return texts;
}

export function readManuscriptTexts(manuscriptFolder) {
  return fs.readdirSync(manuscriptFolder, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
    .map((entry) => fs.readFileSync(path.join(entry.parentPath, entry.name), "utf8"));
}

export function listExcludedFiles({ folder, namesThatAreNotExcludedFiles }) {
  return fs.readdirSync(folder, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && !namesThatAreNotExcludedFiles.includes(entry.name))
    .map((entry) => path.join(entry.parentPath, entry.name))
    .sort();
}

// Each added line with its place: the commit message for a line of the message, read apart from the diff so a message line that starts with - is compared too, or the path and line number in the new file.
export function listAddedLines(repository, commit) {
  return [...listMessageLines(repository, commit), ...listAddedDiffLines(repository, commit)];
}

function listMessageLines(repository, commit) {
  return git(repository, ["log", "-1", "--format=%B", commit]).split("\n").map((text) => ({ place: COMMIT_MESSAGE_PLACE, text }));
}

function listAddedDiffLines(repository, commit) {
  const shown = git(repository, ["show", "--text", "-U0", "--format=", commit]);
  const addedLines = [];
  let filePath = null;
  let lineNumber = 0;

  for (const line of shown.split("\n")) {
    const hunkStart = HUNK_START.exec(line);

    if (line.startsWith(NEW_FILE_PREFIX)) {
      filePath = line.startsWith(NEW_FILE_PATH_PREFIX) ? line.slice(NEW_FILE_PATH_PREFIX.length) : null;
    } else if (hunkStart) {
      lineNumber = Number(hunkStart[1]);
    } else if (line.startsWith("+")) {
      addedLines.push({ place: `${filePath}:${lineNumber}`, text: line.slice(1) });
      lineNumber += 1;
    }
  }

  return addedLines;
}

export function countMatches(repository, commitRange, excludedTexts) {
  const commits = git(repository, ["log", "--reverse", "--format=%H", commitRange]).split(/\s+/).filter(Boolean);
  const lineMatches = excludedTexts.map(() => 0);
  const shingleMatches = excludedTexts.map(() => 0);
  const commitsWithAMatch = [];
  const matchPlaces = [];

  for (const commit of commits) {
    let commitMatches = 0;

    for (const addedLine of listAddedLines(repository, commit).filter((line) => !isImportLine(line.text))) {
      const normalized = normalizeLine(dropEmbeddedImports(addedLine.text));
      const lineShingles = listShingles(normalized.split(/\s+/).filter(Boolean));

      excludedTexts.forEach((excludedText, index) => {
        if (normalized.length >= FEWEST_LINE_CHARACTERS && excludedText.lines.has(normalized)) {
          lineMatches[index] += 1;
          commitMatches += 1;
          matchPlaces.push({ commit: commit.slice(0, 8), place: addedLine.place, excludedFile: index + 1, kind: "line" });
        }

        if ([...lineShingles].some((shingle) => excludedText.shingles.has(shingle))) {
          shingleMatches[index] += 1;
          commitMatches += 1;
          matchPlaces.push({ commit: commit.slice(0, 8), place: addedLine.place, excludedFile: index + 1, kind: "shingle" });
        }
      });
    }

    if (commitMatches > 0) {
      commitsWithAMatch.push(`${commit.slice(0, 8)}=${commitMatches}`);
    }
  }

  return { commitCount: commits.length, lineMatches, shingleMatches, commitsWithAMatch, matchPlaces };
}

function git(repository, gitArguments) {
  return execFileSync("git", ["-C", repository, ...gitArguments], { encoding: "utf8", maxBuffer: 1024 * 1024 * 1024 });
}

function readPublicText(repository, commitRange, book) {
  const startCommit = commitRange.includes("..") ? commitRange.split("..")[0] : "";
  const texts = [];

  if (startCommit === "") {
    process.stdout.write("public text of the start commit not subtracted: the range names no start commit\n");
  } else {
    texts.push(...readTreeTexts(repository, startCommit));
  }

  if (book.found) {
    texts.push(...readManuscriptTexts(book.manuscriptFolder));
  } else {
    process.stdout.write(`public text of the book not subtracted: ${book.reason}\n`);
  }

  return buildTextIndex(texts);
}

function readLiveConfig() {
  return readMaintainerSettings({ repositoryRoot: findRepositoryRoot(path.dirname(fileURLToPath(import.meta.url))) });
}

export function main(argumentList, readConfig = readLiveConfig) {
  const locatesMatches = argumentList.includes(LOCATE_OPTION);
  const [repository, commitRange] = argumentList.filter((argument) => argument !== LOCATE_OPTION);

  if (!repository || !commitRange) {
    process.stderr.write("usage: node excluded-content-check.mjs <repository> <range> [--locate]\n");
    return EXIT_USAGE;
  }

  const config = readConfig();

  if (!config.excluded) {
    process.stdout.write("SKIPPED: no excluded list in the local settings, 0 excluded files compared; only the run of a person who holds the excluded files compares against them\n");
    return 0;
  }

  if (!fs.existsSync(config.excluded.folder)) {
    process.stderr.write("STOP: no excluded folder at the path of excluded.folder of the local settings\n");
    return EXIT_USAGE;
  }

  const readTexts = readExcludedTexts(listExcludedFiles(config.excluded));
  const { remainingTexts: excludedTexts, removedCounts } = removePublicText(readTexts, readPublicText(repository, commitRange, config.book));
  const result = countMatches(repository, commitRange, excludedTexts);

  process.stdout.write(`RANGE ${commitRange}: ${result.commitCount} commit(s)\n`);
  excludedTexts.forEach((_, index) => process.stdout.write(`excluded file ${index + 1}: public lines removed ${removedCounts[index].lines}, public word runs removed ${removedCounts[index].shingles}, line matches ${result.lineMatches[index]}, shingle matches ${result.shingleMatches[index]}\n`));
  process.stdout.write(`commits with a match: ${result.commitsWithAMatch.length > 0 ? result.commitsWithAMatch.join(", ") : "none"}\n`);

  if (locatesMatches) {
    result.matchPlaces.forEach((match) => process.stdout.write(`MATCH ${match.commit} ${match.place}: ${match.kind} match of excluded file ${match.excludedFile}\n`));
  }

  return result.commitsWithAMatch.length > 0 ? EXIT_MATCH : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
