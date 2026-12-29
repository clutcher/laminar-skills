import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { findGitWorkingTree } from "../../../../../plugins/laminar/skills/review/scripts/document/files/GitWorkingTree.mjs";

export function findNearestExistingFolder(folder) {
  let current = path.resolve(folder);
  while (!fs.existsSync(current)) current = path.dirname(current);
  return fs.realpathSync(current);
}

export const findGitTreeAround = folder => findGitWorkingTree(findNearestExistingFolder(folder));

export function isIgnoredByGit(folder, workingTree) {
  const fromTheTree = path.relative(workingTree, path.resolve(folder));
  try {
    execFileSync("git", ["check-ignore", "--quiet", "--", `${fromTheTree}/`], { cwd: workingTree, stdio: "ignore" });
    return true;
  } catch (error) {
    if (error.status === 1) return false;
    throw error;
  }
}
