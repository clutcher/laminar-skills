export const NodeKind = Object.freeze({
  MAPPING: "mapping",
  SEQUENCE: "sequence",
  SCALAR: "scalar",
  ALIAS: "alias",
});

const SPACE_OR_COMMENT_PATTERN = /(?:\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*)+/y;

const ELLIPSIS_PATTERN = /(?:\.{3}|…)[ \t]*/y;

const PLAIN_SCALAR_PATTERN = /(?:(?!\s+(?:\/\/|#)|:\s)[^,\]}\n])+/y;

const PLAIN_KEY_PATTERN = /[^\s"',:{}[\]]+/y;

const DOUBLE_QUOTED_PATTERN = /"((?:[^"\\]|\\[\s\S])*)"/y;

const SINGLE_QUOTED_PATTERN = /'((?:[^']|'')*)'/y;

export class FlowParser {
  constructor(text, offset = 0) {
    this.text = text;
    this.offset = offset;
  }

  parseWholeText() {
    const node = this.parseValue();
    this.skipSpaceAndComments();
    if (this.offset < this.text.length) throw new Error("text after the end of the value is not read");
    return node;
  }

  parseValue() {
    this.skipSpaceAndComments();
    const character = this.text[this.offset];
    if (character === "{") return this.parseMapping();
    if (character === "[") return this.parseSequence();
    return this.takeQuotedScalar() ?? this.takePlainScalar();
  }

  parseMapping() {
    return this.parseMembers(NodeKind.MAPPING, "}", "entries", () => this.parseEntry());
  }

  parseSequence() {
    return this.parseMembers(NodeKind.SEQUENCE, "]", "items", () => this.parseValue());
  }

  parseMembers(kind, closer, listName, parseMember) {
    const from = this.offset;
    const members = [];
    this.offset += 1;
    for (;;) {
      this.skipSpaceAndComments();
      if (this.text[this.offset] === closer) break;
      if (this.take(ELLIPSIS_PATTERN) === null) members.push(parseMember());
      this.skipSpaceAndComments();
      if (this.text[this.offset] === ",") this.offset += 1;
      else if (this.text[this.offset] !== closer && this.take(ELLIPSIS_PATTERN) === null) throw new Error("a bracket or a comma of the block is missing");
    }
    this.offset += 1;
    return { kind, [listName]: members, from, to: this.offset };
  }

  parseEntry() {
    const key = this.takeQuotedScalar() ?? this.takeScalar(PLAIN_KEY_PATTERN);
    this.skipSpaceAndComments();
    if (this.text[this.offset] !== ":") throw new Error("a key of the block has no value");
    this.offset += 1;
    const value = this.parseValue();
    return { key, value, from: key.from, to: value.to };
  }

  takeQuotedScalar() {
    const from = this.offset;
    const match = this.take(DOUBLE_QUOTED_PATTERN) ?? this.take(SINGLE_QUOTED_PATTERN);
    return match === null ? undefined : { kind: NodeKind.SCALAR, text: match[1], isQuoted: true, from, to: this.offset };
  }

  takePlainScalar() {
    return this.takeScalar(PLAIN_SCALAR_PATTERN);
  }

  takeScalar(pattern) {
    const from = this.offset;
    const text = this.take(pattern)?.[0].trimEnd() ?? "";
    if (text === "") throw new Error("a value of the block is missing");
    return { kind: NodeKind.SCALAR, text, isQuoted: false, from, to: from + text.length };
  }

  skipSpaceAndComments() {
    this.take(SPACE_OR_COMMENT_PATTERN);
  }

  take(pattern) {
    pattern.lastIndex = this.offset;
    const match = pattern.exec(this.text);
    if (match !== null) this.offset = pattern.lastIndex;
    return match;
  }
}
