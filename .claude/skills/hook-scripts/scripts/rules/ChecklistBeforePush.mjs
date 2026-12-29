import path from "node:path";
import { listPathsThatDiffer, readCommittedContent } from "../../../run-checklist/scripts/files/TreeContent.mjs";
import { readCleanCheckStamp } from "../../../run-checklist/scripts/report/CleanCheckStamp.mjs";
import { SHARED_SETTINGS_PATH, readSharedSettings } from "../../../run-checklist/scripts/settings/MaintainerSettings.mjs";

const CHECKLIST_COMMAND = "node .claude/skills/run-checklist/scripts/checklist.mjs";
const SHOWN_PATH_LIMIT = 5;

export function missingChecklistRefusalOf(repositoryRoot, pushedRef) {
  const stampFile = readSharedSettings(path.join(repositoryRoot, SHARED_SETTINGS_PATH)).checklist?.stampFile;

  if (typeof stampFile !== "string" || stampFile === "") {
    return `git push of ${pushedRef} is refused: ${SHARED_SETTINGS_PATH} names no checklist.stampFile, so the guard cannot tell whether the full checklist ran`;
  }

  const stamp = readCleanCheckStamp(path.join(repositoryRoot, stampFile));

  if (!stamp) {
    return `git push of ${pushedRef} is refused: ${stampFile} of this checkout records no clean run of the full checklist that this guard can read; ${nextStepFor(pushedRef)}`;
  }

  const differentPaths = listPathsThatDiffer(stamp.contentByPath, readCommittedContent(repositoryRoot, pushedRef));

  if (differentPaths.length > 0) {
    return `git push of ${pushedRef} is refused: the last clean run of the full checklist, of ${stamp.checkedAt}, read other content than the commit that is pushed, in ${differentPaths.length} file(s): ${describePaths(differentPaths)}; ${nextStepFor(pushedRef)}`;
  }

  return null;
}

function nextStepFor(pushedRef) {
  return `in a checkout of ${pushedRef} with no uncommitted and no untracked file, run ${CHECKLIST_COMMAND}, read its output, and push from there`;
}

function describePaths(paths) {
  const shownPaths = paths.slice(0, SHOWN_PATH_LIMIT).join(", ");

  return paths.length > SHOWN_PATH_LIMIT ? `${shownPaths} and ${paths.length - SHOWN_PATH_LIMIT} more` : shownPaths;
}
