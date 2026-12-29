import test from "node:test";
import assert from "node:assert/strict";
import { listMessages, ReviewByFailure, writeFile } from "./reviewByFailureFixture.mjs";

const EVERYTHING_THAT_AN_AGENT_CAN_SEE = `whichPricesLackIt: {
          ask: "SU1-which-prices-lack-a-currency",
          sees: ["name", "sourceWord", "enclosing.name", "statements", "calls", "users"],
          answer: { lacks: { type: "yesOrNo" } },
        }`;

const FINDING_ON_EACH_NAME = `({ whichPricesLackIt }) => (whichPricesLackIt.lacks ? { why: "It says no currency.", cites: { name: [1] } } : undefined)`;

const REPORTED_FINDING = /^#### (.+)\n\n.*\n\n- Lines? ([\d-]+): "(.*)"/gm;

const NOT_READ_LINE = /^\| (\d+-\d+) \| (?!\|)(.+) \| (.+) \|$/gm;

const writeDocument = (sentence, formWord, blockLines) => ["# The shop", "", sentence, "", `\`\`\`${formWord}`, ...blockLines, "```", ""].join("\n");

// The review of 1 document that asks about every name in it: what each agent reads, and what the user reads in the report and in the coverage.
async function reviewTheDocument(text) {
  const review = ReviewByFailure.withAnOwnCheck({ step: EVERYTHING_THAT_AN_AGENT_CAN_SEE, needs: "{ name: 1 }", decide: FINDING_ON_EACH_NAME });
  await review.extract(["--document", writeFile(review.userFolder, "shop.md", text)]);
  const { askedCalls, report } = await review.finish(() => ({ lacks: true }));
  return {
    messages: listMessages(askedCalls).map(message => message.trim()),
    findings: [...report.matchAll(REPORTED_FINDING)].map(([, name, line, quote]) => `${line} ${name}: ${quote}`),
    notRead: [...review.readFile("coverage.md").matchAll(NOT_READ_LINE)].map(([, lines, form, reason]) => `${lines} ${form}: ${reason}`),
  };
}

test("should ask about each participant of a Mermaid diagram with its calls, and report it at its line, when a document holds the diagram", async () => {
  // given
  const document = writeDocument("The checkout turns a cart into an order.", "mermaid", [
    "sequenceDiagram",
    "  participant Web as Web Shop",
    "  participant Orders as Order Service",
    "  participant Pay as Payment Provider",
    "  Web->>Orders: place order",
    "  loop each parcel",
    "    Orders->>Pay: reserve amount",
    "  end",
    "  Pay-->>Web: payment receipt",
    "  Note over Orders: An order over 500 waits for a check",
    "  Orders-->>Web: order number",
  ]);

  // when
  const { messages, findings, notRead } = await reviewTheDocument(document);

  // then
  assert.deepEqual(messages, [
    "Name: The shop\nStatements:\n1. The checkout turns a cart into an order.",
    "Name: Web Shop\nCalls:\n1. Order Service: place order\nUsers:\n1. Payment Provider | stated as: payment receipt",
    "Name: Order Service\nCalls:\n1. Payment Provider: reserve amount | inside: loop each parcel\nUsers:\n1. Web Shop | stated as: place order",
    "Name: Payment Provider\nCalls:\n1. Web Shop: payment receipt\nUsers:\n1. Order Service | stated as: reserve amount",
  ]);
  assert.deepEqual(findings, [
    "1 The shop: # The shop",
    "7 Web Shop: participant Web as Web Shop",
    "8 Order Service: participant Orders as Order Service",
    "9 Payment Provider: participant Pay as Payment Provider",
  ]);
  assert.deepEqual(notRead, ["15-15 mermaid: a note is not read"]);
});

