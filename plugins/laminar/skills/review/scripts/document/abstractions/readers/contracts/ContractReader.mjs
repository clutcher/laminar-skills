import { createEndpointName } from "../../../extract/EndpointName.mjs";
import { ContractBuilder, TYPE_OF_A_FIELD } from "./ContractBuilder.mjs";
import { NodeKind } from "./FlowParser.mjs";
import { REFERENCE_KEY, SchemaReader, createReasonOfAnUnreadPart, findEntry, findValue, isAMapping, isAScalar, isASequence } from "./SchemaReader.mjs";

const METHOD_KEYS = Object.freeze(["get", "post", "put", "patch", "delete", "head", "options", "trace"]);

const VERSION_KEYS = Object.freeze(["openapi", "swagger"]);

const STATEMENT_KEYS_OF_AN_OPERATION = Object.freeze(["summary", "description"]);

const LIMIT_KEYS_OF_AN_OPERATION = Object.freeze(["deprecated", "consumes", "produces"]);

const LIMIT_KEYS_OF_A_PARAMETER = Object.freeze(["in", "required", "style", "explode", "allowEmptyValue", "allowReserved", "deprecated"]);

const KEYS_OF_A_PARAMETER = Object.freeze(["name", "description", "schema", ...LIMIT_KEYS_OF_A_PARAMETER]);

const HEADERS_OF_THE_PROTOCOL = Object.freeze(["accept", "content-type", "authorization", "host", "user-agent", "content-length"]);

const PLACES_OF_SHARED_SCHEMAS = Object.freeze([["components", "schemas"], ["definitions"], ["schemas"]]);

const REFERENCE_TO_A_SHARED_PART_PATTERN = /^#\/(?:components\/)?(parameters|responses|requestBodies)\/([^/]+)$/;

const SHARED_PART_KEYS = Object.freeze(["parameters", "responses", "requestBodies"]);

export const isAHeaderOfTheProtocol = name => HEADERS_OF_THE_PROTOCOL.includes(name.toLowerCase());

const isAPathEntry = ({ key, value }) => key.text.startsWith("/") && isAMapping(value);

const holdsAnOperation = ({ value }) => value.entries.some(({ key, value: operation }) => METHOD_KEYS.includes(key.text.toLowerCase()) && isAMapping(operation));

const isAMappingOrAnAlias = node => isAMapping(node) || node?.kind === NodeKind.ALIAS;

const isASchema = node =>
  isAMapping(node)
  && ((isAMapping(findValue(node, "properties")) && findValue(node, "properties").entries.every(({ value }) => isAMappingOrAnAlias(value)))
    || (isASequence(findValue(node, "enum")) && isAScalar(findValue(node, "type")))
    || (isASequence(findValue(node, "allOf")) && findValue(node, "allOf").items.every(isAMappingOrAnAlias)));

const isASetOfSchemas = node => isAMapping(node) && node.entries.length > 0 && node.entries.some(({ value }) => isASchema(value)) && node.entries.every(({ value }) => isAMappingOrAnAlias(value));

const readInOrder = (node, path) => path.reduce(findValue, node);

function findPaths(root) {
  if (isAMapping(findValue(root, "paths"))) return findValue(root, "paths");
  return isAMapping(root) && root.entries.some(entry => isAPathEntry(entry) && holdsAnOperation(entry)) ? root : undefined;
}

function findSchemas(root) {
  const sharedSchemas = PLACES_OF_SHARED_SCHEMAS.map(path => readInOrder(root, path)).find(isASetOfSchemas);
  return sharedSchemas ?? (isASetOfSchemas(root) ? root : undefined);
}

const declaresItsForm = root => VERSION_KEYS.some(key => findEntry(root, key) !== undefined);

export const isAContract = root => declaresItsForm(root) || findPaths(root) !== undefined || findSchemas(root) !== undefined;

class ContractReader {
  constructor(contract, root) {
    this.contract = contract;
    this.root = root;
    this.paths = findPaths(root);
    this.schemas = findSchemas(root);
    this.schemaReader = new SchemaReader(contract);
    this.usedSharedParts = new Set();
  }

