import { commandNameOf } from "../shell/ExecutedCommands.mjs";

const END_OF_OPTIONS = "--";

export function removeDenialOf(words) {
  if (commandNameOf(words) !== "rm") {
    return null;
  }

  const argumentWords = words.slice(1);
  const endIndex = argumentWords.findIndex((word) => word.text === END_OF_OPTIONS);
  const options = argumentWords.filter((word, index) => (endIndex === -1 || index < endIndex) && word.text.startsWith("-")).map((word) => word.text);
  const targets = argumentWords.filter((word) => !options.includes(word.text) && word.text !== END_OF_OPTIONS);
  const isRecursive = options.some((option) => option === "--recursive" || isShortGroupHolding(option, /[rR]/));
  const isForced = options.some((option) => option === "--force" || isShortGroupHolding(option, /f/));
  const unsafeTarget = targets.map((word) => ({ word, kind: unsafeTargetKindOf(word) })).find((target) => target.kind);

  if (!isRecursive || !isForced || !unsafeTarget) {
    return null;
  }

  return `rm -rf on ${unsafeTarget.kind} (${unsafeTarget.word.text}) is never run: check that the path exists and write it out literally`;
}

function unsafeTargetKindOf(word) {
  if (word.expands) {
    return "a path built from a variable or a command substitution";
  }

  if (word.expandsHome) {
    return "the home folder or a path under it";
  }

  return word.holdsGlob ? "a path that holds a glob" : null;
}

function isShortGroupHolding(option, letterPattern) {
  return /^-[A-Za-z]+$/.test(option) && letterPattern.test(option.slice(1));
}
