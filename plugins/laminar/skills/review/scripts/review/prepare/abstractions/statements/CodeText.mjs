import { buildWholeWordPattern } from "../../../../code/index.mjs";

const MAXIMUM_SIGNATURE_LINES = 12;

const OPENS_A_BODY_PATTERN = /\s*\{\s*$/;

const LETTER_OR_DIGIT_PATTERN = /[\p{L}\p{N}]/u;

const TEXT_LITERAL_PATTERN = /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`/g;

export const holdsTheName = (text, name) => buildWholeWordPattern(name).test(text);

export const holdsWords = text => LETTER_OR_DIGIT_PATTERN.test(text);

export const hideTexts = line => line.replace(TEXT_LITERAL_PATTERN, text => " ".repeat(text.length));

export const removeTheOpeningOfTheBody = text => text.replace(OPENS_A_BODY_PATTERN, "").trim();

const countRoundBracketsLeftOpen = text => text.split("(").length - text.split(")").length;

export function findLastLineOfTheHead(fileLines, { from, to }) {
  const lastLine = Math.min(to, from + MAXIMUM_SIGNATURE_LINES - 1);
  let open = 0;
  for (let line = from; line <= lastLine; line++) {
    open += countRoundBracketsLeftOpen(fileLines[line - 1] ?? "");
    if (open <= 0) return line;
  }
  return lastLine;
}

export const listLineNumbers = ({ from, to }) => Array.from({ length: to - from + 1 }, (unused, index) => from + index);

export const joinLines =(fileLines, { from, to }) => fileLines.slice(from - 1, to).map(line => line.trimEnd()).join("\n");
