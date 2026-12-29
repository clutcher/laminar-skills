import path from "node:path";
import { listPathsThatDiffer, readWorkingTreeContent } from "../../../run-checklist/scripts/files/TreeContent.mjs";
import { readCleanCheckStamp } from "../../../run-checklist/scripts/report/CleanCheckStamp.mjs";

const SHOWN_PATH_LIMIT = 3;

export function describeChecklist(repositoryRoot, { checklist, wordingTests }) {
  const stamp = readCleanCheckStamp(path.join(repositoryRoot, checklist.stampFile));
  const statusLines = [stamp ? describeStamp(repositoryRoot, stamp) : "Checklist (the checks and tests of this repository): no clean run is recorded"];

  if (wordingTests.recordExemptBranch) {
    statusLines.push(`Commit rule: the branch ${wordingTests.recordExemptBranch} may commit a changed agent body with no wording-test record; end this exception before its pull request`);
  }

  return statusLines;
}

function describeStamp(repositoryRoot, stamp) {
  const changedPaths = listPathsThatDiffer(stamp.contentByPath, readWorkingTreeContent(repositoryRoot));
  const freshness = changedPaths.length === 0 ? "nothing changed since" : `${changedPaths.length} file(s) changed since, so it must run again before a push: ${describePaths(changedPaths)}`;

  return `Checklist (the checks and tests of this repository): last clean run ${stamp.checkedAt}, ${freshness}`;
}

function describePaths(paths) {
  const shownPaths = paths.slice(0, SHOWN_PATH_LIMIT).join(", ");
  return paths.length > SHOWN_PATH_LIMIT ? `${shownPaths} and ${paths.length - SHOWN_PATH_LIMIT} more` : shownPaths;
}
