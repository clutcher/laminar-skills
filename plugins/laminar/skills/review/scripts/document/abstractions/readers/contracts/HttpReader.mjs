import { createEndpointName, isALocation, isAMethod } from "../../../extract/EndpointName.mjs";
import { addBodyFields } from "./BodyFields.mjs";
import { ContractBuilder, TYPE_OF_A_FIELD } from "./ContractBuilder.mjs";
import { isAHeaderOfTheProtocol } from "./ContractReader.mjs";
import { FlowParser, NodeKind } from "./FlowParser.mjs";

const REQUEST_PATTERN = /^\s*([A-Z]+)\s+(\S+)(?:\s+HTTP\/[\d.]+)?\s*$/;

const RESPONSE_PATTERN = /^\s*HTTP\/[\d.]+\s+(\d{3})\b.*$/;

const SEPARATOR_PATTERN = /^\s*###+\s*(.*?)\s*$/;

const COMMENT_PATTERN = /^\s*(?:#|\/\/)\s*(.*?)\s*$/;

const HEADER_PATTERN = /^\s*([A-Za-z][\w-]*)\s*:\s*\S.*$/;

const QUERY_LINE_PATTERN = /^\s*[?&][^\s=&]+=?/;

const QUERY_PARAMETER_PATTERN = /[?&]([^=&\s]+)(=[^&\s]*)?/g;

const NO_REQUEST_ABOVE = "the block names no request above this line";

const isBlank = line => line.trim() === "";

function readRequestLine(line) {
  const match = REQUEST_PATTERN.exec(line);
  return match !== null && isAMethod(match[1]) && isALocation(match[2]) ? { method: match[1], location: match[2] } : undefined;
}

class HttpBlock {
  constructor(block) {
    this.lines = block.lines;
    this.contract = new ContractBuilder(block);
    this.index = 0;
    this.offsets = [];
    let offset = 0;
    for (const line of block.lines) {
      this.offsets.push(offset);
      offset += line.length + 1;
    }
    this.endpoint = undefined;
    this.statementsOfTheNextRequest = [];
  }

  readMessages() {
    while (this.index < this.lines.length) this.readMessageOrLine(this.lines[this.index]);
    this.listStatementsOfNoRequestAsUnread();
    return this.contract.createReading();
  }

  readMessageOrLine(line) {
    const request = readRequestLine(line);
    const response = RESPONSE_PATTERN.exec(line);
    if (request !== undefined) this.readRequest(request);
    else if (response !== null && this.endpoint !== undefined) this.readResponse(response[1]);
    else this.readLineOutsideTheMessages(line);
  }

  readLineOutsideTheMessages(line) {
    const separator = SEPARATOR_PATTERN.exec(line);
    if (separator !== null) this.endpoint = undefined;
    const statement = (separator ?? COMMENT_PATTERN.exec(line))?.[1] ?? "";
    if (statement !== "") this.statementsOfTheNextRequest.push(this.contract.createText(statement, this.offsets[this.index]));
    else if (!isBlank(line) && separator === null) this.contract.listLinesAsUnread(this.index, this.index, this.endpoint === undefined ? NO_REQUEST_ABOVE : "this line of the message is not read");
    this.index += 1;
  }

  readRequest({ method, location }) {
    const offset = this.offsets[this.index] + this.lines[this.index].indexOf(location);
    this.endpoint = this.contract.addEndpoint({ name: createEndpointName(method, location), firstOffset: offset, lastOffset: offset });
    for (const statement of this.statementsOfTheNextRequest.splice(0)) this.contract.addStatement(this.endpoint, statement);
    this.contract.addPlaceholders(this.endpoint, location.replace(/\?.*$/, ""), offset);
    this.addQueryParameters(location, offset);
    this.index += 1;
    while (QUERY_LINE_PATTERN.test(this.lines[this.index] ?? "")) {
      this.addQueryParameters(this.lines[this.index], this.offsets[this.index]);
      this.index += 1;
    }
    this.readHeadersInto(this.endpoint);
    this.readBodyInto(this.endpoint, { isABodyField: true });
  }

  addQueryParameters(text, offset) {
    for (const [, name, value] of text.matchAll(QUERY_PARAMETER_PATTERN)) {
      const parameter = this.contract.addPart(this.endpoint, { name: this.contract.createText(name, offset), isAPartOfTheForm: true, reason: "query parameter of a REST contract" });
      if (value !== undefined) this.contract.addLimit(parameter, this.contract.createText(`${name}${value}`, offset), TYPE_OF_A_FIELD);
    }
  }

  readResponse(status) {
    const offset = this.offsets[this.index];
    const line = this.lines[this.index].trim();
    const part = this.contract.addPart(this.endpoint, { name: this.contract.createText(status, offset), isAPartOfTheForm: true, isNamedByAStandard: true, reason: "response of a REST contract" });
    this.contract.addLimit(part, this.contract.createText(line, offset), TYPE_OF_A_FIELD);
    this.index += 1;
    this.readHeadersInto(part);
    this.readBodyInto(part);
  }

  readHeadersInto(owner) {
    for (let header = HEADER_PATTERN.exec(this.lines[this.index] ?? ""); header !== null; header = HEADER_PATTERN.exec(this.lines[this.index] ?? "")) {
      const [line, name] = header;
      const offset = this.offsets[this.index];
      const holder = isAHeaderOfTheProtocol(name) ? owner : this.contract.addPart(owner, { name: this.contract.createText(name, offset), isAPartOfTheForm: true, reason: "header of a REST contract" });
      this.contract.addLimit(holder, this.contract.createText(line.trim(), offset), TYPE_OF_A_FIELD);
      this.index += 1;
    }
  }

  readBodyInto(owner, marks) {
    while (this.index < this.lines.length && isBlank(this.lines[this.index])) this.index += 1;
    const firstIndex = this.index;
    if (!/^\s*[[{]/.test(this.lines[firstIndex] ?? "")) return;

    while (this.index < this.lines.length && !this.startsAnotherMessage(this.lines[this.index])) this.index += 1;
    const lastIndex = this.index - 1;
    const node = this.parseBody(firstIndex, lastIndex);
    if (node === undefined) this.contract.listLinesAsUnread(firstIndex, lastIndex, "the body is not in the form of JSON");
    else addBodyFields(this.contract, owner, node, marks);
  }

  startsAnotherMessage(line) {
    return readRequestLine(line) !== undefined || RESPONSE_PATTERN.test(line) || SEPARATOR_PATTERN.test(line);
  }

  parseBody(firstIndex, lastIndex) {
    const textToTheEnd = this.contract.text.slice(0, this.offsets[lastIndex] + this.lines[lastIndex].length);
    try {
      const node = new FlowParser(textToTheEnd, this.offsets[firstIndex]).parseWholeText();
      return node.kind === NodeKind.SCALAR ? undefined : node;
    } catch {
      return undefined;
    }
  }

  listStatementsOfNoRequestAsUnread() {
    for (const { fromLine, toLine } of this.statementsOfTheNextRequest) this.contract.builder.addUnreadLines({ fromLine, toLine, reason: "a comment of no request is not read" });
  }
}

export const HTTP_READER = Object.freeze({
  formWords: Object.freeze(["http", "rest"]),
  readBlock: block => new HttpBlock(block).readMessages(),
});
