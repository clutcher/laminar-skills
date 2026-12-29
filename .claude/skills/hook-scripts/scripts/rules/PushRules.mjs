import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { Decision, SHARED_SETTINGS_PATH } from "../HookIo.mjs";
import { missingChecklistRefusalOf } from "./ChecklistBeforePush.mjs";
import { END_OF_OPTIONS, OPTION_VALUE_SEPARATOR, holdsAnyOption } from "./GitOptions.mjs";
import { MAIN_BRANCH_RULE, isMainBranchRef } from "./MainBranch.mjs";

const OPTIONS_WITH_A_VALUE = ["-o", "--push-option", "--receive-pack", "--exec", "--repo"];
const REPOSITORY_OPTION = "--repo";
const EVERY_BRANCH_OPTIONS = ["--all", "--branches"];
const EVERY_TAG_OPTION = "--tags";
const TAG_PUBLISHING_OPTIONS = [EVERY_TAG_OPTION, "--follow-tags"];
const BRANCH_REF_PREFIX = "refs/heads/";
const CURRENT_BRANCH_ALIASES = ["HEAD", "@"];
const REFSPEC_SEPARATOR = ":";
const DELETE_OPTIONS = Object.freeze({ letters: "d", longOptions: ["--delete"] });
const DEFAULT_REMOTE = "origin";
const UNNAMED_BRANCH = "the current branch (git could not name it)";
const GIT_READ_TIMEOUT_MILLISECONDS = 5000;
const CURRENT_BRANCH_REFSPEC = "HEAD";
const MATCHING_BRANCHES_REFSPEC = ":";
const BASE_BRANCH = "main";
const PUBLISH_CHECK_FOLDER = ".claude/skills/check-before-push/scripts";
export const PUBLISH_CHECK_BUDGET_MILLISECONDS = 100000;
const PUBLISH_CHECK_DEFECT_EXIT = 1;
const PUBLISH_CHECKS = Object.freeze([
  { script: "check-range.mjs", argumentsOf: (baseRef, pushedRef) => ["--from", baseRef, "--to", pushedRef], resultLinePattern: /^TOTAL \d+ commits/m },
  { script: "excluded-content-check.mjs", argumentsOf: (baseRef, pushedRef) => [".", `${baseRef}..${pushedRef}`], resultLinePattern: /^commits with a match: /m },
]);

export const PUSH_RULE_AUTHOR_YES = "author-yes";
export const PUSH_RULE_PULL_REQUEST = "pull-request";
export const PUSH_RULES = Object.freeze([PUSH_RULE_AUTHOR_YES, PUSH_RULE_PULL_REQUEST]);

export function pushRulingOf(argumentWords, appendsInputWords, workingFolder, pushSettings, pushRule = PUSH_RULE_AUTHOR_YES, publishCheckBudgetMilliseconds = PUBLISH_CHECK_BUDGET_MILLISECONDS) {
  if (!PUSH_RULES.includes(pushRule)) {
    return { decision: Decision.DENY, reason: `git push is never run here: hooks.git.pushRule is \`${pushRule}\` and must be one of ${PUSH_RULES.join(", ")}` };
  }

  if (appendsInputWords || argumentWords.some((word) => word.expands || word.holdsGlob)) {
    return { decision: Decision.DENY, reason: `git push with a word built from a variable, a command substitution, a glob or the input of xargs is never run here: the guard cannot tell whether it forces or deletes main, so write each option and refspec out literally` };
  }

  const pushRequest = pushRequestOf(argumentWords.map((word) => word.text));

  if (isDeniedPush(pushRequest, pushSettings)) {
    return { decision: Decision.DENY, reason: `git push with a force, a mirror or a prune is never run here: ${pushSettings.deniedReason}` };
  }

  const deletedMainBranch = deletedBranchesOf(pushRequest).find(isMainBranchRef);

  if (deletedMainBranch) {
    return { decision: Decision.DENY, reason: `git push that deletes ${deletedMainBranch} is never run: ${MAIN_BRANCH_RULE}` };
  }

  if (holdsAnyOption(pushRequest.options, pushSettings.readingOptions)) {
    return null;
  }

  const currentBranch = readCurrentBranch(workingFolder);

  if (pushRule === PUSH_RULE_PULL_REQUEST && getPushedBranches(pushRequest, currentBranch).some(isMainBranchRef)) {
    return { decision: Decision.DENY, reason: `git push to main is never run here: ${pushSettings.mainBranchReason}` };
  }

  const remote = pushRequest.remote ?? readUpstreamRemote(workingFolder, currentBranch) ?? DEFAULT_REMOTE;
  const publishCheckRefusal = publishCheckRefusalOf(pushRequest, remote, currentBranch, workingFolder, publishCheckBudgetMilliseconds);

  if (publishCheckRefusal) {
    return { decision: Decision.DENY, reason: publishCheckRefusal };
  }

  return { decision: Decision.ASK, reason: `git push sends ${describePushedRefs(pushRequest, currentBranch)} to ${remote}: ${pushSettings.askedReason}` };
}

