export const END_OF_OPTIONS = "--";
export const OPTION_VALUE_SEPARATOR = "=";

const SHORT_OPTION_GROUP = /^-[A-Za-z]+$/;

export function optionsOf(argumentWords) {
  const endIndex = argumentWords.indexOf(END_OF_OPTIONS);
  return (endIndex === -1 ? argumentWords : argumentWords.slice(0, endIndex)).filter((word) => word.startsWith("-"));
}

export function holdsAnyOption(options, { letters, longOptions }) {
  return options.some((option) => longOptions.includes(option) || (SHORT_OPTION_GROUP.test(option) && [...option.slice(1)].some((letter) => letters.includes(letter))));
}
