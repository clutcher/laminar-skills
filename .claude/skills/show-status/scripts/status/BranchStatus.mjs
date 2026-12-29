import { execFileSync } from "node:child_process";

const AREA_DEPTH = 3;
const STATUS_CODE_WIDTH = 3;
const FOLDED_LATER = /^(?:fixup|squash|amend)! /;

export function describeBranch(repositoryRoot, base) {
  const branch = runGit(repositoryRoot, ["branch", "--show-current"]).trim() || "no branch, a detached HEAD";
  const commitTitles = splitLines(runGit(repositoryRoot, ["log", "--format=%s", `${base}..HEAD`]));
  const fixupCount = commitTitles.filter((title) => FOLDED_LATER.test(title)).length;

  return [
    `Branch: ${branch}`,
    `Commits of this branch that ${base} does not hold, so this work is committed and not merged: ${commitTitles.length}, of them ${fixupCount} fixup(s), which are repair commits still to be joined into the commit they repair`,
    describeUncommittedFiles(repositoryRoot),
  ];
}

function describeUncommittedFiles(repositoryRoot) {
  const changedPaths = runGit(repositoryRoot, ["status", "--porcelain", "-z", "--no-renames", "--untracked-files=all"])
    .split("\0")
    .filter(Boolean)
    .map((entry) => entry.slice(STATUS_CODE_WIDTH));

  if (changedPaths.length === 0) {
    return "Files with no commit: none";
  }

  const pathsByArea = Map.groupBy(changedPaths, (changedPath) => changedPath.split("/").slice(0, -1).slice(0, AREA_DEPTH).join("/") || "the root");
  const areaTexts = [...pathsByArea].sort(([, left], [, right]) => right.length - left.length).map(([area, paths]) => `${paths.length} in ${area}`);

  return `Files with no commit: ${changedPaths.length} (${areaTexts.join(", ")})`;
}

function splitLines(text) {
  return text.split("\n").filter(Boolean);
}

function runGit(repositoryRoot, gitArguments) {
  return execFileSync("git", ["-c", "core.quotePath=false", ...gitArguments], { cwd: repositoryRoot, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
}
