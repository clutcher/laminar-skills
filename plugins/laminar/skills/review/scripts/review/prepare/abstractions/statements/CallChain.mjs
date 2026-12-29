const LINK_BEFORE_A_CALL = /(?:\?\.|!?\.|->|::)\s*$/;

const TYPE_ARGUMENTS = /<[^<>()]*>$/;

const NAME = /[\p{L}\p{N}_$@]*$/u;

const CLOSING_BRACKETS = Object.freeze([")", "]", "}"]);

const OPENING_BRACKETS = Object.freeze(["(", "[", "{"]);

const QUOTE_MARKS = Object.freeze(['"', "'", "`"]);

const LINES_OF_A_CHAIN = 40;

function findOpeningBracket(text, closingAt) {
  let openCount = 0;
  for (let at = closingAt; at >= 0; at -= 1) {
    const mark = text[at];
    if (QUOTE_MARKS.includes(mark)) at = at === 0 ? -1 : text.lastIndexOf(mark, at - 1);
    else if (CLOSING_BRACKETS.includes(mark)) openCount += 1;
    else if (OPENING_BRACKETS.includes(mark)) openCount -= 1;
    if (openCount === 0) return at;
  }
  return 0;
}

function removeTheBrackets(text) {
  let rest = text.trimEnd();
  while (CLOSING_BRACKETS.includes(rest.at(-1))) rest = rest.slice(0, findOpeningBracket(rest, rest.length - 1)).trimEnd();
  return rest.replace(TYPE_ARGUMENTS, "");
}

function findStartOfTheChain(text) {
  const link = LINK_BEFORE_A_CALL.exec(text);
  if (link === null) return text.length;
  return findStartOfTheChain(removeTheBrackets(text.slice(0, link.index)).replace(NAME, ""));
}

export function findPlaceOfTheChain(fileLines, { line, col }) {
  const firstLine = Math.max(1, line - LINES_OF_A_CHAIN);
  const textBeforeTheCall = [...fileLines.slice(firstLine - 1, line - 1), fileLines[line - 1].slice(0, col)].join("\n");
  const linesBeforeTheChain = textBeforeTheCall.slice(0, findStartOfTheChain(textBeforeTheCall)).split("\n");
  return { line: firstLine + linesBeforeTheChain.length - 1, col: linesBeforeTheChain.at(-1).length };
}
