import { linesOf } from "./MarkdownLines.mjs";

const FENCE_START = "```";
const CODE_SPAN = /`([^`]+)`/g;
const LONG_OPTION = /(?<=^|\s)--[a-z][a-z-]*/g;
const OPTION_START = "--";
const SCRIPT_SUFFIX = ".mjs";

export function listCommandOptions(markdownText) {
  const options = listCodeTexts(markdownText)
    .filter((codeText) => codeText.startsWith(OPTION_START) || codeText.includes(SCRIPT_SUFFIX))
    .flatMap((codeText) => codeText.match(LONG_OPTION) ?? []);

  return [...new Set(options)];
}

function listCodeTexts(markdownText) {
  const codeTexts = [];
  let isInsideAFence = false;

  for (const line of linesOf(markdownText)) {
    if (line.trimStart().startsWith(FENCE_START)) {
      isInsideAFence = !isInsideAFence;
    } else if (isInsideAFence) {
      codeTexts.push(line);
    } else {
      codeTexts.push(...[...line.matchAll(CODE_SPAN)].map((match) => match[1]));
    }
  }

  return codeTexts;
}
