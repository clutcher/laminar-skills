import fs from "node:fs";
import path from "node:path";
import { Decision } from "../HookIo.mjs";
import { END_OF_OPTIONS, OPTION_VALUE_SEPARATOR, holdsAnyOption, optionsOf } from "./GitOptions.mjs";
import { branchRefusalOf } from "./BranchRules.mjs";
import { pushRulingOf } from "./PushRules.mjs";
import { describeRefusedOptions, keepsRefusedOptionsOut } from "./RefusedOptions.mjs";
import { SWITCH_SYNC_FORM, switchRefusalOf } from "./SwitchRules.mjs";
import { isWorktreeRemove, worktreeRemoveRefusalOf } from "./WorktreeRules.mjs";

const BRANCH_NAMING_OPTIONS = new Set(["-b", "-B", "--orphan"]);
const FORCE_OPTIONS = Object.freeze({ letters: "f", longOptions: ["--force"] });
const BRANCH_RESET_OPTIONS = Object.freeze({ letters: "B", longOptions: [] });
const DISCARDING_RESET_MODES = ["--hard", "--merge", "--keep"];
const CURRENT_FOLDER = ".";
const PUSH_SUBCOMMAND = "push";
const GIT_RULE_SECTION = "AGENTS.md, Commits and pull requests";
const DISCARDS_WORK = "it discards uncommitted work";

export function gitRulingOf(invocation, { isSubagent, workingFolder, gitSettings, appendsInputWords = false }) {
  if (isSubagent && !isReadingForm(invocation, gitSettings.subagentReadingForms, appendsInputWords)) {
    return deniedBecause(subagentDenialReasonOf(invocation, gitSettings.subagentReadingForms));
  }

  if (isReadingForm(invocation, gitSettings.readingForms)) {
    return null;
  }

  const neverRunReason = neverRunReasonOf(invocation, workingFolder, gitSettings, appendsInputWords);

  if (neverRunReason) {
    return deniedBecause(neverRunReason);
  }

  return askedSubcommandRulingOf(invocation, workingFolder, gitSettings, appendsInputWords);
}

function askedSubcommandRulingOf({ subcommand, arguments: words }, workingFolder, gitSettings, appendsInputWords) {
  const askedSettings = Object.hasOwn(gitSettings.askedSubcommands, subcommand) ? gitSettings.askedSubcommands[subcommand] : null;

  if (!askedSettings) {
    return null;
  }

  const ruling = subcommand === PUSH_SUBCOMMAND
    ? pushRulingOf(words, appendsInputWords, workingFolder, askedSettings, gitSettings.pushRule)
    : { decision: Decision.ASK, reason: `git ${subcommand} asks the person who runs the session: ${askedSettings.askedReason}` };

  return ruling && { decision: ruling.decision, reason: `${ruling.reason} (${GIT_RULE_SECTION})` };
}

function deniedBecause(reason) {
  return { decision: Decision.DENY, reason: `${reason} (${GIT_RULE_SECTION})` };
}

function subagentDenialReasonOf({ subcommand }, readingForms) {
  const refusedOptions = Object.hasOwn(readingForms, subcommand) ? readingForms[subcommand].refusedOptions : null;

  if (refusedOptions) {
    return `a subagent runs git ${subcommand} only with words written out, without git -c and without ${describeRefusedOptions(refusedOptions)}, also shortened or joined, because these write a file or run a program`;
  }

  return `a subagent never writes to git and runs only the reading forms of hooks.git.subagentReadingForms, and git ${subcommand} is not one; only the main session runs it`;
}

function isReadingForm(invocation, readingForms, appendsInputWords = false) {
  const { subcommand, argumentWords } = invocation;
  const readingForm = Object.hasOwn(readingForms, subcommand) ? readingForms[subcommand] : null;

  if (!readingForm) {
    return false;
  }

  if (readingForm.anyArguments) {
    return true;
  }

  if (readingForm.refusedOptions) {
    return keepsRefusedOptionsOut(invocation, readingForm.refusedOptions, appendsInputWords);
  }

  if (argumentWords.length === 0) {
    return Boolean(readingForm.withoutArguments);
  }

  return Boolean(readingForm.firstArguments?.includes(argumentWords[0])) || isListingCall(argumentWords, readingForm);
}