function pushRequestOf(argumentWords) {
  const options = [];
  const positionalWords = [];
  let repository = null;

  for (let index = 0; index < argumentWords.length; index += 1) {
    const word = argumentWords[index];

    if (word === END_OF_OPTIONS) {
      positionalWords.push(...argumentWords.slice(index + 1));
      break;
    }

    if (!word.startsWith("-")) {
      positionalWords.push(word);
      continue;
    }

    const [option, inlineValue] = word.split(OPTION_VALUE_SEPARATOR);
    const takesTheNextWord = OPTIONS_WITH_A_VALUE.includes(option) && inlineValue === undefined;
    const optionValue = takesTheNextWord ? argumentWords[index + 1] : inlineValue;
    options.push(option);

    if (option === REPOSITORY_OPTION) {
      repository = optionValue ?? null;
    }

    if (takesTheNextWord) {
      index += 1;
    }
  }

  return repository
    ? { options, remote: repository, refspecs: positionalWords }
    : { options, remote: positionalWords[0] ?? null, refspecs: positionalWords.slice(1) };
}

function isDeniedPush({ options, refspecs }, pushSettings) {
  return holdsAnyOption(options, pushSettings.deniedOptions) || refspecs.some((refspec) => pushSettings.deniedRefspecPrefixes.some((prefix) => refspec.startsWith(prefix)));
}

function getPushedBranches({ options, refspecs }, currentBranch) {
  if (options.some((option) => EVERY_BRANCH_OPTIONS.includes(option))) {
    return ["main"];
  }

  if (refspecs.length === 0) {
    return currentBranch ? [currentBranch] : [];
  }

  return refspecs.map((refspec) => getTargetBranch(refspec, currentBranch));
}

function getTargetBranch(refspec, currentBranch) {
  const target = refspec.includes(REFSPEC_SEPARATOR) ? refspec.slice(refspec.lastIndexOf(REFSPEC_SEPARATOR) + REFSPEC_SEPARATOR.length) : refspec;

  return CURRENT_BRANCH_ALIASES.includes(target) && currentBranch ? currentBranch : target;
}

function deletedBranchesOf({ options, refspecs }) {
  if (holdsAnyOption(options, DELETE_OPTIONS)) {
    return refspecs.flatMap((refspec) => refspec.split(REFSPEC_SEPARATOR)).filter(Boolean);
  }

  return refspecs.filter((refspec) => refspec.startsWith(REFSPEC_SEPARATOR)).map((refspec) => refspec.slice(REFSPEC_SEPARATOR.length)).filter(Boolean);
}

function describePushedRefs({ options, refspecs }, currentBranch) {
  const isDelete = holdsAnyOption(options, DELETE_OPTIONS);
  const pushedRefs = refspecs.map((refspec) => describeRefspec(refspec, isDelete));

  if (options.some((option) => EVERY_BRANCH_OPTIONS.includes(option))) {
    pushedRefs.push("every local branch");
  }

  if (options.includes(EVERY_TAG_OPTION)) {
    pushedRefs.push("every tag");
  }

  if (pushedRefs.length === 0) {
    pushedRefs.push(currentBranch ? `branch ${currentBranch}` : UNNAMED_BRANCH);
  }

  return pushedRefs.join(" and ");
}

function describeRefspec(refspec, isDelete) {
  if (isDelete) {
    return `a delete of branch ${refspec}`;
  }

  if (refspec.startsWith(REFSPEC_SEPARATOR) && refspec.length > REFSPEC_SEPARATOR.length) {
    return `a delete of branch ${refspec.slice(REFSPEC_SEPARATOR.length)}`;
  }

  return refspec.includes(REFSPEC_SEPARATOR) ? `refspec ${refspec}` : `branch ${refspec}`;
}

