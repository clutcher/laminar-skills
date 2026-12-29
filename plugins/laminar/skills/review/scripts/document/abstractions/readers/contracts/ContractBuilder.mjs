import { RelationKind } from "../../../../abstractions/Abstraction.mjs";
import { listPlaceholderNames } from "../../../extract/EndpointName.mjs";
import { addValuesOfAClosedSet } from "../ClosedSetValues.mjs";
import { BlockLines } from "../schemas/BlockLines.mjs";
import { NodeKind } from "./FlowParser.mjs";
import { YamlUnreadReason } from "./YamlUnreadReason.mjs";

export const TYPE_OF_A_FIELD = Object.freeze({ isTheTypeOfAField: true });

const HOLDS_A_LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;

const createPartKey = (ownerKey, name, { isABodyField = false }) => `${ownerKey}${isABodyField ? " body" : ""} > ${name}`;

const isGivenByAnAlias = ({ kind, value }) => (value?.kind ?? kind) === NodeKind.ALIAS;

export class ContractBuilder {
  constructor(block) {
    this.blockLines = new BlockLines(block);
    this.lines = block.lines;
    this.text = block.lines.join("\n");
    this.builder = this.blockLines.createReadingBuilder();
    this.ownerByKeyMap = new Map();
    this.relationKeys = new Set();
    this.unreadKeys = new Set();
  }

  findLineIndex(offset) {
    return this.text.slice(0, offset).split("\n").length - 1;
  }

  createText(text, from, to = from + text.length) {
    return this.blockLines.createStatedText(text, this.findLineIndex(from), this.findLineIndex(to));
  }

  createTextOfTheNode({ text, from, to }) {
    return this.createText(text ?? this.text.slice(from, to), from, to);
  }

  createTextOfTheEntry({ from, to }) {
    return this.createText(this.text.slice(from, to), from, to);
  }

  addOwner({ key, ...fields }) {
    if (!this.ownerByKeyMap.has(key)) this.ownerByKeyMap.set(key, { key, limits: [], furtherStatements: [], values: [], ...fields });
    return this.ownerByKeyMap.get(key);
  }

  addEndpoint({ name, firstOffset, lastOffset }) {
    return this.addOwner({ key: name, relationKey: name, name: this.createText(name, firstOffset, lastOffset), reason: "endpoint of a REST contract" });
  }

  addPart(owner, { name, ...fields }) {
    return this.addOwner({ key: createPartKey(owner.key, name.text, fields), relationKey: owner.relationKey, enclosingKey: owner.key, name, joinsOnlyInItsOwner: true, ...fields });
  }

  addPlaceholders(endpoint, location, offset) {
    for (const name of listPlaceholderNames(location)) {
      this.addPart(endpoint, { name: this.createText(name, offset + location.indexOf(name)), isAPartOfTheForm: true, reason: "path parameter of a REST contract" });
    }
  }

  addStatement(owner, statedText) {
    if (!HOLDS_A_LETTER_OR_DIGIT.test(statedText.text)) return;
    if (owner.visiblePart === undefined) owner.visiblePart = statedText;
    else owner.furtherStatements.push(statedText);
  }

  addLimit(owner, statedText, marks = {}) {
    if (HOLDS_A_LETTER_OR_DIGIT.test(statedText.text)) owner.limits.push({ ...statedText, ...marks });
  }

  addDependency(owner, toKey, text) {
    const relationKey = `${owner.relationKey}|${toKey}`;
    if (owner.relationKey === toKey || this.relationKeys.has(relationKey)) return;
    this.relationKeys.add(relationKey);
    this.builder.addRelation({ relation: RelationKind.DEPENDS, fromKey: owner.relationKey, toKey, text });
  }

  skipLinesOf({ from, to }) {
    for (let index = this.findLineIndex(from); index <= this.findLineIndex(to); index += 1) this.builder.addSkippedLine(this.blockLines.getLineNumber(index));
  }

  listAsUnread(nodeOrEntry, reason) {
    const { from, to } = nodeOrEntry;
    this.listLinesAsUnread(this.findLineIndex(from), this.findLineIndex(to), isGivenByAnAlias(nodeOrEntry) ? YamlUnreadReason.ALIAS : reason);
  }

  listLinesAsUnread(fromIndex, toIndex, reason) {
    const unreadKey = `${fromIndex}-${toIndex} ${reason}`;
    if (this.unreadKeys.has(unreadKey)) return;
    this.unreadKeys.add(unreadKey);
    this.builder.addUnreadLines({ ...this.blockLines.createSpan(fromIndex, toIndex), reason });
  }

  createReading() {
    for (const { values, furtherStatements, relationKey, ...owner } of this.ownerByKeyMap.values()) {
      this.builder.addAbstraction({ ...owner, furtherStatements: furtherStatements.length === 0 ? undefined : furtherStatements });
      addValuesOfAClosedSet(this.builder, owner.key, values);
    }
    this.lines.forEach((line, index) => {
      if (!HOLDS_A_LETTER_OR_DIGIT.test(line)) this.builder.addSkippedLine(this.blockLines.getLineNumber(index));
    });
    return this.builder.createReading();
  }
}
