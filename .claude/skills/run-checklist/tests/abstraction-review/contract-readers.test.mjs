import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";

const { readBlock } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "readers/ReaderRegistry.mjs"));

const readLines = (formWord, lines, furtherFields = {}) => readBlock({ formWord, lines, firstLine: 1, ...furtherFields });

const findByName = (reading, name) => reading.abstractions.find(abstraction => abstraction.name.text === name);

const listInnerNames = (reading, owner) => reading.abstractions.filter(({ enclosingKey }) => enclosingKey === owner.key).map(({ name }) => name.text);

const listLimits = abstraction => abstraction.limits.map(({ text }) => text);

const listReasons = reading => reading.unread.map(({ fromLine, reason }) => `${fromLine} ${reason}`);

const ORDER_CONTRACT = [
  "openapi: 3.0.0",
  "paths:",
  "  /orders/{id}:",
  "    put:",
  "      summary: Changes an order",
  "      operationId: changeOrder",
  "      requestBody:",
  "        content:",
  "          application/json:",
  "            schema: { $ref: '#/components/schemas/Order' }",
  "      responses:",
  "        '200':",
  "          description: The order is changed",
  "components:",
  "  schemas:",
  "    Order:",
  "      type: object",
  "      required: [status]",
  "      properties:",
  "        status:",
  "          type: string",
  "          enum: [OPEN, PAID]",
];

test("should read an endpoint with its parameter, request and response when a YAML block holds a contract", () => {
  // when
  const reading = readLines("yaml", ORDER_CONTRACT);

  // then
  const endpoint = findByName(reading, "PUT /orders/{id}");
  assert.equal(endpoint.visiblePart.text, "Changes an order");
  assert.deepEqual(listInnerNames(reading, endpoint).sort(), ["200", "id", "requestBody"]);
  assert.equal(findByName(reading, "200").visiblePart.text, "The order is changed");
  assert.deepEqual(listReasons(reading), ['6 "operationId" of a contract is not read']);
});

test("should let the endpoint depend on the schema that its request names", () => {
  // when
  const reading = readLines("yaml", ORDER_CONTRACT);

  // then
  const names = reading.relations.map(({ relation, fromKey, toKey }) => [relation, ...[fromKey, toKey].map(key => reading.abstractions.find(abstraction => abstraction.key === key).name.text)]);
  assert.deepEqual(names, [["depends", "PUT /orders/{id}", "Order"]]);
});

test("should read a schema with its field, its limits and the values of its closed set", () => {
  // when
  const reading = readLines("yaml", ORDER_CONTRACT);

  // then
  const status = findByName(reading, "status");
  assert.deepEqual(listLimits(findByName(reading, "Order")), ["type: object", "required: [status]"]);
  assert.deepEqual(listLimits(status), ["type: string", "OPEN", "PAID"]);
  assert.deepEqual(listInnerNames(reading, status), ["OPEN", "PAID"]);
});

test("should read the same contract from a JSON block", () => {
  // when
  const reading = readLines("json", [
    "{ \"paths\": {",
    "  \"/milk\": { \"get\": { \"summary\": \"Lists the milk\", \"responses\": { \"200\": { \"description\": \"all milk\" } } } }",
    "} }",
  ]);

  // then
  const endpoint = findByName(reading, "GET /milk");
  assert.equal(endpoint.visiblePart.text, "Lists the milk");
  assert.deepEqual(listInnerNames(reading, endpoint), ["200"]);
});

test("should make no endpoint when a YAML block holds a configuration", () => {
  // when
  const reading = readLines("yaml", ["server:", "  port: 8080", "  paths: /tmp"]);

  // then
  assert.deepEqual(reading, { abstractions: [], relations: [], unread: [{ fromLine: 1, toLine: 3, reason: "the block is no REST contract" }] });
});

