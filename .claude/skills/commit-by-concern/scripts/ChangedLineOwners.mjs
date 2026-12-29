import { execFileSync } from "node:child_process";

const GIT_OUTPUT_LIMIT = 256 * 1024 * 1024;
const HUNK_HEADER = /^@@ -(\d+)(?:,(\d+))? \+/gm;
const BLAMED_LINE = /^([0-9a-f]{40}) \d+ \d+/gm;
const FIXUP_PREFIX = /^(?:(?:fixup|squash|amend)! )+/;

export class ChangedLineOwners {
  #repositoryRoot;
  #unpushedCommits;

  constructor(repositoryRoot, base) {
    this.#repositoryRoot = repositoryRoot;
    this.#unpushedCommits = this.#readUnpushedCommits(base);
  }

  listChangedPaths() {
    return this.#splitPaths(["diff", "--name-only", "--no-renames", "-z", "HEAD"]);
  }

  listNewPaths() {
    return this.#splitPaths(["ls-files", "-z", "--others", "--exclude-standard"]);
  }

  countLinesByOwner(changedPath) {
    const lineRanges = this.#readChangedLineRanges(changedPath);
    const lineCountsByOwner = new Map();

    if (lineRanges.length === 0) {
      return lineCountsByOwner;
    }

    const blame = this.#runGit(["blame", "--porcelain", ...lineRanges.flatMap((range) => ["-L", range]), "HEAD", "--", changedPath]);

    for (const [, commitHash] of blame.matchAll(BLAMED_LINE)) {
      const owner = this.#findOriginalCommit(commitHash);
      lineCountsByOwner.set(owner, (lineCountsByOwner.get(owner) ?? 0) + 1);
    }

    return lineCountsByOwner;
  }

  #readChangedLineRanges(changedPath) {
    const diff = this.#runGit(["diff", "--no-renames", "--no-ext-diff", "--no-color", "--unified=0", "HEAD", "--", changedPath]);

    return [...diff.matchAll(HUNK_HEADER)]
      .map(([, start, count]) => ({ start: Number(start), count: Number(count ?? 1) }))
      .filter(({ start }) => start > 0)
      .map(({ start, count }) => `${start},+${Math.max(count, 1)}`);
  }

  #readUnpushedCommits(base) {
    const log = this.#runGit(["log", "--reverse", "--format=%H%x09%s", `${base}..HEAD`]);

    return log.split("\n").filter(Boolean).map((line) => {
      const [hash, ...titleParts] = line.split("\t");
      return { hash, title: titleParts.join("\t") };
    });
  }

  #findOriginalCommit(commitHash) {
    const commit = this.#unpushedCommits.find((unpushedCommit) => unpushedCommit.hash === commitHash);

    if (!commit) {
      return null;
    }

    const originalTitle = commit.title.replace(FIXUP_PREFIX, "");
    return this.#unpushedCommits.find((unpushedCommit) => unpushedCommit.title === originalTitle) ?? commit;
  }

  #splitPaths(gitArguments) {
    return this.#runGit(gitArguments).split("\0").filter(Boolean);
  }

  #runGit(gitArguments) {
    return execFileSync("git", ["-c", "core.quotePath=false", ...gitArguments], { cwd: this.#repositoryRoot, encoding: "utf8", maxBuffer: GIT_OUTPUT_LIMIT });
  }
}
