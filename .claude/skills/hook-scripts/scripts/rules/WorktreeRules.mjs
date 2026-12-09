import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { END_OF_OPTIONS } from "./GitOptions.mjs";

const REMOVE_ACTION = "remove";
const WORKTREE_LINE_PREFIX = "worktree ";
const GIT_READ_TIMEOUT_MILLISECONDS = 5000;
const UNREAD_STATUS = null;

export function isWorktreeRemove(subcommand, argumentWords) {
  return subcommand === "worktree" && argumentWords[0] === REMOVE_ACTION;
}

export function worktreeRemoveRefusalOf(argumentWords, workingFolder) {
  const namedPath = namedWorktreePathOf(argumentWords.slice(1));

  if (!namedPath) {
    return "git worktree remove runs here only on a named worktree of this repository, and this command names none";
  }

  const worktreeFolder = canonicalFolderOf(path.resolve(workingFolder, namedPath));

  if (!readLinkedWorktreeFolders(workingFolder).includes(worktreeFolder)) {
    return `git worktree remove runs here only on a linked worktree of this repository, and ${namedPath} is not one`;
  }

  const status = readPorcelainStatus(worktreeFolder);

  if (status === UNREAD_STATUS) {
    return `git worktree remove runs here only on a clean worktree, and git status of ${namedPath} could not be read`;
  }

  if (status) {
    return `git worktree remove runs here only on a clean worktree, and ${namedPath} holds a staged, modified or untracked file that the remove would discard`;
  }

  return null;
}

function namedWorktreePathOf(removeArguments) {
  const endIndex = removeArguments.indexOf(END_OF_OPTIONS);

  if (endIndex !== -1) {
    return removeArguments[endIndex + 1] ?? null;
  }

  return removeArguments.find((word) => !word.startsWith("-")) ?? null;
}

function readLinkedWorktreeFolders(workingFolder) {
  const listing = readGitOutput(workingFolder, ["worktree", "list", "--porcelain"]);

  if (listing === UNREAD_STATUS) {
    return [];
  }

  const worktreeFolders = listing.split("\n").filter((line) => line.startsWith(WORKTREE_LINE_PREFIX)).map((line) => canonicalFolderOf(line.slice(WORKTREE_LINE_PREFIX.length)));
  return worktreeFolders.slice(1);
}

function readPorcelainStatus(worktreeFolder) {
  return readGitOutput(worktreeFolder, ["status", "--porcelain"]);
}

function canonicalFolderOf(folder) {
  try {
    return fs.realpathSync(folder);
  } catch {
    return path.resolve(folder);
  }
}

function readGitOutput(folder, gitArguments) {
  try {
    return execFileSync("git", ["-C", folder, ...gitArguments], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: GIT_READ_TIMEOUT_MILLISECONDS }).trim();
  } catch {
    return UNREAD_STATUS;
  }
}