for (const [condition, lines, expectedReason] of [
  ["an alias", ["Milk:", "  type: object", "  properties:", "    kind: { type: string }", "  additionalProperties: *shared"], "5 an alias of YAML is not read"],
  ["a second document", ["Kind:", "  type: string", "  enum: [cow]", "---", "next: 1"], "4 a second document in 1 block is not read"],
  ["a comment", ["Kind:", "  type: string # soon", "  enum: [cow]"], "2 a comment of a contract is not read"],
]) {
  test(`should list ${condition} of a YAML contract as not read`, () => {
    // when
    const reading = readLines("yaml", lines);

    // then
    assert.ok(listReasons(reading).includes(expectedReason));
  });
}

test("should list the whole block as not read when tabs indent a YAML block", () => {
  // when
  const reading = readLines("yaml", ["Kind:", "\ttype: string"]);

  // then
  assert.deepEqual(reading.unread, [{ fromLine: 1, toLine: 2, reason: "tabs as indentation are not read" }]);
});

test("should read the request, the headers, the body and the response of an HTTP block", () => {
  // when
  const reading = readLines("http", ["POST /orders?dryRun=true HTTP/1.1", "Content-Type: application/json", "X-Shop: north", "", "{ \"cheese\": \"gouda\" }", "", "HTTP/1.1 201 Created", "", "{ \"id\": 7 }"]);

  // then
  const endpoint = findByName(reading, "POST /orders");
  assert.deepEqual(listLimits(endpoint), ["Content-Type: application/json"]);
  assert.deepEqual(listInnerNames(reading, endpoint), ["dryRun", "X-Shop", "cheese", "201"]);
  assert.deepEqual(listInnerNames(reading, findByName(reading, "201")), ["id"]);
  assert.deepEqual(reading.unread, []);
});

test("should give the fields of an example body to the endpoint that the text above names", () => {
  // given
  const ownerOfTheBody = { endpoint: { name: "POST /orders", line: 1 } };

  // when
  const reading = readLines("json", ["{ \"cheese\": \"gouda\", \"lines\": [{ \"weight\": 2 }] }"], { ownerOfTheBody, firstLine: 3 });

  // then
  assert.deepEqual(listInnerNames(reading, findByName(reading, "POST /orders")), ["cheese", "lines"]);
  assert.deepEqual(listInnerNames(reading, findByName(reading, "lines")), ["weight"]);
});

test("should list an example body as not read when no endpoint stands above it", () => {
  // when
  const reading = readLines("json", ["{ \"cheese\": \"gouda\" }"]);

  // then
  assert.deepEqual(reading.abstractions, []);
  assert.equal(reading.unread.length, 1);
});

const CONTRACT_WITH_ALIASES_IN_FLOW_VALUES = [
  "paths:",
  "  /milk:",
  "    get:",
  "      responses:",
  "        \"200\": { content: { application/json: { schema: { type: object, properties: &fields { fat: { type: string } } } } } }",
  "        \"201\": { content: { application/json: { schema: { type: object, properties: *fields } } } }",
];

test("should read the rest of a contract and name the alias when a value in braces holds an anchor and an alias", () => {
  // when
  const reading = readLines("yaml", CONTRACT_WITH_ALIASES_IN_FLOW_VALUES);

  // then
  assert.deepEqual(reading.abstractions.map(({ name }) => name.text), ["GET /milk", "200", "fat", "201"]);
  assert.deepEqual(listReasons(reading), ["5 an anchor of YAML is not read", "6 an alias of YAML is not read"]);
});

test("should read the other schemas when 1 schema is an alias", () => {
  // when
  const reading = readLines("yaml", ["definitions:", "  Milk: &milk", "    type: object", "    properties:", "      fat: { type: string }", "  Cream: *milk"]);

  // then
  assert.deepEqual(reading.abstractions.map(({ name }) => name.text), ["Milk", "Cream", "fat"]);
  assert.deepEqual(listReasons(reading), ["2 an anchor of YAML is not read", "6 an alias of YAML is not read"]);
});

test("should name the alias when a parameter is an alias", () => {
  // when
  const reading = readLines("yaml", ["/milk:", "  get:", "    parameters:", "      - *size"]);

  // then
  assert.deepEqual(listReasons(reading), ["4 an alias of YAML is not read"]);
});
