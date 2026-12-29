import { isInScope } from "../../../run-checklist/scripts/files/PathPatterns.mjs";
import { frontmatterLineCount, linesOf } from "../../../run-checklist/scripts/text/MarkdownLines.mjs";
import { checkedQuotedSpansOf } from "../../../run-checklist/scripts/text/QuotedSpans.mjs";
import { findLinesChangedSince } from "../ChangedLines.mjs";

const RULES_CHECKS_COMMAND = "node .claude/skills/run-checklist/scripts/check.mjs --all";

export function uncheckedBookQuoteRefusalOf({ stagedFiles, settings, checksSkippedForTheBook }) {
  if (checksSkippedForTheBook.length === 0) {
    return null;
  }

  const changedQuotePlaces = listChangedQuotePlaces(stagedFiles, settings);

  if (changedQuotePlaces.length === 0) {
    return null;
  }

  const skippedNames = checksSkippedForTheBook.map((skippedCheck) => skippedCheck.check).join(", ");

  return `the rules checks SKIPPED ${skippedNames} because the book was not found, and the staged change adds or edits a book quote at ${changedQuotePlaces.join(", ")}; a person with the book must run ${RULES_CHECKS_COMMAND}, read its output and commit the change`;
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
