import path from "node:path";
import { isInScope, matchesAnyPattern } from "../../../run-checklist/scripts/files/PathPatterns.mjs";
import { listShippedPathsChangedSince } from "../../../run-checklist/scripts/files/ShippedFiles.mjs";
import { readCleanCheckStamp } from "../../../run-checklist/scripts/report/CleanCheckStamp.mjs";
import { frontmatterLineCount, linesOf } from "../../../run-checklist/scripts/text/MarkdownLines.mjs";
import { checkedQuotedSpansOf } from "../../../run-checklist/scripts/text/QuotedSpans.mjs";
import { findLinesChangedSince } from "../ChangedLines.mjs";

const CHECKLIST_COMMAND = "node .claude/skills/run-checklist/scripts/checklist.mjs";

export function checklistStampRefusalOf({ repositoryRoot, stagedFiles, settings }) {
  const { checklist, shipped } = settings;
  const stagedPaths = stagedFiles.stagedChanges.map((change) => change.path);

  if (!stagedPaths.some((stagedPath) => matchesAnyPattern(stagedPath, checklist.gatedPaths))) {
    return null;
  }

  const stamp = readCleanCheckStamp(path.join(repositoryRoot, checklist.stampFile));

  if (!stamp) {
    return refusalWithCause("no stamp");
  }

  const pathsChangedSinceTheChecklist = listShippedPathsChangedSince(repositoryRoot, shipped, stamp.contentHashesByPath, checklist.gatedPaths);

  if (pathsChangedSinceTheChecklist.length > 0) {
    return refusalWithCause(`the stamp is older than the change of ${pathsChangedSinceTheChecklist.join(", ")}`);
  }

  if (stamp.skippedChecks.length === 0) {
    return null;
  }

  const changedQuotePlaces = listChangedQuotePlaces(stagedFiles, settings);

  if (changedQuotePlaces.length > 0) {
    const skippedNames = stamp.skippedChecks.map((skippedCheck) => skippedCheck.check).join(", ");
    return `checklist-stamp: the stamp records SKIPPED ${skippedNames} because the book was not found, and the staged change adds or edits a book quote at ${changedQuotePlaces.join(", ")}; a person with the book must run ${CHECKLIST_COMMAND} and read its output`;
  }

  return null;
}

function listChangedQuotePlaces(stagedFiles, settings) {
  const proseChanges = stagedFiles.stagedChanges.filter((change) => change.status !== "D" && isInScope(change.path, settings.shipped.prose, settings.shipped.notShipped));
  const changedQuotePlaces = [];

  for (const change of proseChanges) {
    const stagedText = stagedFiles.textOf(change.path) ?? "";
    const lines = linesOf(stagedText);
    const proseStart = frontmatterLineCount(lines);

    const changedProseLineNumbers = [...findLinesChangedSince(stagedFiles.headTextOf(change.path), stagedText)]
      .filter((lineNumber) => lineNumber > proseStart && lineNumber <= lines.length)
      .sort((first, second) => first - second);

    for (const lineNumber of changedProseLineNumbers) {
      if (holdsACheckedQuote(lines[lineNumber - 1], settings)) {
        changedQuotePlaces.push(`${change.path}:${lineNumber}`);
      }
    }
  }

  return changedQuotePlaces;
}

function holdsACheckedQuote(line, settings) {
  return checkedQuotedSpansOf(line, settings.limits.quoteMinimumWords, settings.quoteMarks).length > 0;
}

function refusalWithCause(cause) {
  return `checklist-stamp: run ${CHECKLIST_COMMAND} and read its output (${cause})`;
}
