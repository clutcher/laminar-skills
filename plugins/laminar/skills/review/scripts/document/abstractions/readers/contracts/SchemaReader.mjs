import { DeclaredForm } from "../../reading/Reading.mjs";
import { TYPE_OF_A_FIELD } from "./ContractBuilder.mjs";
import { NodeKind } from "./FlowParser.mjs";

const TYPE_KEYS = Object.freeze(["type", "format", "nullable", "readOnly", "writeOnly", "required"]);

const LIMIT_KEYS = Object.freeze([
  "minimum", "maximum", "exclusiveMinimum", "exclusiveMaximum", "multipleOf", "minLength", "maxLength", "pattern", "minItems", "maxItems", "uniqueItems", "minProperties", "maxProperties", "default", "const", "deprecated",
]);

const STATEMENT_KEYS = Object.freeze(["description", "title"]);

const CHOICE_KEYS = Object.freeze(["oneOf", "anyOf"]);

const NAME_OF_A_LOCAL_SCHEMA_PATTERN = /^#\/(?:components\/schemas|definitions)\/([^/]+)$/;

export const REFERENCE_KEY = "$ref";

export const isAMapping = node => node?.kind === NodeKind.MAPPING;

export const isASequence = node => node?.kind === NodeKind.SEQUENCE;

export const isAScalar = node => node?.kind === NodeKind.SCALAR;

export const findEntry = (node, key) => (isAMapping(node) ? node.entries.find(entry => entry.key.text === key) : undefined);

export const findValue = (node, key) => findEntry(node, key)?.value;

export const createReasonOfAnUnreadPart = key => `"${key}" of a contract is not read`;

const createKeyOfTheType = name => `type ${name}`;

export class SchemaReader {
  constructor(contract) {
    this.contract = contract;
  }

  readTypes({ entries }) {
    const types = entries.map(({ key }) => this.addType(key.text, this.contract.createTextOfTheNode(key), "schema of a REST contract"));
    entries.forEach(({ value }, index) => this.readSchema(value, types[index]));
  }

  addType(typeName, name, reason) {
    const key = createKeyOfTheType(typeName);
    return this.contract.addOwner({ key, relationKey: key, name, declaredForm: DeclaredForm.TYPE_OF_A_CONTRACT, reason });
  }

  readSchema(schema, owner) {
    if (schema === undefined) return;
    if (!isAMapping(schema)) {
      this.contract.listAsUnread(schema, "a schema in this form is not read");
      return;
    }
    this.contract.skipLinesOf({ from: schema.from, to: schema.from });
    for (const entry of schema.entries) this.readEntryOfTheSchema(entry, owner);
  }

  readEntryOfTheSchema(entry, owner) {
    const { key: { text: key }, value } = entry;
    this.contract.skipLinesOf(entry.key);
    if (value === undefined) return this.contract.listAsUnread(entry, createReasonOfAnUnreadPart(key));
    if (key === REFERENCE_KEY && isAScalar(value)) return this.readReference(entry, owner);
    if (key === "properties" && isAMapping(value)) return this.readFields(value, owner);
    if (key === "items") return this.readSchema(value, owner);
    if (key === "enum" && isASequence(value)) return this.readValues(value, owner);
    if (key === "allOf" && isASequence(value)) return value.items.forEach(item => this.readSchema(item, owner));
    if (CHOICE_KEYS.includes(key) && isASequence(value)) return value.items.forEach(item => this.readReferenceOnly(item, owner));
    if (key === "additionalProperties" && isAMapping(value)) return this.readReferenceOnly(value, owner);
    if (STATEMENT_KEYS.includes(key) && isAScalar(value)) return this.contract.addStatement(owner, this.contract.createTextOfTheNode(value));
    if (TYPE_KEYS.includes(key)) return this.contract.addLimit(owner, this.contract.createTextOfTheEntry(entry), TYPE_OF_A_FIELD);
    if (LIMIT_KEYS.includes(key) || key === "additionalProperties") return this.contract.addLimit(owner, this.contract.createTextOfTheEntry(entry));
    return this.contract.listAsUnread(entry, createReasonOfAnUnreadPart(key));
  }

  readReferenceOnly(schema, owner) {
    const reference = findEntry(schema, REFERENCE_KEY);
    if (reference === undefined) this.contract.listAsUnread(schema, "a schema with no name inside a choice or a map is not read");
    else this.readReference(reference, owner);
  }

  readReference(entry, owner) {
    const typeName = NAME_OF_A_LOCAL_SCHEMA_PATTERN.exec(entry.value.text)?.[1];
    if (typeName === undefined) {
      this.contract.listAsUnread(entry, "a reference to another file or place is not followed");
      return;
    }
    const text = this.contract.createTextOfTheEntry(entry);
    const type = this.addType(typeName, this.contract.createText(typeName, entry.value.from, entry.value.to), "schema that a reference names");
    this.contract.addLimit(owner, text, TYPE_OF_A_FIELD);
    this.contract.addDependency(owner, type.key, text);
  }

  readFields(properties, owner) {
    for (const { key, value } of properties.entries) {
      const field = this.contract.addPart(owner, { name: this.contract.createTextOfTheNode(key), reason: "field of a REST contract" });
      this.readSchema(value, field);
    }
  }

  readValues(values, owner) {
    for (const value of values.items.filter(isAScalar)) {
      const name = this.contract.createTextOfTheNode(value);
      this.contract.addLimit(owner, name);
      if (name.text !== "null") owner.values.push({ name });
    }
  }
}
