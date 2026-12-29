import { FlowParser, NodeKind } from "./FlowParser.mjs";
import { findReasonOfAProperty, YamlUnreadReason } from "./YamlUnreadReason.mjs";

const PROPERTY_PATTERN = /[&!][^\s,[\]{}]*\s*/y;

const ALIAS_PATTERN = /\*[^\s,[\]{}]+/y;

export class YamlFlowParser extends FlowParser {
  constructor(text, offset) {
    super(text, offset);
    this.unreadMarks = [];
  }

  parseValue() {
    this.skipSpaceAndComments();
    const from = this.offset;
    const property = this.take(PROPERTY_PATTERN);
    if (property !== null) {
      this.unreadMarks.push({ offset: from, reason: findReasonOfAProperty(property[0]) });
      return this.parseValue();
    }
    if (this.take(ALIAS_PATTERN) === null) return super.parseValue();

    this.unreadMarks.push({ offset: from, reason: YamlUnreadReason.ALIAS });
    return { kind: NodeKind.ALIAS, from, to: this.offset };
  }
}
