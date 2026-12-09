#!/usr/bin/env node
// The scope of a publish-readiness review: the files that a range adds or changes, by area and kind, and with --sweep the places of each line that a reviewer must read.
// It runs only the reading git subcommands diff and show, and prints places and classes, never a matched text.
import { execFileSync } from "node:child_process";
import path from "node:path";

const AREAS = [
  { name: "plugin", prefixes: ["plugins/"] },
  { name: "maintainer", prefixes: [".claude/", ".github/"] },
  { name: "records", prefixes: ["docs/"] },
  { name: "bmad", prefixes: ["_bmad/", "_bmad-output/"] },
];
const ROOT_AREA = "root";
const KINDS = [
  { name: "fixture", test: (filePath) => /(^|\/)fixtures\//.test(filePath) || filePath.startsWith("plugins/laminar/evals/") },
  { name: "test", test: (filePath) => /(^|\/)tests\/|\.test\.|(^|\/)test_[^/]*\.py$/.test(filePath) },
  { name: "script", test: (filePath) => /\.(mjs|cjs|js|ts|py|sh)$/.test(filePath) },
  { name: "prose", test: (filePath) => /\.md$/.test(filePath) },
  { name: "data", test: (filePath) => /\.(json|toml|ya?ml|csv|cff|txt|sarif)$/.test(filePath) },
];
const OTHER_KIND = "other";
const SWEPT_KINDS = new Set(["prose", "script", "data", "test", OTHER_KIND]);
const SWEEP_PATTERNS = {
  secret: /sk-ant|ghp_|github_pat|AKIA[0-9A-Z]{12}|BEGIN [A-Z ]*PRIVATE KEY|password\s*[:=]/,
  money: /\$[0-9]/,
  date: /\b20\d\d-\d\d-\d\d\b/,
  "commit-id": /\b(?=[0-9a-f]*[a-f])(?=[0-9a-f]*[0-9])[0-9a-f]{7,40}\b/,
  "issue-number": /(^|[^\w&])#\d{2,}\b|\bPR ?\d+\b|\b(?!DLW?-|REQ-|UTF-|ISO-|BY-)[A-Z]{2,}-\d+\b/,
  "local-path": /\.workspace\/|(^|[^\w-])reports\//,
  leftover: /\b(TODO|FIXME|XXX|HACK)\b/,
  "project-hint": /\bclients?\b|backend only|real project|reference (case|project)|private notes|local notes|peer session/i,
  "gendered-word": /\b(his|himself|her|hers|herself)\b/i,
  "harsh-word": /\b(lazy|stupid|sloppy|naive|dumb|junk|garbage|idiot\w*|incompeten\w*|amateur\w*|messy|nonsense|silly|terrible|ugly|cult|dogma\w*)\b/i,
  "quoted-count": /\b\d+ files\b|\b\d+ of \d+\b/,
};
const STATUSES_IN_SCOPE = new Set(["A", "M"]);

const scopeArguments = readScopeArguments(process.argv.slice(2));
const changedFiles = listChangedFiles(scopeArguments);

printFilesByAreaAndKind(changedFiles);
if (scopeArguments.sweep) {
  printSweepPlaces(changedFiles.filter((file) => SWEPT_KINDS.has(file.kind)), scopeArguments);
}

function readScopeArguments(argumentList) {
  const fromIndex = argumentList.indexOf("--from");
  const toIndex = argumentList.indexOf("--to");
  const rootIndex = argumentList.indexOf("--root");

  if (fromIndex < 0 || toIndex < 0 || !argumentList[fromIndex + 1] || !argumentList[toIndex + 1]) {
    console.error("usage: node .claude/skills/check-before-push/scripts/list-review-scope.mjs --from <commit> --to <commit> [--root <repository>] [--sweep]");
    process.exit(2);
  }

  return {
    from: argumentList[fromIndex + 1],
    to: argumentList[toIndex + 1],
    root: rootIndex < 0 ? process.cwd() : path.resolve(argumentList[rootIndex + 1]),
    sweep: argumentList.includes("--sweep"),
  };
}

function listChangedFiles({ from, to, root }) {
  const changedFiles = [];
  for (const line of runGit(root, ["diff", "--name-status", "--no-renames", from, to]).split("\n")) {
    const [status, filePath] = line.split("\t");
    if (!STATUSES_IN_SCOPE.has(status)) {
      continue;
    }
    changedFiles.push({ status, path: filePath, area: findAreaOf(filePath), kind: findKindOf(filePath) });
  }

  return changedFiles;
}

function findAreaOf(filePath) {
  const area = AREAS.find(({ prefixes }) => prefixes.some((prefix) => filePath.startsWith(prefix)));

  return area ? area.name : ROOT_AREA;
}

function findKindOf(filePath) {
  const kind = KINDS.find(({ test }) => test(filePath));

  return kind ? kind.name : OTHER_KIND;
}

function printFilesByAreaAndKind(files) {
  const filesByGroup = new Map();
  for (const file of files) {
    const group = `${file.area} / ${file.kind}`;
    filesByGroup.set(group, [...(filesByGroup.get(group) ?? []), file]);
  }

  for (const [group, groupFiles] of [...filesByGroup].sort(([first], [second]) => first.localeCompare(second))) {
    const addedCount = groupFiles.filter((file) => file.status === "A").length;
    console.log(`## ${group}: files=${groupFiles.length}, added=${addedCount}, changed=${groupFiles.length - addedCount}`);
    for (const file of groupFiles) {
      console.log(`${file.status} ${file.path}`);
    }
  }
  console.log(`FILES ${files.length}`);
}

function printSweepPlaces(files, { to, root }) {
  const placeCountsByClass = Object.fromEntries(Object.keys(SWEEP_PATTERNS).map((sweepClass) => [sweepClass, 0]));
  for (const file of files) {
    const text = runGit(root, ["show", `${to}:${file.path}`]);
    if (text.includes("\0")) {
      continue;
    }
    text.split("\n").forEach((line, index) => {
      for (const [sweepClass, pattern] of Object.entries(SWEEP_PATTERNS)) {
        if (pattern.test(line)) {
          placeCountsByClass[sweepClass] += 1;
          console.log(`SWEEP ${sweepClass} ${file.path}:${index + 1}`);
        }
      }
    });
  }

  const counts = Object.entries(placeCountsByClass).map(([sweepClass, count]) => `${sweepClass}=${count}`).join(", ");
  console.log(`SWEEP TOTAL ${counts}`);
}

function runGit(root, gitArguments) {
  return execFileSync("git", gitArguments, { cwd: root, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
}
