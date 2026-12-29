import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { isInScope } from "./PathPatterns.mjs";

const GIT_OUTPUT_LIMIT = 256 * 1024 * 1024;
const STATUS_CODE_WIDTH = 3;
const NO_MAINTAINER_SCOPE = { included: [], leftOut: [] };

export class RepositoryFiles {
  #textsByPath = new Map();

  constructor({ repositoryRoot, mode, candidatePaths, readText, stagedChanges = [], ignoredMaintainerPaths = [] }) {
    this.repositoryRoot = repositoryRoot;
    this.mode = mode;
    this.candidatePaths = candidatePaths;
    this.ignoredMaintainerPaths = ignoredMaintainerPaths;
    this.readText = readText;
    this.stagedChanges = stagedChanges;
  }

  static forEveryPublishableFile(repositoryRoot, maintainerScope = NO_MAINTAINER_SCOPE) {
    const candidatePaths = gitPaths(repositoryRoot, ["ls-files", "-z", "--cached", "--others", "--exclude-standard"]);

    return new RepositoryFiles({
      repositoryRoot,
      mode: "all",
      candidatePaths: existingPathsOf(repositoryRoot, candidatePaths),
      readText: (relativePath) => readDiskText(repositoryRoot, relativePath),
      ignoredMaintainerPaths: ignoredMaintainerPathsOf(repositoryRoot, maintainerScope),
    });
  }

  static forStagedFiles(repositoryRoot) {
    const stagedChanges = stagedChangesOf(repositoryRoot);

    return new RepositoryFiles({
      repositoryRoot,
      mode: "staged",
      candidatePaths: stagedChanges.filter((change) => change.status !== "D").map((change) => change.path),
      readText: (relativePath) => readStagedText(repositoryRoot, relativePath),
      stagedChanges,
    });
  }

  static forOneFile(repositoryRoot, filePath) {
    const relativePath = path.relative(repositoryRoot, path.resolve(filePath)).split(path.sep).join("/");

    if (relativePath.startsWith("..") || !fs.existsSync(path.join(repositoryRoot, relativePath))) {
      throw new Error(`the file ${filePath} is not a file of the repository ${repositoryRoot}`);
    }

    return new RepositoryFiles({
      repositoryRoot,
      mode: "file",
      candidatePaths: [relativePath],
      readText: (candidatePath) => readDiskText(repositoryRoot, candidatePath),
    });
  }

  textFilesIn(includedPatterns, excludedPatterns = []) {
    return this.candidatePaths
      .filter((relativePath) => isInScope(relativePath, includedPatterns, excludedPatterns))
      .map((relativePath) => ({ path: relativePath, text: this.textOf(relativePath) }))
      .filter(isTextFile);
  }

  textFilesInTheFolder(folder) {
    const untrackedArguments = this.mode === "staged" ? [] : ["--others", "--exclude-standard"];

    return gitPaths(this.repositoryRoot, ["ls-files", "-z", "--cached", ...untrackedArguments, "--", folder])
      .map((relativePath) => ({ path: relativePath, text: this.textOf(relativePath) }))
      .filter(isTextFile);
  }

  *textFilesWithIgnoredMaintainerFilesIn(includedPatterns, excludedPatterns = []) {
    yield* this.textFilesIn(includedPatterns, excludedPatterns);
    yield* this.#ignoredMaintainerTextFilesIn(includedPatterns, excludedPatterns);
  }

  headTextOf(relativePath) {
    try {
      return runGit(this.repositoryRoot, ["show", `HEAD:${relativePath}`]);
    } catch {
      return null;
    }
  }

  textOf(relativePath) {
    if (!this.#textsByPath.has(relativePath)) {
      this.#textsByPath.set(relativePath, this.readText(relativePath));
    }

    return this.#textsByPath.get(relativePath);
  }

  *#ignoredMaintainerTextFilesIn(includedPatterns, excludedPatterns) {
    for (const relativePath of this.ignoredMaintainerPaths) {
      if (!isInScope(relativePath, includedPatterns, excludedPatterns)) {
        continue;
      }

      const file = { path: relativePath, text: readDiskText(this.repositoryRoot, relativePath) };

      if (isTextFile(file)) {
        yield file;
      }
    }
  }
}

export function listWorkingTreeChanges(repositoryRoot) {
  return gitPaths(repositoryRoot, ["status", "--porcelain", "-z", "--no-renames", "--untracked-files=all"])
    .map((statusEntry) => statusEntry.slice(STATUS_CODE_WIDTH));
}

function isTextFile(file) {
  return file.text !== null && !file.text.includes("\u0000");
}

function existingPathsOf(repositoryRoot, relativePaths) {
  return [...new Set(relativePaths)].filter((relativePath) => fs.existsSync(path.join(repositoryRoot, relativePath)));
}

function ignoredMaintainerPathsOf(repositoryRoot, maintainerScope) {
  if (maintainerScope.included.length === 0) {
    return [];
  }

  const ignoredPaths = gitPaths(repositoryRoot, ["ls-files", "-z", "--others", "--ignored", "--exclude-standard"]);

  return existingPathsOf(repositoryRoot, ignoredPaths)
    .filter((relativePath) => isInScope(relativePath, maintainerScope.included, maintainerScope.leftOut));
}

function gitPaths(repositoryRoot, gitArguments) {
  return runGit(repositoryRoot, gitArguments).split("\u0000").filter(Boolean);
}

function stagedChangesOf(repositoryRoot) {
  const fields = gitPaths(repositoryRoot, ["diff", "--cached", "--name-status", "--no-renames", "-z"]);
  const stagedChanges = [];

  for (let index = 0; index + 1 < fields.length; index += 2) {
    stagedChanges.push({ status: fields[index], path: fields[index + 1] });
  }

  return stagedChanges;
}

function readDiskText(repositoryRoot, relativePath) {
  const filePath = path.join(repositoryRoot, relativePath);

  return fs.existsSync(filePath) && fs.statSync(filePath).isFile() ? fs.readFileSync(filePath, "utf8") : null;
}

function readStagedText(repositoryRoot, relativePath) {
  try {
    return runGit(repositoryRoot, ["show", `:${relativePath}`]);
  } catch {
    return null;
  }
}

function runGit(repositoryRoot, gitArguments) {
  return execFileSync("git", gitArguments, {
    cwd: repositoryRoot,
    encoding: "utf8",
    maxBuffer: GIT_OUTPUT_LIMIT,
    stdio: ["ignore", "pipe", "pipe"],
  });
}
