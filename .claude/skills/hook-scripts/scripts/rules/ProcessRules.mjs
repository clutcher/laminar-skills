import { commandNameOf } from "../shell/ExecutedCommands.mjs";

const OPTIONS_THAT_NAME_A_PROCESS = [/^-[PFgs]/, /^--(?:parent|pidfile|pgroup|session)\b/];
const OPTIONS_THAT_STOP_NOTHING = new Set(["-l", "--list", "-V", "--version", "--help"]);

export function processDenialOf(words, { isInWaitLoop }) {
  const commandName = commandNameOf(words);
  const options = words.slice(1).map((word) => word.text).filter((text) => text.startsWith("-"));

  if (isInWaitLoop && commandName === "pgrep" && options.some(comparesTheFullCommandLine)) {
    return "a loop never waits on pgrep -f, because the pattern can match the command line of the loop itself, and the loop then never ends: wait on the end file of the run, or on the process id with kill -0 <pid> (.claude/rules/session-work.md, Background tasks)";
  }

  if (stopsProcessesByName(commandName, options)) {
    return `${commandName} is never run with a name or a pattern, because it also stops the processes of other sessions: stop the task by its task id, or the process by the id you noted at its start (.claude/rules/session-work.md, Background tasks)`;
  }

  return null;
}

function comparesTheFullCommandLine(option) {
  return option === "--full" || /^-[A-Za-z]*f/.test(option);
}

function stopsProcessesByName(commandName, options) {
  if (options.some((option) => OPTIONS_THAT_STOP_NOTHING.has(option))) {
    return false;
  }

  return commandName === "killall" || (commandName === "pkill" && !options.some(namesAProcess));
}

function namesAProcess(option) {
  return OPTIONS_THAT_NAME_A_PROCESS.some((pattern) => pattern.test(option));
}
