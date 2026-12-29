import { OPTION_VALUE_SEPARATOR } from "./GitOptions.mjs";

const LONG_OPTION_PREFIX = "--";
const SHORT_OPTION_PREFIX = "-";

export function keepsRefusedOptionsOut({ arguments: words, setsConfig }, refusedOptions, appendsInputWords) {
  if (setsConfig || appendsInputWords) {
    return false;
  }

  return words.every((word) => !word.expands && !passesRefusedOption(word.text, refusedOptions));
}

export function describeRefusedOptions({ letters, longOptions }) {
  return [...[...letters].map((letter) => `${SHORT_OPTION_PREFIX}${letter}`), ...longOptions].join(", ");
}

function passesRefusedOption(text, { letters, longOptions }) {
  if (text.startsWith(LONG_OPTION_PREFIX)) {
    const [name] = text.split(OPTION_VALUE_SEPARATOR);
    return name !== LONG_OPTION_PREFIX && longOptions.some((longOption) => longOption.startsWith(name));
  }

  return text.startsWith(SHORT_OPTION_PREFIX) && [...letters].some((letter) => text.includes(letter));
}
