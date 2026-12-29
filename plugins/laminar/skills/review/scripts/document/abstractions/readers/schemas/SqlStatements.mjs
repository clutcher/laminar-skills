const STATEMENT_START_PATTERN = /^(?:CREATE|ALTER|DROP)\b/i;

const DOLLAR_QUOTE_PATTERN = /\$[A-Za-z_]*\$/y;

const blank = text => text.replace(/[^\n]/g, " ");

class SqlScan {
  constructor(lines) {
    this.text = lines.join("\n");
    this.code = "";
    this.mask = "";
    this.commentByLineMap = new Map();
    this.unclosedCommentOffset = undefined;
  }

  scanText() {
    let offset = 0;
    while (offset < this.text.length) offset = this.scanTokenAt(offset);
    return this;
  }

  scanTokenAt(offset) {
    if (this.text.startsWith("--", offset)) return this.scanLineComment(offset);
    if (this.text.startsWith("/*", offset)) return this.scanBlockComment(offset);
    const character = this.text[offset];
    if (character === "'") return this.scanString(offset, "'");
    if (character === '"' || character === "`") return this.scanQuotedName(offset, character);
    DOLLAR_QUOTE_PATTERN.lastIndex = offset;
    const dollarQuote = DOLLAR_QUOTE_PATTERN.exec(this.text);
    if (dollarQuote !== null) return this.scanString(offset, dollarQuote[0]);
    this.code += character;
    this.mask += character;
    return offset + 1;
  }

  scanLineComment(offset) {
    const end = this.findEndAfter("\n", offset) ?? this.text.length;
    const commentEnd = this.text[end - 1] === "\n" ? end - 1 : end;
    this.keepComment(offset, this.text.slice(offset + 2, commentEnd));
    return this.blankTheText(offset, commentEnd);
  }

  scanBlockComment(offset) {
    const end = this.findEndAfter("*/", offset + 2);
    if (end === undefined) {
      this.unclosedCommentOffset = offset;
      return this.blankTheText(offset, this.text.length);
    }
    const commentText = this.text.slice(offset + 2, end - 2);
    if (!commentText.includes("\n")) this.keepComment(offset, commentText);
    return this.blankTheText(offset, end);
  }

  scanString(offset, quote) {
    const end = this.findEndAfter(quote, offset + quote.length) ?? this.text.length;
    const quoted = this.text.slice(offset, end);
    this.code += quoted;
    this.mask += `${quoted[0]}${blank(quoted.slice(1, -1))}${quoted.length > 1 ? quoted.at(-1) : ""}`;
    return end;
  }

  scanQuotedName(offset, quote) {
    const end = this.findEndAfter(quote, offset + 1) ?? this.text.length;
    const quoted = this.text.slice(offset, end);
    this.code += quoted;
    this.mask += quoted;
    return end;
  }

  findEndAfter(mark, from) {
    const at = this.text.indexOf(mark, from);
    return at < 0 ? undefined : at + mark.length;
  }

  keepComment(offset, commentText) {
    const text = commentText.trim();
    if (text !== "") this.commentByLineMap.set(this.findLineIndex(offset), text);
  }

  blankTheText(from, to) {
    const blanked = blank(this.text.slice(from, to));
    this.code += blanked;
    this.mask += blanked;
    return to;
  }

  findLineIndex(offset) {
    return this.text.slice(0, offset).split("\n").length - 1;
  }
}

export class SqlSlice {
  constructor(scan, from, to) {
    const raw = scan.mask.slice(from, to);
    this.scan = scan;
    this.from = from + (raw.length - raw.trimStart().length);
    this.to = Math.max(this.from, from + raw.trimEnd().length);
  }

  get code() {
    return this.scan.code.slice(this.from, this.to);
  }

  get mask() {
    return this.scan.mask.slice(this.from, this.to);
  }

  get isEmpty() {
    return this.from === this.to;
  }

  get fromIndex() {
    return this.scan.findLineIndex(this.from);
  }

  get toIndex() {
    return this.scan.findLineIndex(Math.max(this.from, this.to - 1));
  }

  get isBalanced() {
    let depth = 0;
    for (const character of this.mask) {
      if (character === "(") depth += 1;
      if (character === ")") depth -= 1;
      if (depth < 0) return false;
    }
    const quoteCount = this.mask.split("'").length - 1;
    return depth === 0 && quoteCount % 2 === 0;
  }

  findLineIndexAt(offsetInTheSlice) {
    return this.scan.findLineIndex(this.from + offsetInTheSlice);
  }

  createSlice(fromInTheSlice, toInTheSlice = this.to - this.from) {
    return new SqlSlice(this.scan, this.from + fromInTheSlice, this.from + toInTheSlice);
  }

  splitAtTopLevelCommas() {
    const slices = [];
    let depth = 0;
    let start = 0;
    [...this.mask].forEach((character, offset) => {
      if (character === "(") depth += 1;
      if (character === ")") depth -= 1;
      if (character !== "," || depth !== 0) return;
      slices.push(this.createSlice(start, offset));
      start = offset + 1;
    });
    return [...slices, this.createSlice(start)].filter(slice => !slice.isEmpty);
  }

  findClosingParenthesisOffset(openingOffset) {
    let depth = 0;
    for (let offset = openingOffset; offset < this.mask.length; offset += 1) {
      if (this.mask[offset] === "(") depth += 1;
      if (this.mask[offset] === ")") depth -= 1;
      if (depth === 0) return offset;
    }
    return -1;
  }
}

const startsAStatementOnItsLine = (mask, offset) => mask.slice(mask.lastIndexOf("\n", offset - 1) + 1, offset).trim() === "" && STATEMENT_START_PATTERN.test(mask.slice(offset, offset + 7));

function listStatementSlices(scan) {
  const slices = [];
  let start = 0;
  let depth = 0;
  for (let offset = 0; offset < scan.mask.length; offset += 1) {
    const character = scan.mask[offset];
    if (character === "(") depth += 1;
    if (character === ")") depth -= 1;
    if (depth > 0) continue;
    if (character === ";") {
      slices.push(new SqlSlice(scan, start, offset));
      start = offset + 1;
    } else if (offset > start && startsAStatementOnItsLine(scan.mask, offset)) {
      slices.push(new SqlSlice(scan, start, offset));
      start = offset;
    }
  }
  return [...slices, new SqlSlice(scan, start, scan.mask.length)].filter(slice => !slice.isEmpty);
}

export function splitIntoSqlStatements(lines) {
  const scan = new SqlScan(lines).scanText();
  return {
    statements: listStatementSlices(scan),
    commentByLineMap: scan.commentByLineMap,
    codeLines: scan.code.split("\n"),
    unclosedCommentIndex: scan.unclosedCommentOffset === undefined ? undefined : scan.findLineIndex(scan.unclosedCommentOffset),
  };
}
