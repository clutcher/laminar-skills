import { NodeKind } from "./FlowParser.mjs";
import { YamlFlowParser } from "./YamlFlowParser.mjs";
import { findReasonOfAProperty, YamlUnreadReason } from "./YamlUnreadReason.mjs";

const KEY_PATTERN = /^("(?:[^"\\]|\\.)*"|'(?:[^']|'')*'|(?![-?](?:\s|$))[^\s"'#&*!|>@`{}[\],%](?:(?!\s#).)*?)\s*:(?=\s|$)/;

const SEQUENCE_ITEM_PATTERN = /^-(?=\s|$)/;

const PROPERTY_PATTERN = /^[&!]\S*\s*/;

const BLOCK_SCALAR_PATTERN = /^[|>][-+\d]*$/;

const FLOW_START_PATTERN = /^[{["']/;

const DOCUMENT_START_PATTERN = /^---(?=\s|$)/;

const ELLIPSIS_PATTERN = /^(?:\.{3}|…)$/;

const TAB_IN_THE_INDENT_PATTERN = /^ *\t/;

const QUOTE_START_PATTERN = /(?:^|[\s:,[{-])$/;

const countIndent = text => text.length - text.trimStart().length;

function findCommentColumn(text) {
  let quote;
  for (let column = 0; column < text.length; column += 1) {
    const character = text[column];
    if (quote !== undefined) {
      if (character === "\\" && quote === "\"") column += 1;
      else if (character === quote) quote = undefined;
    } else if ((character === "\"" || character === "'") && QUOTE_START_PATTERN.test(text.slice(0, column))) {
      quote = character;
    } else if (character === "#" && (column === 0 || /\s/.test(text[column - 1]))) {
      return column;
    }
  }
  return undefined;
}

export class YamlParser {
  constructor(lines) {
    this.text = lines.join("\n");
    this.lines = [...lines];
    this.offsets = [];
    let offset = 0;
    for (const line of lines) {
      this.offsets.push(offset);
      offset += line.length + 1;
    }
    this.index = 0;
    this.reasonByLineIndexMap = new Map();
  }

  parseDocument() {
    this.skipLinesBeforeTheDocument();
    const root = this.parseNode(-1);
    const next = this.peekContent();
    if (next !== undefined && !DOCUMENT_START_PATTERN.test(next.text)) throw new Error(`the indentation of the block is not clear at "${next.text}"`);
    while (this.index < this.lines.length) this.listAsUnread(YamlUnreadReason.SECOND_DOCUMENT);
    return { root, reasonByLineIndexMap: this.reasonByLineIndexMap };
  }

  skipLinesBeforeTheDocument() {
    while (this.peekContent()?.text.startsWith("%")) this.listAsUnread(YamlUnreadReason.DIRECTIVE);
    const first = this.peekContent();
    if (first !== undefined && /^---\s*$/.test(first.text)) this.index += 1;
  }

  listAsUnread(reason) {
    if (this.lines[this.index].trim() !== "") this.reasonByLineIndexMap.set(this.index, reason);
    this.index += 1;
  }

  peekContent() {
    while (this.index < this.lines.length) {
      const text = this.readContent(this.index);
      if (text.trim() !== "" && !ELLIPSIS_PATTERN.test(text.trim())) {
        if (TAB_IN_THE_INDENT_PATTERN.test(text)) throw new Error("tabs as indentation are not read");
        return { indent: countIndent(text), text: text.trim() };
      }
      this.index += 1;
    }
    return undefined;
  }

  readContent(index) {
    const text = this.lines[index];
    const commentColumn = findCommentColumn(text);
    if (commentColumn === undefined) return text;
    if (!this.reasonByLineIndexMap.has(index)) this.reasonByLineIndexMap.set(index, YamlUnreadReason.COMMENT);
    return text.slice(0, commentColumn);
  }

  parseNode(enclosingIndent) {
    const content = this.peekContent();
    if (content === undefined || content.indent <= enclosingIndent || DOCUMENT_START_PATTERN.test(content.text)) return undefined;
    if (SEQUENCE_ITEM_PATTERN.test(content.text)) return this.parseSequence(content.indent);
    if (KEY_PATTERN.test(content.text)) return this.parseMapping(content.indent);
    return this.parseInlineValue(content.indent, enclosingIndent);
  }

  parseSequence(indent) {
    const from = this.offsets[this.index] + indent;
    const items = [];
    for (let content = this.peekContent(); content?.indent === indent && SEQUENCE_ITEM_PATTERN.test(content.text); content = this.peekContent()) {
      const line = this.lines[this.index];
      this.lines[this.index] = `${line.slice(0, indent)} ${line.slice(indent + 1)}`;
      const item = this.parseNode(indent);
      if (item !== undefined) items.push(item);
    }
    return { kind: NodeKind.SEQUENCE, items, from, to: items.at(-1)?.to ?? from + 1 };
  }

  parseMapping(indent) {
    const from = this.offsets[this.index] + indent;
    const entries = [];
    for (let content = this.peekContent(); content?.indent === indent; content = this.peekContent()) {
      const match = KEY_PATTERN.exec(content.text);
      if (match === null) break;
      entries.push(this.parseEntry(match, indent));
    }
    return { kind: NodeKind.MAPPING, entries, from, to: entries.at(-1).to };
  }

  parseEntry([keyWithTheColon, keyText], indent) {
    const from = this.offsets[this.index] + indent;
    const isQuoted = /^["']/.test(keyText);
    const key = { kind: NodeKind.SCALAR, text: isQuoted ? keyText.slice(1, -1) : keyText, isQuoted, from, to: from + keyText.length };
    const value = this.parseValueAfter(indent + keyWithTheColon.length, indent);
    return { key, value, from, to: value?.to ?? from + keyWithTheColon.length };
  }

  parseValueAfter(column, enclosingIndent) {
    const text = this.readContent(this.index);
    const isOnTheNextLines = text.slice(column).trim() === "";
    if (!isOnTheNextLines) return this.parseInlineValue(column + countIndent(text.slice(column)), enclosingIndent);

    this.index += 1;
    const next = this.peekContent();
    const isASequenceAtTheSameIndent = next?.indent === enclosingIndent && SEQUENCE_ITEM_PATTERN.test(next.text);
    return this.parseNode(isASequenceAtTheSameIndent ? enclosingIndent - 1 : enclosingIndent);
  }

  parseInlineValue(column, enclosingIndent) {
    const text = this.readContent(this.index).slice(column).trimEnd();
    const property = PROPERTY_PATTERN.exec(text);
    if (property !== null) {
      this.reasonByLineIndexMap.set(this.index, findReasonOfAProperty(property[0]));
      return this.parseValueAfter(column + property[0].length, enclosingIndent);
    }
    if (text.startsWith("*")) return this.takeAlias(column, text);
    if (BLOCK_SCALAR_PATTERN.test(text)) return this.takeBlockScalar(enclosingIndent);
    if (FLOW_START_PATTERN.test(text)) return this.takeFlowValue(column);
    return this.takePlainScalar(column, text, enclosingIndent);
  }

  takeAlias(column, text) {
    const from = this.offsets[this.index] + column;
    this.reasonByLineIndexMap.set(this.index, YamlUnreadReason.ALIAS);
    this.index += 1;
    return { kind: NodeKind.ALIAS, from, to: from + text.length };
  }

  takeBlockScalar(enclosingIndent) {
    const firstIndex = this.index + 1;
    let endIndex = firstIndex;
    while (endIndex < this.lines.length && (this.lines[endIndex].trim() === "" || countIndent(this.lines[endIndex]) > enclosingIndent)) endIndex += 1;
    this.index = endIndex;
    while (endIndex > firstIndex && this.lines[endIndex - 1].trim() === "") endIndex -= 1;
    if (endIndex === firstIndex) return undefined;

    const from = this.offsets[firstIndex] + countIndent(this.lines[firstIndex]);
    const to = this.offsets[endIndex - 1] + this.lines[endIndex - 1].length;
    return { kind: NodeKind.SCALAR, text: this.text.slice(from, to), isQuoted: true, from, to };
  }

  takeFlowValue(column) {
    const parser = new YamlFlowParser(this.text, this.offsets[this.index] + column);
    const node = parser.parseValue();
    for (const { offset, reason } of parser.unreadMarks) this.reasonByLineIndexMap.set(this.findLineIndex(offset), reason);
    this.index = this.findLineIndex(node.to - 1);
    const rest = this.readContent(this.index).slice(node.to - this.offsets[this.index]);
    if (rest.trim() !== "") throw new Error("text after the end of a value is not read");
    this.index += 1;
    return node;
  }

  findLineIndex(offset) {
    return this.offsets.findLastIndex(offsetOfTheLine => offsetOfTheLine <= offset);
  }

  takePlainScalar(column, text, enclosingIndent) {
    const from = this.offsets[this.index] + column;
    let to = from + text.length;
    this.index += 1;
    for (let content = this.peekContent(); content !== undefined && content.indent > enclosingIndent; content = this.peekContent()) {
      if (KEY_PATTERN.test(content.text)) throw new Error(`the indentation of the block is not clear at "${content.text}"`);
      to = this.offsets[this.index] + content.indent + content.text.length;
      this.index += 1;
    }
    return { kind: NodeKind.SCALAR, text: this.text.slice(from, to), isQuoted: false, from, to };
  }
}
