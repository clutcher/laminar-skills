#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { parseArgs } from "node:util";
import { ChangedLineOwners } from "./ChangedLineOwners.mjs";

const SHORT_HASH_LENGTH = 8;

const { values: options } = parseArgs({ options: { root: { type: "string", default: process.cwd() }, base: { type: "string", default: "origin/main" } } });
const repositoryRoot = execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: options.root, encoding: "utf8" }).trim();
const owners = new ChangedLineOwners(repositoryRoot, options.base);
const linesByHeading = new Map();

for (const changedPath of owners.listChangedPaths()) {
  const { heading, line } = describeChangedPath(changedPath, owners.countLinesByOwner(changedPath));
  addLine(heading, line);
}

for (const newPath of owners.listNewPaths()) {
  addLine("NEW FILE    choose the commit by its concern", newPath);
}

process.stdout.write(linesByHeading.size === 0 ? "nothing to commit\n" : formatGroups());

function describeChangedPath(changedPath, lineCountsByOwner) {
  const unpushedOwners = [...lineCountsByOwner].filter(([owner]) => owner !== null);

  if (unpushedOwners.length === 0) {
    return { heading: `NEW COMMIT  no commit after ${options.base} holds the changed lines`, line: changedPath };
  }

  if (lineCountsByOwner.size === 1) {
    const [[owner]] = unpushedOwners;
    return { heading: `FIXUP       git commit --fixup=${shortenHash(owner)}  ${owner.title}`, line: changedPath };
  }

  return { heading: "BY HAND     the changed lines belong to several commits", line: `${changedPath}: ${describeOwners(lineCountsByOwner)}` };
}

function describeOwners(lineCountsByOwner) {
  return [...lineCountsByOwner]
    .sort(([, leftCount], [, rightCount]) => rightCount - leftCount)
    .map(([owner, lineCount]) => `${lineCount} line(s) ${owner ? `${shortenHash(owner)} ${owner.title}` : `of ${options.base}`}`)
    .join("; ");
}

function shortenHash(commit) {
  return commit.hash.slice(0, SHORT_HASH_LENGTH);
}

function addLine(heading, line) {
  linesByHeading.set(heading, [...(linesByHeading.get(heading) ?? []), line]);
}

function formatGroups() {
  return [...linesByHeading]
    .sort(([leftHeading], [rightHeading]) => leftHeading.localeCompare(rightHeading))
    .map(([heading, lines]) => `${heading}\n${lines.map((line) => `  ${line}`).join("\n")}\n`)
    .join("\n");
}