function publishCheckRefusalOf(pushRequest, remote, currentBranch, workingFolder, budgetMilliseconds) {
  const deadline = Date.now() + budgetMilliseconds;
  const repositoryRoot = readGitOutput(workingFolder, ["rev-parse", "--show-toplevel"]);

  if (!repositoryRoot || !fs.existsSync(path.join(repositoryRoot, SHARED_SETTINGS_PATH))) {
    return null;
  }

  if (pushesUnnamedRefs(pushRequest)) {
    return `git push of every branch, of the matching branches or of tags is never run here: the publish check needs each pushed branch by its name, so write each branch out`;
  }

  const pushedRefs = getPushedSourceRefs(pushRequest, currentBranch);

  if (pushedRefs.length === 0) {
    return null;
  }

  const baseRef = `${remote}/${BASE_BRANCH}`;

  if (!readGitOutput(repositoryRoot, ["rev-parse", "--verify", "--quiet", `${baseRef}^{commit}`])) {
    return `git push is refused, because the publish check cannot run: ${baseRef} names no commit, so fetch ${remote} first, or name the remote by its name`;
  }

  const unresolvedRef = pushedRefs.find((pushedRef) => !isPushedBranch(pushedRef, currentBranch, repositoryRoot));

  if (unresolvedRef) {
    return `git push of ${unresolvedRef} is refused: the publish check resolves only a local branch as the source of a refspec, so name each pushed branch, and let a tag or a commit reach the remote by a push of a person in a terminal`;
  }

  const missingChecklistRefusal = pushedRefs.map((pushedRef) => missingChecklistRefusalOf(repositoryRoot, pushedRef)).find(Boolean);

  if (missingChecklistRefusal) {
    return missingChecklistRefusal;
  }

  for (const pushedRef of pushedRefs) {
    const refusal = PUBLISH_CHECKS.map((publishCheck) => publishCheckRunRefusalOf(publishCheck, repositoryRoot, baseRef, pushedRef, deadline)).find(Boolean);

    if (refusal) {
      return refusal;
    }
  }

  return null;
}

function pushesUnnamedRefs({ options, refspecs }) {
  return options.some((option) => EVERY_BRANCH_OPTIONS.includes(option) || TAG_PUBLISHING_OPTIONS.includes(option)) || refspecs.includes(MATCHING_BRANCHES_REFSPEC);
}

function getPushedSourceRefs({ options, refspecs }, currentBranch) {
  if (holdsAnyOption(options, DELETE_OPTIONS)) {
    return [];
  }

  if (refspecs.length === 0) {
    return [currentBranch ?? CURRENT_BRANCH_REFSPEC];
  }

  return refspecs
    .filter((refspec) => !refspec.startsWith(REFSPEC_SEPARATOR))
    .map((refspec) => refspec.replace(/^\+/, "").split(REFSPEC_SEPARATOR)[0])
    .map((source) => (CURRENT_BRANCH_ALIASES.includes(source) && currentBranch ? currentBranch : source));
}

function isPushedBranch(pushedRef, currentBranch, repositoryRoot) {
  if (pushedRef === CURRENT_BRANCH_REFSPEC && !currentBranch) {
    return true;
  }

  const branchRef = pushedRef.startsWith(BRANCH_REF_PREFIX) ? pushedRef : `${BRANCH_REF_PREFIX}${pushedRef}`;

  return Boolean(readGitOutput(repositoryRoot, ["show-ref", "--verify", branchRef]));
}

function publishCheckRunRefusalOf({ script, argumentsOf, resultLinePattern }, repositoryRoot, baseRef, pushedRef, deadline) {
  const scriptPath = path.join(repositoryRoot, PUBLISH_CHECK_FOLDER, script);
  const checkedRange = `${baseRef}..${pushedRef}`;

  if (!fs.existsSync(scriptPath)) {
    return `git push is refused, because the publish check cannot run: ${PUBLISH_CHECK_FOLDER}/${script} is missing in this checkout`;
  }

  const millisecondsLeft = deadline - Date.now();

  if (millisecondsLeft <= 0) {
    return `git push is refused, because the publish check ran out of its shared time before ${script} could run on ${checkedRange}`;
  }

  const run = spawnSync(process.execPath, [scriptPath, ...argumentsOf(baseRef, pushedRef)], { cwd: repositoryRoot, encoding: "utf8", timeout: millisecondsLeft });
  const output = `${run.stdout ?? ""}${run.stderr ?? ""}`.trim();

  if (run.status === 0) {
    return null;
  }

  if (run.status === PUBLISH_CHECK_DEFECT_EXIT && resultLinePattern.test(output)) {
    return `git push is refused: the publish check ${script} found a defect in ${checkedRange}; fix it in the commit that added it before the push\n${output}`;
  }

  if (run.error?.code === "ETIMEDOUT") {
    return `git push is refused, because the publish check ran out of its shared time while ${script} ran on ${checkedRange}`;
  }

  return `git push is refused, because the publish check ${script} could not run on ${checkedRange} (exit ${run.status ?? run.signal ?? run.error?.message})\n${output}`;
}

function readCurrentBranch(workingFolder) {
  return readGitOutput(workingFolder, ["symbolic-ref", "--quiet", "--short", "HEAD"]);
}

function readUpstreamRemote(workingFolder, branch) {
  if (!branch) {
    return null;
  }

  return readGitOutput(workingFolder, ["config", "--get", `branch.${branch}.remote`]);
}

function readGitOutput(workingFolder, gitArguments) {
  try {
    const output = execFileSync("git", ["-C", workingFolder, ...gitArguments], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: GIT_READ_TIMEOUT_MILLISECONDS });
    return output.trim() || null;
  } catch {
    return null;
  }
}
