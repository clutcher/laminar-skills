import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { holdsTheHashesOfARun } from "../run-files/sources/SourceHashes.mjs";
import { liesInsideTheFolderByItsRealPath } from "../files/paths.mjs";
import { listGitWorkingTreesAround } from "../document/files/GitWorkingTree.mjs";
import { UsageStop } from "./UsageStop.mjs";

export const RUN_FOLDER_PREFIX = "laminar-abstraction-review-";

function findNearestExistingPath(givenPath) {
  let current = path.resolve(givenPath);
  while (!fs.existsSync(current)) current = path.dirname(current);
  return current;
}

export function stopOnARunFolderInsideTheGitWorkingTree(runFolder, sourceFolder) {
  const workingTree = listGitWorkingTreesAround(sourceFolder).find(treeAround => liesInsideTheFolderByItsRealPath(runFolder, treeAround));
  if (workingTree === undefined) return;
  throw new UsageStop(`the run folder ${runFolder} lies inside the git working tree ${workingTree} of the source, so the review would write into the reviewed tree; give --run a folder outside it`);
}

function stopOnARunFolderInsideTheReviewedFolder(runFolder, reviewedFolder) {
  if (reviewedFolder === undefined || !liesInsideTheFolderByItsRealPath(runFolder, reviewedFolder)) return;
  throw new UsageStop(`the run folder ${runFolder} lies inside the reviewed folder ${reviewedFolder}, so the review would write into the reviewed tree; give --run a folder outside it`);
}

export function stopOnARunFolderThatIsAFile(runFolder) {
  const existingPath = findNearestExistingPath(runFolder);
  if (fs.statSync(existingPath).isDirectory()) return;
  throw new UsageStop(`the run folder ${runFolder} cannot be used, because ${existingPath} is a file; give --run a folder`);
}

function stopOnASourceInsideTheRunFolder(runFolder, sourcePaths) {
  const sourceInside = sourcePaths.find(sourcePath => liesInsideTheFolderByItsRealPath(sourcePath, runFolder));
  if (sourceInside === undefined) return;
  throw new UsageStop(`the source ${sourceInside} stands inside the run folder ${runFolder}, so the review could write over it; give --run a new folder`);
}

function stopOnARunFolderOfTheUser(runFolder) {
  if (!fs.existsSync(runFolder) || fs.readdirSync(runFolder).length === 0 || holdsTheHashesOfARun(runFolder)) return;
  throw new UsageStop(`the run folder ${runFolder} is not empty and holds no earlier run of this review, so the review would write over files that are not its own; give --run a new folder, also where an earlier first command stopped before its end in this one`);
}

export function chooseRunFolderOfTheFirstCommand(givenRun, { sourceFolder, reviewedFolder, sourcePaths = [] }, temporaryFolder = os.tmpdir()) {
  const runFolder = givenRun === undefined ? path.join(temporaryFolder, `${RUN_FOLDER_PREFIX}${process.pid}-${Date.now().toString(36)}`) : path.resolve(givenRun);
  stopOnARunFolderInsideTheGitWorkingTree(runFolder, sourceFolder);
  stopOnARunFolderInsideTheReviewedFolder(runFolder, reviewedFolder);
  stopOnARunFolderThatIsAFile(runFolder);
  stopOnASourceInsideTheRunFolder(runFolder, sourcePaths);
  stopOnARunFolderOfTheUser(runFolder);

  fs.mkdirSync(runFolder, { recursive: true });
  return givenRun === undefined ? fs.realpathSync(runFolder) : runFolder;
}

export function readRunFolderOfALaterCommand(givenRun) {
  const runFolder = path.resolve(givenRun);
  const state = fs.statSync(runFolder, { throwIfNoEntry: false });
  if (state?.isDirectory() !== true) throw new UsageStop(`the run folder ${runFolder} ${state === undefined ? "does not exist" : "is a file"}; a later command needs the folder that the first command printed`);
  return runFolder;
}
