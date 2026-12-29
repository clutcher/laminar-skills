import { commandNameOf } from "../shell/ExecutedCommands.mjs";

const GIT_OPTIONS_WITH_A_VALUE = new Set(["-C", "-c", "--git-dir", "--work-tree", "--namespace", "--exec-path", "--config-env", "--super-prefix", "--list-cmds"]);
const WORKING_FOLDER_OPTION = "-C";
const CONFIG_OPTION = /^(?:-c$|--config-env(?:=|$))/;

export function gitInvocationOf(words) {
  if (commandNameOf(words) !== "git") {
    return null;
  }

  let index = 1;
  let workingFolder = null;
  let setsConfig = false;

  while (index < words.length && words[index].text.startsWith("-")) {
    const option = words[index].text;
    const takesAValue = GIT_OPTIONS_WITH_A_VALUE.has(option);

    if (option === WORKING_FOLDER_OPTION) {
      workingFolder = words[index + 1]?.text ?? null;
    }

    setsConfig ||= CONFIG_OPTION.test(option);
    index += takesAValue ? 2 : 1;
  }

  if (index >= words.length) {
    return null;
  }

  return { subcommand: words[index].text, argumentWords: words.slice(index + 1).map((word) => word.text), arguments: words.slice(index + 1), workingFolder, setsConfig };
}
