const DEFINITION_WORDS = new Set(["schema", "scalar", "type", "interface", "union", "enum", "input", "directive", "extend"]);

const WORDS_THAT_GO_ON_A_HEAD = new Set(["implements", "on"]);

const MARKS_THAT_CONTINUE = new Set(["@", "=", "|", "&", "(", ")", ":", "!", "]", "{", "}"]);

const MARKS_THAT_AWAIT_MORE = new Set([":", "=", "|", "&", "@"]);

const MARKS_BEFORE_A_VALUE = new Set([":", "="]);

const OPENERS = new Set(["{", "(", "["]);

const CLOSERS = new Set(["}", ")", "]"]);

const ELLIPSIS = "...";

const NAME_PATTERN = /^[_\p{L}]/u;

const ENUM_HEAD_PATTERN = /^(?:extend )?enum /;

class LogicalLine {
  constructor(openedBodyHead) {
    this.tokens = [];
    this.bodyHead = openedBodyHead;
  }

  get fromIndex() {
    return this.tokens[0].line;
  }

  get toIndex() {
    return this.tokens.at(-1).endLine;
  }

  get isADescription() {
    return this.tokens.every(token => token.isAString);
  }

  get isAClosingBrace() {
    return this.tokens[0].text === "}";
  }

  isOfAnEnum() {
    return ENUM_HEAD_PATTERN.test(this.tokens.map(token => token.text).join(" "));
  }
}

class LogicalLineSplit {
  constructor(tokens) {
    this.tokens = tokens;
    this.logicalLines = [];
    this.bodyHead = undefined;
    this.depth = 0;
    this.isAfterABodyBrace = false;
  }

  splitTokens() {
    this.tokens.forEach((token, position) => this.placeTheToken(token, this.tokens[position - 1], this.tokens[position + 1]));
    return this.logicalLines;
  }

  placeTheToken(token, previous, next) {
    if (this.startsALogicalLine(token, previous, next)) this.logicalLines.push(new LogicalLine(this.bodyHead));
    this.logicalLines.at(-1).tokens.push(token);
    this.readTheBracket(token, previous);
  }

  startsALogicalLine(token, previous, next) {
    if (previous === undefined) return true;
    if (this.depth > 0) return false;
    if (this.isAfterABodyBrace || (token.text === "}" && this.bodyHead !== undefined)) return true;
    if (token.text === ELLIPSIS || previous.text === ELLIPSIS) return true;
    if (MARKS_THAT_CONTINUE.has(token.text) || MARKS_THAT_AWAIT_MORE.has(previous.text)) return false;
    if (token.isAString || this.logicalLines.at(-1).isADescription) return true;
    if (this.bodyHead === undefined) return this.startsADefinition(token, previous, next);
    return token.line > previous.endLine || this.startsAMemberOnTheSameLine(token, next);
  }

  startsADefinition(token, previous, next) {
    if (WORDS_THAT_GO_ON_A_HEAD.has(token.text) || WORDS_THAT_GO_ON_A_HEAD.has(previous.text)) return false;
    if (token.line > previous.endLine) return true;
    return DEFINITION_WORDS.has(token.text) && previous.text !== "extend" && next !== undefined && (NAME_PATTERN.test(next.text) || next.text === "{");
  }

  startsAMemberOnTheSameLine(token, next) {
    if (!NAME_PATTERN.test(token.text)) return false;
    return this.bodyHead.isOfAnEnum() || next?.text === ":" || next?.text === "(";
  }

  readTheBracket({ text }, previous) {
    this.isAfterABodyBrace = false;
    if (this.depth === 0 && text === "{" && this.bodyHead === undefined && !MARKS_BEFORE_A_VALUE.has(previous?.text)) {
      this.bodyHead = this.logicalLines.at(-1);
      this.isAfterABodyBrace = true;
    } else if (this.depth === 0 && text === "}" && this.bodyHead !== undefined) {
      this.bodyHead = undefined;
      this.isAfterABodyBrace = true;
    } else if (OPENERS.has(text)) {
      this.depth += 1;
    } else if (CLOSERS.has(text)) {
      this.depth = Math.max(0, this.depth - 1);
    }
  }
}

export const splitIntoLogicalLines = tokens => new LogicalLineSplit(tokens).splitTokens();
