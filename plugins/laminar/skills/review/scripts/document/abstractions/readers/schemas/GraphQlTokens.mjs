const TOKEN_PATTERN = /(?<string>"""(?:\\"""|[\s\S])*?(?:"""|$)|"(?:[^"\\\n]|\\.)*"?)|(?<comment>#.*)|(?<punctuator>\.\.\.)|(?<word>[_\p{L}\p{N}-][_\p{L}\p{N}.+-]*?(?=\.\.\.|[^_\p{L}\p{N}.+-]|$))|(?<mark>[^\s,])/gu;

const DESCRIPTION_FENCE = '"""';

const blank = text => text.replace(/[^\n]/g, " ");

function createCodeOfTheMatch({ string, comment }, text) {
  if (comment !== undefined) return blank(text);
  if (string === undefined) return text;
  if (string.startsWith(DESCRIPTION_FENCE) || string.length < 2) return blank(text);
  return `""${blank(text.slice(2))}`;
}

class LineOffsets {
  constructor(lines) {
    this.offsets = [];
    let offset = 0;
    for (const line of lines) {
      this.offsets.push(offset);
      offset += line.length + 1;
    }
  }

  findPosition(offset) {
    const line = this.offsets.findLastIndex(start => start <= offset);
    return { line, column: offset - this.offsets[line] };
  }
}

function createToken({ 0: text, index, groups }, lineOffsets) {
  const start = lineOffsets.findPosition(index);
  const end = lineOffsets.findPosition(index + text.length - 1);
  return { text, isAString: groups.string !== undefined, line: start.line, column: start.column, endLine: end.line, endColumn: end.column + 1 };
}

export function scanGraphQl(lines) {
  const text = lines.join("\n");
  const lineOffsets = new LineOffsets(lines);
  const matches = [...text.matchAll(TOKEN_PATTERN)];
  const tokens = matches.filter(({ groups }) => groups.comment === undefined).map(match => createToken(match, lineOffsets));
  const comments = matches.filter(({ groups }) => groups.comment !== undefined).map(match => createToken(match, lineOffsets));
  const codeLines = text.replace(TOKEN_PATTERN, (...found) => createCodeOfTheMatch(found.at(-1), found[0])).split("\n");
  return { tokens, comments, codeLines };
}