function isListingCall(argumentWords, { listingOptions = [], optionsWithAValue = [], patternOptions = [] }) {
  let holdsPatternOption = false;
  let positionalWordCount = 0;

  for (let index = 0; index < argumentWords.length; index += 1) {
    const word = argumentWords[index];

    if (!word.startsWith("-")) {
      positionalWordCount += 1;
      continue;
    }

    const [option, inlineValue] = word.split(OPTION_VALUE_SEPARATOR);

    if (!listingOptions.includes(option)) {
      return false;
    }

    holdsPatternOption ||= patternOptions.includes(option);

    if (optionsWithAValue.includes(option) && inlineValue === undefined && argumentWords[index + 1] && !argumentWords[index + 1].startsWith("-")) {
      index += 1;
    }
  }

  return positionalWordCount === 0 || holdsPatternOption;
}

function neverRunReasonOf({ subcommand, argumentWords, arguments: words }, workingFolder, gitSettings, appendsInputWords) {
  const deniedReason = Object.hasOwn(gitSettings.deniedSubcommands, subcommand) ? gitSettings.deniedSubcommands[subcommand] : null;
  const options = optionsOf(argumentWords);

  if (deniedReason) {
    return `git ${subcommand} is never run here: ${deniedReason}`;
  }

  if (subcommand === "add" && holdsAnyOption(options, FORCE_OPTIONS)) {
    return `git add -f is never run here: it stages a file the ignore list keeps out, such as .workspace/`;
  }

  if (subcommand === "reset" && options.some((option) => DISCARDING_RESET_MODES.includes(option))) {
    return `git reset --hard, --merge and --keep are never run here: ${DISCARDS_WORK}`;
  }

  if (subcommand === "branch") {
    return branchRefusalOf(words, appendsInputWords);
  }

  if (subcommand === "checkout" && holdsAnyOption(options, BRANCH_RESET_OPTIONS)) {
    return `git checkout -B is never run here: it resets a branch to another commit with no check, so it can drop commits; to bring local main back to origin/main, run \`${SWITCH_SYNC_FORM}\`, which the guard allows where no commit of main is lost`;
  }

  if (subcommand === "checkout" && (holdsAnyOption(options, FORCE_OPTIONS) || checksOutAPath(argumentWords, workingFolder))) {
    return `git checkout -f, git checkout -- and git checkout of a path are never run here: ${DISCARDS_WORK}`;
  }

  if (subcommand === "switch" && (holdsAnyOption(options, FORCE_OPTIONS) || options.includes("--discard-changes"))) {
    return `git switch -f and git switch --discard-changes are never run here: ${DISCARDS_WORK}`;
  }

  if (subcommand === "switch") {
    const switchRefusal = switchRefusalOf(words, workingFolder, appendsInputWords);

    if (switchRefusal) {
      return switchRefusal;
    }
  }

  if (isWorktreeRemove(subcommand, argumentWords)) {
    return worktreeRemoveRefusalOf(argumentWords, workingFolder);
  }

  return null;
}

function checksOutAPath(argumentWords, workingFolder) {
  if (argumentWords.includes(END_OF_OPTIONS)) {
    return true;
  }

  const positionalWords = [];

  for (let index = 0; index < argumentWords.length; index += 1) {
    if (BRANCH_NAMING_OPTIONS.has(argumentWords[index])) {
      index += 1;
    } else if (!argumentWords[index].startsWith("-")) {
      positionalWords.push(argumentWords[index]);
    }
  }

  return positionalWords.length > 1 || positionalWords.some((word) => word === CURRENT_FOLDER || fs.existsSync(path.resolve(workingFolder, word)));
}