test("should ask about each component of a PlantUML diagram inside its package, and report it at its line, when a document holds the diagram", async () => {
  // given
  const document = writeDocument("The warehouse keeps the stock.", "plantuml", [
    "@startuml",
    'package "Storage" {',
    '  component "Stock Service" as stock',
    '  database "Stock Table" as table',
    "}",
    'component "Pick List" as pick',
    "pick --> stock : reads free stock",
    "stock --> table : writes reserved items",
    "note right of stock : 1 item is reserved for 15 minutes",
    "@enduml",
  ]);

  // when
  const { messages, findings, notRead } = await reviewTheDocument(document);

  // then
  assert.deepEqual(messages, [
    "Name: The shop\nStatements:\n1. The warehouse keeps the stock.",
    "Name: Storage\nSource word: package",
    "Name: Stock Service\nEnclosing abstraction: Storage\nUsers:\n1. Pick List | stated as: reads free stock",
    "Name: Stock Table\nSource word: database\nEnclosing abstraction: Storage\nUsers:\n1. Stock Service | stated as: writes reserved items",
    "Name: Pick List",
  ]);
  assert.deepEqual(findings, [
    "1 The shop: # The shop",
    '7 Storage: package "Storage" {',
    '8 Stock Service: component "Stock Service" as stock',
    '9 Stock Table: database "Stock Table" as table',
    '11 Pick List: component "Pick List" as pick',
  ]);
  assert.deepEqual(notRead, ["14-14 plantuml: a note is not read"]);
});

test("should ask about each table and column of SQL with its comment, its values and its limit, and report it at its line, when a document holds the statements", async () => {
  // given
  const document = writeDocument("The shop keeps its orders in 2 tables.", "sql", [
    "-- An order keeps its total in cents.",
    "CREATE TABLE orders (",
    "  id BIGINT PRIMARY KEY,",
    "  status VARCHAR(20) NOT NULL CHECK (status IN ('OPEN', 'PAID')), -- the state of the parcel",
    "  total_cents BIGINT NOT NULL CHECK (total_cents >= 0),",
    "  paid_by VARCHAR(10) CHECK (paid_by IN ('CARD', 'BANK') OR total_cents = 0) /* empty for a free order */",
    ");",
    "CREATE TABLE order_lines (",
    "  order_id BIGINT NOT NULL REFERENCES orders (id)",
    ");",
  ]);

  // when
  const { messages, findings, notRead } = await reviewTheDocument(document);

  // then
  assert.deepEqual(messages, [
    "Name: The shop\nStatements:\n1. The shop keeps its orders in 2 tables.",
    "Name: orders\nSource word: TABLE\nUsers:\n1. order_lines | stated as: order_id BIGINT NOT NULL REFERENCES orders (id)",
    "Name: id\nEnclosing abstraction: orders",
    "Name: OPEN\nEnclosing abstraction: status",
    "Name: PAID\nEnclosing abstraction: status",
    "Name: status\nEnclosing abstraction: orders\nStatements:\n1. the state of the parcel\n2. status VARCHAR(20) NOT NULL CHECK (status IN ('OPEN', 'PAID'))",
    "Name: total_cents\nEnclosing abstraction: orders\nStatements:\n1. total_cents BIGINT NOT NULL CHECK (total_cents >= 0)",
    "Name: paid_by\nEnclosing abstraction: orders\nStatements:\n1. empty for a free order\n2. paid_by VARCHAR(10) CHECK (paid_by IN ('CARD', 'BANK') OR total_cents = 0)",
    "Name: order_lines\nSource word: TABLE",
    "Name: order_id\nEnclosing abstraction: order_lines",
  ]);
  assert.deepEqual(findings.filter(finding => /^\d+ (orders|total_cents|paid_by|order_lines):/.test(finding)), [
    "7 orders: CREATE TABLE orders (",
    "10 total_cents: total_cents BIGINT NOT NULL CHECK (total_cents >= 0),",
    "11 paid_by: paid_by VARCHAR(10) CHECK (paid_by IN ('CARD', 'BANK') OR total_cents = 0) /* empty for a free order */",
    "13 order_lines: CREATE TABLE order_lines (",
  ]);
  assert.deepEqual(notRead, ["6-6 sql: a comment of no column is not read"]);
});

