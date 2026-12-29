import fs from "node:fs";
import path from "node:path";

const GIT_FOLDER = ".git";

export function findGitWorkingTree(folder) {
  let current = path.resolve(folder);
  while (!fs.existsSync(path.join(current, GIT_FOLDER))) {
    const folderAbove = path.dirname(current);
    if (folderAbove === current) return undefined;
    current = folderAbove;
  }
  return current;
}

const isALinkedWorkingTree = workingTree => fs.statSync(path.join(workingTree, GIT_FOLDER)).isFile();

export function listGitWorkingTreesAround(folder) {
  const workingTree = findGitWorkingTree(folder);
  if (workingTree === undefined) return [];
  return isALinkedWorkingTree(workingTree) ? [workingTree, ...listGitWorkingTreesAround(path.dirname(workingTree))] : [workingTree];
}