  readContract() {
    if (this.schemas !== undefined) this.schemaReader.readTypes(this.schemas);
    if (this.paths !== undefined) for (const entry of this.paths.entries) this.readPath(entry);
    this.listTheRestAsUnread(this.root);
    return this.contract;
  }

  readPath(entry) {
    if (!isAPathEntry(entry)) {
      if (this.paths !== this.root) this.contract.listAsUnread(entry, createReasonOfAnUnreadPart(entry.key.text));
      return;
    }
    this.contract.skipLinesOf(entry.key);
    const sharedParameters = findValue(entry.value, "parameters");
    for (const part of entry.value.entries) {
      if (METHOD_KEYS.includes(part.key.text.toLowerCase()) && isAMapping(part.value)) this.readOperation(entry.key, part, sharedParameters);
      else if (part.key.text !== "parameters" || !isASequence(part.value)) this.contract.listAsUnread(part, createReasonOfAnUnreadPart(part.key.text));
    }
  }

  readOperation(path, { key: method, value: operation }, sharedParameters) {
    const name = createEndpointName(method.text.toUpperCase(), path.text);
    const endpoint = this.contract.addEndpoint({ name, firstOffset: path.from, lastOffset: method.to });
    this.contract.skipLinesOf(method);
    if (sharedParameters !== undefined) this.readParameters(sharedParameters, endpoint);
    for (const entry of operation.entries) this.readEntryOfTheOperation(entry, endpoint);
    this.contract.addPlaceholders(endpoint, path.text, path.from + this.contract.text.slice(path.from).indexOf(path.text));
  }

  readEntryOfTheOperation(entry, endpoint) {
    const { key: { text: key }, value } = entry;
    this.contract.skipLinesOf(entry.key);
    if (STATEMENT_KEYS_OF_AN_OPERATION.includes(key) && isAScalar(value)) return this.contract.addStatement(endpoint, this.contract.createTextOfTheNode(value));
    if (LIMIT_KEYS_OF_AN_OPERATION.includes(key) && value !== undefined) return this.contract.addLimit(endpoint, this.contract.createTextOfTheEntry(entry));
    if (key === "parameters" && isASequence(value)) return this.readParameters(value, endpoint);
    if (key === "requestBody" && isAMapping(value)) return this.readMessage(entry, endpoint, "request of a REST contract");
    if (key === "responses" && isAMapping(value)) return value.entries.forEach(response => this.readMessage(response, endpoint, "response of a REST contract"));
    return this.contract.listAsUnread(entry, createReasonOfAnUnreadPart(key));
  }

  readParameters({ items }, endpoint) {
    for (const item of items) {
      const parameter = this.followReference(item);
      const name = findValue(parameter, "name");
      if (isAScalar(name)) this.readParameter(parameter, name, endpoint);
      else this.contract.listAsUnread(item, "a parameter with no name is not read");
    }
  }

  readParameter(parameter, name, endpoint) {
    if (isAHeaderOfTheProtocol(name.text)) {
      this.contract.skipLinesOf(parameter);
      this.contract.addLimit(endpoint, this.contract.createTextOfTheEntry(parameter));
      return;
    }
    const part = this.contract.addPart(endpoint, { name: this.contract.createTextOfTheNode(name), isAPartOfTheForm: true, reason: "parameter of a REST contract" });
    for (const entry of parameter.entries) this.readEntryOfTheParameter(entry, part);
  }

  readEntryOfTheParameter(entry, part) {
    const { key: { text: key }, value } = entry;
    this.contract.skipLinesOf(entry.key);
    if (key === "description" && isAScalar(value)) this.contract.addStatement(part, this.contract.createTextOfTheNode(value));
    else if (LIMIT_KEYS_OF_A_PARAMETER.includes(key) && value !== undefined) this.contract.addLimit(part, this.contract.createTextOfTheEntry(entry), TYPE_OF_A_FIELD);
    else if (key === "schema") this.schemaReader.readSchema(value, part);
    else if (!KEYS_OF_A_PARAMETER.includes(key)) this.schemaReader.readEntryOfTheSchema(entry, part);
  }

