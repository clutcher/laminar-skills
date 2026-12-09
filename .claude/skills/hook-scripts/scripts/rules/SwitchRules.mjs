import { execFileSync } from "node:child_process";
import { holdsAnyOption, optionsOf } from "./GitOptions.mjs";

const FORCE_CREATE_OPTIONS = Object.freeze({ letters: "C", longOptions: ["--force-create"] });
const SYNC_OPTIONS = new Set(["-C", "--force-create", "-q", "--quiet"]);
const SYNC_POSITIONAL_WORDS = Object.freeze(["main", "origin/main"]);
const GIT_READ_TIMEOUT_MILLISECONDS = 5000;
const UNMATCHED_COMMIT_MARK = "+";

export const SWITCH_SYNC_FORM = "git switch -C main origin/main";

export function switchRefusalOf(words, workingFolder, appendsInputWords) {
  const argumentWords = words.map((word) => word.text);

  if (!holdsAnyOption(optionsOf(argumentWords), FORCE_CREATE_OPTIONS)) {
    return null;
  }

  if (appendsInputWords || words.some((word) => word.expands || word.holdsGlob)) {
    return `git switch -C with a word built from a variable, a command substitution, a glob or the input of xargs is never run here: write each word out literally`;
  }

  const options = optionsOf(argumentWords);
  const positionalWords = argumentWords.filter((word) => !word.startsWith("-"));
  const isSyncForm = options.every((option) => SYNC_OPTIONS.has(option)) && positionalWords.length === SYNC_POSITIONAL_WORDS.length && SYNC_POSITIONAL_WORDS.every((word, index) => positionalWords[index] === word);

  if (!isSyncForm) {
    return `git switch -C is never run here except as \`${SWITCH_SYNC_FORM}\`: it resets a branch to another commit with no check, so it can drop commits`;
  }

  return unmatchedCommitsRefusalOf(workingFolder);
}

function unmatchedCommitsRefusalOf(workingFolder) {
  let cherryLines;

  try {
    cherryLines = execFileSync("git", ["-C", workingFolder, "cherry", "origin/main", "main"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: GIT_READ_TIMEOUT_MILLISECONDS }).split("\n");
  } catch {
    return `\`${SWITCH_SYNC_FORM}\` is refused, because git cherry origin/main main could not run: fetch origin first, and check that main exists`;
  }

  const unmatchedCommitCount = cherryLines.filter((line) => line.startsWith(UNMATCHED_COMMIT_MARK)).length;

  return unmatchedCommitCount === 0
    ? null
    : `\`${SWITCH_SYNC_FORM}\` is refused: ${unmatchedCommitCount} commit(s) of main have no equivalent on origin/main (git cherry origin/main main prints a line that starts with +), so the switch would drop them; push or move them first`;
}
