const END_OF_OPTIONS = "--";
const SHORT_OPTIONS_WITH_A_VALUE = new Set(["m", "F", "C", "c", "t"]);
const LONG_OPTIONS_WITH_A_VALUE = new Set(["--message", "--file", "--reuse-message", "--reedit-message", "--author", "--date", "--template", "--cleanup", "--fixup", "--squash", "--trailer"]);
const STAGING_LONG_OPTIONS = new Set(["--all", "--include", "--only", "--pathspec-from-file"]);
const STAGING_SHORT_OPTIONS = new Set(["a", "i", "o"]);

export function stagesWhileItCommits(argumentWords) {
  for (let index = 0; index < argumentWords.length; index += 1) {
    const word = argumentWords[index];

    if (word === END_OF_OPTIONS) {
      return index + 1 < argumentWords.length;
    }

    if (word.startsWith("--")) {
      const optionName = word.split("=")[0];

      if (STAGING_LONG_OPTIONS.has(optionName)) {
        return true;
      }

      index += LONG_OPTIONS_WITH_A_VALUE.has(word) ? 1 : 0;
    } else if (word.startsWith("-") && word.length > 1) {
      const shortOptions = shortOptionsOf(word);

      if (shortOptions.letters.some((letter) => STAGING_SHORT_OPTIONS.has(letter))) {
        return true;
      }

      index += shortOptions.takesTheNextWord ? 1 : 0;
    } else {
      return true;
    }
  }

  return false;
}

function shortOptionsOf(word) {
  const letters = [];

  for (let position = 1; position < word.length; position += 1) {
    letters.push(word[position]);

    if (SHORT_OPTIONS_WITH_A_VALUE.has(word[position])) {
      return { letters, takesTheNextWord: position === word.length - 1 };
    }
  }

  return { letters, takesTheNextWord: false };
}
