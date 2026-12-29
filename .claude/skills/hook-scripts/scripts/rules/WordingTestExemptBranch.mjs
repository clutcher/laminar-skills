import { execFileSync } from "node:child_process";
import { isMainBranchRef } from "./MainBranch.mjs";

const GIT_READ_TIMEOUT_MILLISECONDS = 5000;

export const WORDING_TEST_RECORD_CLASSES = ["wording-test-record-missing", "wording-test-record-mismatch", "wording-test-record-line"];

export function isOnTheWordingTestExemptBranch({ workingFolder, settings }) {
  const exemptBranch = settings.wordingTests?.recordExemptBranch;

  if (typeof exemptBranch !== "string" || exemptBranch === "" || isMainBranchRef(exemptBranch)) {
    return false;
  }

  return readCurrentBranch(workingFolder) === exemptBranch;
}

function readCurrentBranch(workingFolder) {
  try {
    const output = execFileSync("git", ["-C", workingFolder, "symbolic-ref", "--quiet", "--short", "HEAD"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: GIT_READ_TIMEOUT_MILLISECONDS });

    return output.trim() || null;
  } catch {
    return null;
  }
}
