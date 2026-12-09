import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { isInScope } from "./PathPatterns.mjs";
import { RepositoryFiles, listWorkingTreeChanges } from "./RepositoryFiles.mjs";

const ABSENT_FILE_MARK = "absent";

export function isShippedPath(relativePath, shipped, gatedPaths = []) {
  return isInScope(relativePath, [...shippedPatternsOf(shipped), ...gatedPaths], shipped.notShipped);
}

export function listShippedFiles(repositoryRoot, shipped) {
  return RepositoryFiles.forEveryPublishableFile(repositoryRoot).candidatePaths
    .filter((relativePath) => isShippedPath(relativePath, shipped))
    .sort();
}

export function readShippedChanges(repositoryRoot, shipped, gatedPaths = []) {
  const changedPaths = listWorkingTreeChanges(repositoryRoot)
    .filter((relativePath) => isShippedPath(relativePath, shipped, gatedPaths))
    .sort();
  const contentHashesByPath = {};

  for (const relativePath of changedPaths) {
    contentHashesByPath[relativePath] = contentHashOf(path.join(repositoryRoot, relativePath));
  }

  return { changedPaths, contentHashesByPath, fingerprint: fingerprintOf(changedPaths, contentHashesByPath) };
}

export function listShippedPathsChangedSince(repositoryRoot, shipped, checkedContentHashesByPath, gatedPaths = []) {
  const pathsToCompare = new Set([...readShippedChanges(repositoryRoot, shipped, gatedPaths).changedPaths, ...Object.keys(checkedContentHashesByPath)]);

  return [...pathsToCompare]
    .filter((relativePath) => contentHashOf(path.join(repositoryRoot, relativePath)) !== checkedContentHashesByPath[relativePath])
    .sort();
}

function fingerprintOf(changedPaths, contentHashesByPath) {
  const hash = createHash("sha256");

  for (const relativePath of changedPaths) {
    hash.update(`${relativePath}\u0000${contentHashesByPath[relativePath]}\n`);
  }

  return hash.digest("hex");
}

function contentHashOf(filePath) {
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    return ABSENT_FILE_MARK;
  }

  return createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function shippedPatternsOf(shipped) {
  return [...shipped.prose, ...shipped.code, ...shipped.evals];
}
