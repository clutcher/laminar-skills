import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { RepositoryFiles } from "./RepositoryFiles.mjs";

const GIT_OUTPUT_LIMIT = 256 * 1024 * 1024;
const SYMBOLIC_LINK_MODE = "120000";
const EXECUTABLE_MODE = "100755";
const PLAIN_MODE = "100644";
const ANY_EXECUTE_BIT = 0o111;
const TREE_LINE = /^(\d+) \S+ (\S+)\t(.+)$/s;

export function readWorkingTreeContent(repositoryRoot) {
  const files = RepositoryFiles.forEveryPublishableFile(repositoryRoot).candidatePaths
    .map((relativePath) => ({ relativePath, stats: fs.lstatSync(path.join(repositoryRoot, relativePath)) }));
  const plainFiles = files.filter(({ stats }) => stats.isFile());
  const linkedFiles = files.filter(({ stats }) => stats.isSymbolicLink());
  const plainFileHashes = hashPlainFiles(repositoryRoot, plainFiles.map(({ relativePath }) => relativePath));

  return Object.fromEntries([
    ...plainFiles.map(({ relativePath, stats }, index) => [relativePath, `${stats.mode & ANY_EXECUTE_BIT ? EXECUTABLE_MODE : PLAIN_MODE} ${plainFileHashes[index]}`]),
    ...linkedFiles.map(({ relativePath }) => [relativePath, `${SYMBOLIC_LINK_MODE} ${hashLinkTarget(path.join(repositoryRoot, relativePath))}`]),
  ]);
}

export function readCommittedContent(repositoryRoot, ref) {
  const treeLines = runGit(repositoryRoot, ["ls-tree", "-r", "-z", "--full-tree", ref]).split("\u0000").filter(Boolean);

  return Object.fromEntries(treeLines.map((treeLine) => {
    const [, mode, hash, relativePath] = treeLine.match(TREE_LINE);

    return [relativePath, `${mode} ${hash}`];
  }));
}

export function listPathsThatDiffer(firstContent, secondContent) {
  return [...new Set([...Object.keys(firstContent), ...Object.keys(secondContent)])]
    .filter((relativePath) => firstContent[relativePath] !== secondContent[relativePath])
    .sort();
}

function hashPlainFiles(repositoryRoot, relativePaths) {
  return runGit(repositoryRoot, ["hash-object", "--stdin-paths"], relativePaths.map((relativePath) => `${relativePath}\n`).join("")).split("\n");
}

function hashLinkTarget(linkPath) {
  const target = fs.readlinkSync(linkPath, { encoding: "buffer" });

  return createHash("sha1").update(`blob ${target.length}\u0000`).update(target).digest("hex");
}

function runGit(repositoryRoot, gitArguments, input = "") {
  return execFileSync("git", gitArguments, { cwd: repositoryRoot, encoding: "utf8", input, maxBuffer: GIT_OUTPUT_LIMIT, stdio: ["pipe", "pipe", "pipe"] });
}
