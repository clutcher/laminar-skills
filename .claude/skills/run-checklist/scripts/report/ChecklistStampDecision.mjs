import { BOOK_NOT_FOUND } from "./CheckReport.mjs";

const SKIPPED_LINE = /^SKIPPED\s+([^:\n]+)(?::[ \t]*(.*))?$/gm;

export function skippedChecksOf(commandOutput) {
  return [...commandOutput.matchAll(SKIPPED_LINE)].map((match) => ({ check: match[1].trim(), reason: (match[2] ?? "").trim() }));
}

export function stampRefusalOf({ commandResults, fingerprintBeforeTheRun, fingerprintAfterTheRun }) {
  if (!commandResults.every((result) => result.verdict.clean)) {
    return "STAMP not written: a command is not clean";
  }

  const skippedChecksThatNeedMoreThanTheBook = commandResults.flatMap((result) => result.skippedChecks).filter((skippedCheck) => !isSkippedForTheBook(skippedCheck));

  if (skippedChecksThatNeedMoreThanTheBook.length > 0) {
    return `STAMP not written: SKIPPED ${skippedChecksThatNeedMoreThanTheBook.map((skippedCheck) => skippedCheck.check).join(", ")}, so a check did not run`;
  }

  if (fingerprintBeforeTheRun !== fingerprintAfterTheRun) {
    return "STAMP not written: a shipped file changed during the run, so run the checklist again";
  }

  return null;
}

function isSkippedForTheBook(skippedCheck) {
  return skippedCheck.reason.startsWith(BOOK_NOT_FOUND);
}