  readMessage({ key, value }, endpoint, reason) {
    this.contract.skipLinesOf(key);
    const part = this.contract.addPart(endpoint, { name: this.contract.createTextOfTheNode(key), isAPartOfTheForm: true, isNamedByAStandard: true, reason });
    const message = this.followReference(value);
    if (!isAMapping(message)) return;
    for (const entry of message.entries) this.readEntryOfTheMessage(entry, part);
  }

  readEntryOfTheMessage(entry, part) {
    const { key: { text: key }, value } = entry;
    this.contract.skipLinesOf(entry.key);
    if (key === "description" && isAScalar(value)) this.contract.addStatement(part, this.contract.createTextOfTheNode(value));
    else if (key === "required" && isAScalar(value)) this.contract.addLimit(part, this.contract.createTextOfTheEntry(entry), TYPE_OF_A_FIELD);
    else if (key === "schema") this.schemaReader.readSchema(value, part);
    else if (key === "content" && isAMapping(value)) value.entries.forEach(mediaType => this.readMediaType(mediaType, part));
    else this.contract.listAsUnread(entry, createReasonOfAnUnreadPart(key));
  }

  readMediaType({ key, value }, part) {
    this.contract.addLimit(part, this.contract.createTextOfTheNode(key), TYPE_OF_A_FIELD);
    if (!isAMapping(value)) return;
    for (const entry of value.entries) {
      this.contract.skipLinesOf(entry.key);
      if (entry.key.text === "schema") this.schemaReader.readSchema(entry.value, part);
      else this.contract.listAsUnread(entry, createReasonOfAnUnreadPart(entry.key.text));
    }
  }

  followReference(node) {
    const reference = findEntry(node, REFERENCE_KEY);
    if (reference === undefined) return node;

    const [, section, name] = REFERENCE_TO_A_SHARED_PART_PATTERN.exec(reference.value?.text ?? "") ?? [];
    const sharedPart = section === undefined ? undefined : (findEntry(readInOrder(this.root, ["components", section]), name) ?? findEntry(findValue(this.root, section), name));
    if (sharedPart === undefined) {
      this.contract.listAsUnread(reference, "a reference to a part that the block does not hold is not followed");
      return undefined;
    }
    this.contract.skipLinesOf(reference);
    this.contract.skipLinesOf(sharedPart.key);
    this.usedSharedParts.add(sharedPart);
    return sharedPart.value;
  }

  listTheRestAsUnread(node) {
    for (const entry of node.entries) {
      const { key: { text: key }, value } = entry;
      if (value === this.schemas || value === this.paths) this.contract.skipLinesOf(entry.key);
      else if (VERSION_KEYS.includes(key)) this.contract.skipLinesOf(entry);
      else if (key === "components" && isAMapping(value)) this.listTheRestOfTheSharedPartsAsUnread(entry);
      else if (node === this.root && SHARED_PART_KEYS.includes(key) && isAMapping(value)) this.listUnusedPartsAsUnread(entry);
      else if (!this.isReadAtTheRoot(node, entry)) this.contract.listAsUnread(entry, createReasonOfAnUnreadPart(key));
    }
  }

  isReadAtTheRoot(node, entry) {
    return this.schemas === node || (this.paths === node && isAPathEntry(entry));
  }

  listTheRestOfTheSharedPartsAsUnread({ key, value }) {
    this.contract.skipLinesOf(key);
    for (const entry of value.entries) {
      if (entry.value === this.schemas) this.contract.skipLinesOf(entry.key);
      else if (SHARED_PART_KEYS.includes(entry.key.text) && isAMapping(entry.value)) this.listUnusedPartsAsUnread(entry);
      else this.contract.listAsUnread(entry, createReasonOfAnUnreadPart(entry.key.text));
    }
  }

  listUnusedPartsAsUnread({ key, value }) {
    this.contract.skipLinesOf(key);
    for (const entry of value.entries) {
      if (!this.usedSharedParts.has(entry)) this.contract.listAsUnread(entry, "a shared part that no endpoint of the block uses is not read");
    }
  }
}

export function readContract(block, root) {
  return new ContractReader(new ContractBuilder(block), root).readContract();
}
