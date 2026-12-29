import fs from "node:fs";
import { MISSING_SETUP_HINT } from "../HookIo.mjs";
import path from "node:path";
import { SHARED_SETTINGS_PATH, readSharedSettings } from "../../../run-checklist/scripts/settings/MaintainerSettings.mjs";

const ANY_ARGUMENTS = Object.freeze({ anyArguments: true });

export const BUILT_IN_GIT_SETTINGS = Object.freeze({
  deniedSubcommands: {
    push: "a push is the moment the tree goes public, and without its config the guard cannot ask the person who runs the session by the push rules, so it denies every push",
    tag: "a version is named only by the 3 manifests, and the git log of the manifests shows each move of it",
    clean: "it can delete the ignored .workspace/, which has no copy in the repository",
    restore: "it discards uncommitted work",
    stash: "it hides uncommitted work that another session may be editing",
    "update-ref": "it moves or deletes a branch or a ref with no check, so it can drop commits",
  },
  askedSubcommands: {},
  readingForms: {
    tag: { withoutArguments: true, firstArguments: ["-l", "--list"] },
    stash: { withoutArguments: false, firstArguments: ["list", "show"] },
  },
  subagentReadingForms: {
    status: ANY_ARGUMENTS,
    diff: ANY_ARGUMENTS,
    log: ANY_ARGUMENTS,
    show: ANY_ARGUMENTS,
    "ls-files": ANY_ARGUMENTS,
    blame: ANY_ARGUMENTS,
    "rev-parse": ANY_ARGUMENTS,
    "cat-file": ANY_ARGUMENTS,
    describe: ANY_ARGUMENTS,
    grep: ANY_ARGUMENTS,
    "check-ignore": ANY_ARGUMENTS,
    "ls-tree": ANY_ARGUMENTS,
    "merge-base": ANY_ARGUMENTS,
    "rev-list": { refusedOptions: { letters: "", longOptions: ["--output"] } },
    "for-each-ref": ANY_ARGUMENTS,
    archive: { refusedOptions: { letters: "o", longOptions: ["--output", "--remote", "--exec"] } },
    branch: {
      withoutArguments: true,
      listingOptions: ["-l", "--list", "-a", "-r", "-v", "-vv", "--show-current", "--contains", "--merged"],
      optionsWithAValue: ["--contains", "--merged"],
      patternOptions: ["-l", "--list"],
    },
    worktree: { firstArguments: ["list"] },
    remote: { withoutArguments: true, firstArguments: ["show", "get-url"], listingOptions: ["-v"] },
    stash: { firstArguments: ["list", "show"] },
    tag: { withoutArguments: true, firstArguments: ["-l", "--list"] },
  },
});

export const GUARD_SETTING_KEYS = Object.freeze(Object.keys(BUILT_IN_GIT_SETTINGS));

export function readGuardGitSettings(repositoryRoot) {
  const sharedSettingsFile = path.join(repositoryRoot, SHARED_SETTINGS_PATH);

  if (!fs.existsSync(sharedSettingsFile)) {
    return builtInSettingsBecause(`${SHARED_SETTINGS_PATH} is missing; ${MISSING_SETUP_HINT}`);
  }

  try {
    return { gitSettings: configuredGitSettingsOf(readSharedSettings(sharedSettingsFile)), configProblem: null };
  } catch (error) {
    return builtInSettingsBecause(`${SHARED_SETTINGS_PATH} is not readable (${error.message})`);
  }
}

function configuredGitSettingsOf(sharedSettings) {
  const gitSettings = sharedSettings.hooks?.git;
  const missingKeys = GUARD_SETTING_KEYS.filter((key) => typeof gitSettings?.[key] !== "object" || gitSettings[key] === null);

  if (missingKeys.length > 0) {
    throw new Error(`hooks.git has no ${missingKeys.join(", ")}`);
  }

  return gitSettings;
}

function builtInSettingsBecause(configProblem) {
  return { gitSettings: BUILT_IN_GIT_SETTINGS, configProblem: `${configProblem}, so the guard denied by its built-in list` };
}
