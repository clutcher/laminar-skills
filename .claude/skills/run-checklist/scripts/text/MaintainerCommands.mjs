const FENCE_LINE = /^\s*```/;

const CODE_SPAN = /(`+)((?:(?!\1).)+)\1/g;

const COMMAND = /(?:^|\s)(?:node|python3|uv run|bash)\s+(?:--[^\s]+\s+)*"?([^\s"'`]+\.(?:mjs|js|py|sh))"?(?=\s|$)/g;

const END_OF_THE_COMMAND = /\s(?:\||&&|;|>|2>|<\s)/;

const LONG_OPTION = /(?:^|[\s[(|])(--[a-z][a-z0-9-]*)/g;

export function listCodeSpansOfTheLines(text) {
  const spans = [];
  let insideAFence = false;
  text.split("\n").forEach((line, index) => {
    if (FENCE_LINE.test(line)) {
      insideAFence = !insideAFence;
      return;
    }
    const found = insideAFence ? [line.trim()] : [...line.matchAll(CODE_SPAN)].map(match => match[2].trim());
    for (const span of found) spans.push({ span, lineNumber: index + 1 });
  });
  return spans;
}

export function listCommandsOfTheSpan(span) {
  const commands = [...span.matchAll(COMMAND)];
  return commands.map((match, index) => {
    const textAfterTheScript = span.slice(match.index + match[0].length, commands[index + 1]?.index);
    const [ownArguments] = textAfterTheScript.split(END_OF_THE_COMMAND);
    return { script: match[1], options: [...ownArguments.matchAll(LONG_OPTION)].map(option => option[1]) };
  });
}
