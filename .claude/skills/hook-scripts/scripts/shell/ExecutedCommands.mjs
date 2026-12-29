import path from "node:path";
import { parseShellCommands } from "./ShellParser.mjs";
import { findCommandsInWaitLoops } from "./WaitLoops.mjs";

const SHELL_NAMES = new Set(["bash", "sh", "zsh", "dash", "ksh"]);
const RESERVED_WORDS = new Set(["if", "then", "else", "elif", "do", "while", "until", "!", "{", "time"]);
const PLAIN_WRAPPERS = new Set(["command", "nohup", "exec", "builtin"]);
const WRAPPERS_WITH_OPTIONS = new Set(["env", "sudo", "nice", "timeout", "stdbuf", "ionice", "xargs", "watch"]);
const OPTIONS_WITH_A_VALUE_BY_WRAPPER = {
  env: new Set(["-u", "-C", "-S"]),
  sudo: new Set(["-u", "-g", "-C", "-D", "-h", "-p", "-r", "-t", "-U"]),
  nice: new Set(["-n"]),
  timeout: new Set(["-s", "-k"]),
  stdbuf: new Set(["-i", "-o", "-e"]),
  ionice: new Set(["-c", "-n", "-p"]),
  xargs: new Set(["-n", "-I", "-P", "-L", "-s", "-d", "-E", "-a"]),
  watch: new Set(["-n"]),
};
const WRAPPERS_WITH_A_LEADING_VALUE = new Set(["timeout"]);
const INPUT_APPENDING_WRAPPER = "xargs";
const ASSIGNMENT_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*=/;
const NESTING_LIMIT = 8;

export function executedCommandsOf(scriptText, nestingDepth = 0) {
  if (nestingDepth > NESTING_LIMIT) {
    return [];
  }

  const parsedCommands = parseShellCommands(scriptText);
  const commandsInWaitLoops = findCommandsInWaitLoops(parsedCommands);

  return parsedCommands.flatMap((command) => {
    const commandStart = commandStartOf(command.words);
    const words = command.words.slice(commandStart);
    const appendsInputWords = command.words.slice(0, commandStart).some((word) => path.posix.basename(word.text) === INPUT_APPENDING_WRAPPER);
    const nestedScripts = nestedScriptsOf(words, command);

    return [{ words, appendsInputWords, isInWaitLoop: commandsInWaitLoops.has(command), heredocs: command.heredocs, hereStrings: command.hereStrings }, ...nestedScripts.flatMap((nestedScript) => executedCommandsOf(nestedScript, nestingDepth + 1))];
  });
}

export function commandNameOf(words) {
  return words.length === 0 ? "" : path.posix.basename(words[0].text);
}

function commandStartOf(words) {
  let start = 0;

  while (start < words.length) {
    const name = path.posix.basename(words[start].text);

    if (ASSIGNMENT_PATTERN.test(words[start].text) || RESERVED_WORDS.has(words[start].text) || PLAIN_WRAPPERS.has(name)) {
      start += 1;
    } else if (WRAPPERS_WITH_OPTIONS.has(name)) {
      start = indexAfterWrapperOptions(words, start, name);
    } else {
      break;
    }
  }

  return start;
}

function indexAfterWrapperOptions(words, wrapperIndex, wrapperName) {
  const optionsWithAValue = OPTIONS_WITH_A_VALUE_BY_WRAPPER[wrapperName];
  let index = wrapperIndex + 1;

  while (index < words.length && (words[index].text.startsWith("-") || ASSIGNMENT_PATTERN.test(words[index].text))) {
    index += optionsWithAValue.has(words[index].text) ? 2 : 1;
  }

  return WRAPPERS_WITH_A_LEADING_VALUE.has(wrapperName) ? index + 1 : index;
}

function nestedScriptsOf(words, command) {
  const name = commandNameOf(words);

  if (name === "eval") {
    return [words.slice(1).map((word) => word.text).join(" ")];
  }

  if (!SHELL_NAMES.has(name)) {
    return [];
  }

  const commandOptionIndex = words.findIndex((word, index) => index > 0 && /^-[A-Za-z]*c[A-Za-z]*$/.test(word.text));

  if (commandOptionIndex !== -1) {
    const scriptWord = words.slice(commandOptionIndex + 1).find((word) => !word.text.startsWith("-"));
    return scriptWord ? [scriptWord.text] : [];
  }

  const readsTheScriptFromInput = words.slice(1).every((word) => word.text.startsWith("-"));

  return readsTheScriptFromInput ? [...command.heredocs.map((heredoc) => heredoc.body), ...command.hereStrings] : [];
}