test("should ask about each type, field and value of a GraphQL schema with its description, and report it at its line, when a document holds the schema", async () => {
  // given
  const document = writeDocument("A customer cancels an order here.", "graphql", [
    '"""An order of 1 customer."""',
    "type Order",
    "  implements Numbered {",
    '  "The number that the customer reads."',
    "  number: ID!",
    "  status: OrderStatus!",
    "}",
    "",
    "enum OrderStatus { OPEN PAID }",
    "",
    "type Mutation {",
    '  "Cancels an order that is not shipped."',
    "  cancelOrder(number: ID!): Order",
    "}",
  ]);

  // when
  const { messages, findings, notRead } = await reviewTheDocument(document);

  // then
  assert.deepEqual(messages, [
    "Name: The shop\nStatements:\n1. A customer cancels an order here.",
    "Name: Order\nSource word: type\nStatements:\n1. An order of 1 customer.\nUsers:\n1. Mutation | stated as: cancelOrder(number: ID!): Order",
    "Name: number\nEnclosing abstraction: Order\nStatements:\n1. The number that the customer reads.",
    "Name: status\nEnclosing abstraction: Order",
    "Name: OPEN\nEnclosing abstraction: OrderStatus",
    "Name: PAID\nEnclosing abstraction: OrderStatus",
    "Name: OrderStatus\nSource word: enum\nStatements:\n1. OPEN\n2. PAID\nUsers:\n1. Order | stated as: status: OrderStatus!",
    "Name: Mutation\nSource word: type",
    "Name: cancelOrder\nEnclosing abstraction: Mutation\nStatements:\n1. Cancels an order that is not shipped.",
  ]);
  assert.deepEqual(findings.filter(finding => /^\d+ (Order|number|OrderStatus|cancelOrder):/.test(finding)), [
    "7 Order: type Order",
    "10 number: number: ID!",
    "14 OrderStatus: enum OrderStatus { OPEN PAID }",
    "18 cancelOrder: cancelOrder(number: ID!): Order",
  ]);
  assert.deepEqual(notRead, ["7-8 graphql: what follows the name of a type is not read"]);
});

test("should ask about an endpoint with the fields of its request and of its response, and report each at its line, when a document holds an HTTP exchange", async () => {
  // given
  const document = writeDocument("A partner places an order with 1 request.", "http", [
    "POST /orders HTTP/1.1",
    "Content-Type: application/json",
    "",
    '{ "sku": "tea-200g", "quantity": 2 }',
    "",
    "HTTP/1.1 201 Created",
    "Location: /orders/42",
    "",
    '{ "number": "42" }',
  ]);

  // when
  const { messages, findings, notRead } = await reviewTheDocument(document);

  // then
  assert.deepEqual(messages, [
    "Name: The shop\nStatements:\n1. A partner places an order with 1 request.",
    "Name: POST /orders",
    "Name: sku\nEnclosing abstraction: POST /orders",
    "Name: quantity\nEnclosing abstraction: POST /orders",
    "Name: 201\nEnclosing abstraction: POST /orders",
    "Name: Location\nEnclosing abstraction: 201",
    "Name: number\nEnclosing abstraction: 201",
  ]);
  assert.deepEqual(findings.filter(finding => /^\d+ (POST|quantity|201|number)/.test(finding)), [
    "6 POST /orders: POST /orders HTTP/1.1",
    '9 quantity: { "sku": "tea-200g", "quantity": 2 }',
    "11 201: HTTP/1.1 201 Created",
    '14 number: { "number": "42" }',
  ]);
  assert.deepEqual(notRead, []);
});

test("should ask about an endpoint and the types of its contract, and report each at its line, when a document holds an OpenAPI contract", async () => {
  // given
  const document = writeDocument("A partner changes an order with 1 request.", "yaml", [
    "openapi: 3.0.0",
    "paths:",
    "  /orders/{id}:",
    "    put:",
    "      summary: Changes an order that is not shipped",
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
  ]);

  // when
  const { messages, findings, notRead } = await reviewTheDocument(document);

  // then
  assert.deepEqual(messages, [
    "Name: The shop\nStatements:\n1. A partner changes an order with 1 request.",
    "Name: id\nEnclosing abstraction: PUT /orders/{id}",
    "Name: PUT /orders/{id}\nStatements:\n1. Changes an order that is not shipped",
    "Name: requestBody\nEnclosing abstraction: PUT /orders/{id}",
    "Name: 200\nEnclosing abstraction: PUT /orders/{id}\nStatements:\n1. The order is changed",
    "Name: Order\nUsers:\n1. PUT /orders/{id} | stated as: $ref: '#/components/schemas/Order'",
    "Name: status\nEnclosing abstraction: Order\nStatements:\n1. OPEN\n2. PAID",
    "Name: OPEN\nEnclosing abstraction: status",
    "Name: PAID\nEnclosing abstraction: status",
  ]);
  assert.deepEqual(findings.filter(finding => /^[\d-]+ (PUT|200|Order|status)/.test(finding)), [
    "8-9 PUT /orders/{id}: /orders/{id}: put:",
    "16 200: '200':",
    "20 Order: Order:",
    "24 status: status:",
  ]);
  assert.deepEqual(notRead, []);
});
