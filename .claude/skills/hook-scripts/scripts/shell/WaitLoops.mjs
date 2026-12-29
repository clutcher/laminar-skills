const WAIT_LOOP_WORDS = new Set(["while", "until"]);
const OTHER_LOOP_WORDS = new Set(["for", "select"]);
const WORDS_BEFORE_A_COMMAND = new Set(["do", "then", "else", "{", "!", "time"]);
const LOOP_END_WORD = "done";
const SLEEP_COMMAND = "sleep";

export function findCommandsInWaitLoops(parsedCommands) {
  const commandsInWaitLoops = new Set();
  const openLoops = [];

  for (const command of sortByPosition(parsedCommands)) {
    const firstWord = getFirstWord(command);

    if (WAIT_LOOP_WORDS.has(firstWord) || OTHER_LOOP_WORDS.has(firstWord)) {
      openLoops.push({ mayWait: WAIT_LOOP_WORDS.has(firstWord), commands: [] });
    }

    openLoops.forEach((openLoop) => openLoop.commands.push(command));

    if (firstWord === LOOP_END_WORD) {
      addWaitingCommands(openLoops.pop(), commandsInWaitLoops);
    }
  }

  return commandsInWaitLoops;
}

function sortByPosition(parsedCommands) {
  return parsedCommands.filter((command) => command.words.length > 0).sort((left, right) => left.words[0].startIndex - right.words[0].startIndex);
}

function getFirstWord(command) {
  return command.words.find((word) => !WORDS_BEFORE_A_COMMAND.has(word.text))?.text;
}

function addWaitingCommands(loop, commandsInWaitLoops) {
  if (loop?.mayWait && loop.commands.some((command) => getFirstWord(command) === SLEEP_COMMAND)) {
    loop.commands.forEach((command) => commandsInWaitLoops.add(command));
  }
}
