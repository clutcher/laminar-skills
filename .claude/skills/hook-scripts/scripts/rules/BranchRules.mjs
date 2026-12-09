import { END_OF_OPTIONS, holdsAnyOption, optionsOf } from "./GitOptions.mjs";
import { MAIN_BRANCH_RULE, isMainBranchRef } from "./MainBranch.mjs";

const DELETE_OPTIONS = Object.freeze({ letters: "dD", longOptions: ["--delete"] });
const OVERWRITING_OPTIONS = Object.freeze({ letters: "fMC", longOptions: ["--force"] });
const OVERWRITING_OPTIONS_BESIDE_A_DELETE = Object.freeze({ letters: "MC", longOptions: [] });
const REMOTE_TRACKING_OPTIONS = Object.freeze({ letters: "r", longOptions: ["--remotes"] });
const REMOTE_TRACKING_MAIN_SUFFIX = "/main";

export function branchRefusalOf(argumentWords, appendsInputWords) {
  if (appendsInputWords || argumentWords.some((word) => word.expands)) {
    return `git branch with a word built from a variable, a command substitution or the input of xargs is never run here: the guard cannot tell whether it deletes main, so write each option and branch name out literally`;
  }

  const options = optionsOf(argumentWords.map((word) => word.text));
  const isDelete = holdsAnyOption(options, DELETE_OPTIONS);

  if (holdsAnyOption(options, isDelete ? OVERWRITING_OPTIONS_BESIDE_A_DELETE : OVERWRITING_OPTIONS)) {
    return `git branch -M and -C, and -f or --force without a delete, are never run here: they move or overwrite a branch with no check, so they can drop commits`;
  }

  if (!isDelete) {
    return null;
  }

  const namedBranches = namedBranchWordsOf(argumentWords);

  if (namedBranches.some((word) => word.holdsGlob)) {
    return `git branch delete of a name that holds a glob is never run here: the guard cannot tell whether it names main, so write each branch name out literally`;
  }

  const isRemoteTracking = holdsAnyOption(options, REMOTE_TRACKING_OPTIONS);
  const mainBranch = namedBranches.find((word) => namesMainBranch(word.text, isRemoteTracking));
  return mainBranch ? `git branch delete of ${mainBranch.text} is never run: ${MAIN_BRANCH_RULE}` : null;
}

function namedBranchWordsOf(argumentWords) {
  const endIndex = argumentWords.findIndex((word) => word.text === END_OF_OPTIONS);
  const optionPart = endIndex === -1 ? argumentWords : argumentWords.slice(0, endIndex);
  const namesAfterTheEnd = endIndex === -1 ? [] : argumentWords.slice(endIndex + 1);

  return [...optionPart.filter((word) => !word.text.startsWith("-")), ...namesAfterTheEnd];
}

function namesMainBranch(branchName, isRemoteTracking) {
  return isMainBranchRef(branchName) || (isRemoteTracking && branchName.endsWith(REMOTE_TRACKING_MAIN_SUFFIX));
}
