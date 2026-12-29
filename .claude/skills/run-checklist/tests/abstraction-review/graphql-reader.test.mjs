import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";

const { GRAPHQL_READER } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "readers/schemas/GraphQLReader.mjs"));

const readGraphQl = lines => GRAPHQL_READER.readBlock({ formWord: "graphql", lines, firstLine: 1 });

const createText = (text, fromLine, toLine = fromLine) => ({ text, fromLine, toLine });

const findAbstraction = (reading, key) => reading.abstractions.find(abstraction => abstraction.key === key);

test("should make an abstraction of each kind of type with its word as source word", () => {
  // when
  const reading = readGraphQl([
    "type Cheese {",
    "}",
    "input CheeseOrder {",
    "}",
    "interface Priced {",
    "}",
    "enum Ripeness {",
    "}",
    "union Good = Cheese | Jam",
    "scalar Money",
  ]);

  // then
  assert.deepEqual(reading.abstractions.map(({ key, sourceWord }) => [key, sourceWord.text]), [
    ["Cheese", "type"],
    ["CheeseOrder", "input"],
    ["Priced", "interface"],
    ["Ripeness", "enum"],
    ["Good", "union"],
    ["Money", "scalar"],
  ]);
  assert.deepEqual(findAbstraction(reading, "Good").limits, [createText("union Good = Cheese | Jam", 9)]);
  assert.deepEqual(reading.unread, []);
});

test("should make an inner abstraction of each field with its line as limit", () => {
  // when
  const reading = readGraphQl(["type Cheese {", "  price(currency: Currency!): Money!", "  name: String", "}"]);

  // then
  assert.deepEqual(findAbstraction(reading, "Cheese.price"), {
    key: "Cheese.price",
    enclosingKey: "Cheese",
    name: createText("price", 2),
    limits: [{ ...createText("price(currency: Currency!): Money!", 2), isTheTypeOfAField: true }],
    scale: "method",
    reason: "field of a GraphQL type",
  });
  assert.equal(findAbstraction(reading, "Cheese.name").enclosingKey, "Cheese");
  assert.deepEqual(reading.unread, []);
});

test("should join an extension with the type of the same name in the block", () => {
  // when
  const reading = readGraphQl(["type Query {", "  cheese: Cheese", "}", "extend type Query {", "  order(id: ID!): Order", "}"]);

  // then
  assert.deepEqual(reading.abstractions.map(abstraction => abstraction.key), ["Query", "Query.cheese", "Query.order"]);
  assert.equal(findAbstraction(reading, "Query.order").enclosingKey, "Query");
  assert.deepEqual(reading.unread, []);
});

test("should take the description above a declaration as its visible part", () => {
  // when
  const reading = readGraphQl(["# sold by the wheel", "type Cheese {", '  """The price with tax."""', "  price: Money", '  """', "  The age in days.", '  """', "  age: Int", "}"]);

  // then
  assert.deepEqual(findAbstraction(reading, "Cheese").visiblePart, createText("sold by the wheel", 1));
  assert.deepEqual(findAbstraction(reading, "Cheese.price").visiblePart, createText("The price with tax.", 3));
  assert.deepEqual(findAbstraction(reading, "Cheese.age").visiblePart, createText("The age in days.", 5, 7));
  assert.deepEqual(reading.unread, []);
});

test("should read the fields of a type written on 1 line", () => {
  // when
  const reading = readGraphQl(["type ParcelTotal { count: Int!, weight: Float! }"]);

  // then
  assert.deepEqual(reading.abstractions.map(({ key, limits }) => [key, limits.map(limit => limit.text)]), [
    ["ParcelTotal", []],
    ["ParcelTotal.count", ["count: Int!"]],
    ["ParcelTotal.weight", ["weight: Float!"]],
  ]);
  assert.deepEqual(reading.unread, []);
});

test("should read the values of an enum written on 1 line", () => {
  // when
  const reading = readGraphQl(["enum ParcelState { ON_THE_WAY DELIVERED LOST }"]);

  // then
  assert.deepEqual(findAbstraction(reading, "ParcelState").limits, [createText("ON_THE_WAY", 1), createText("DELIVERED", 1), createText("LOST", 1)]);
  assert.deepEqual(reading.unread, []);
});

test("should keep the arguments and the directives of a field that goes on over the next lines", () => {
  // when
  const reading = readGraphQl(["extend type Query {", "  parcels(filter: ParcelFilter!,", "    page: PageInput!): ParcelPage", '    @requiresScopes(scopes: [["role:courier"]])', "}"]);

  // then
  assert.deepEqual(findAbstraction(reading, "Query.parcels").limits, [createText('parcels(filter: ParcelFilter!,\n    page: PageInput!): ParcelPage\n    @requiresScopes(scopes: [["role:courier"]])', 2, 4)]);
  assert.deepEqual(reading.unread, []);
});

test("should keep a comment behind a type head and behind its closing brace on the type", () => {
  // when
  const reading = readGraphQl(["type Parcel { # sent by a courier", "  id: ID! # as the courier sends it", "} # 1 for each box", "input SortInput { field: String } # shared"]);

  // then
  assert.deepEqual(findAbstraction(reading, "Parcel").furtherStatements, [createText("sent by a courier", 1), createText("1 for each box", 3)]);
  assert.deepEqual(findAbstraction(reading, "Parcel.id").limits, [createText("id: ID! # as the courier sends it", 2)]);
  assert.deepEqual(findAbstraction(reading, "SortInput").furtherStatements, [createText("shared", 4)]);
  assert.deepEqual(reading.unread, []);
});

test("should list a description on the line of its field as not read", () => {
  // when
  const reading = readGraphQl(['type Parcel { "the code" id: ID! }']);

  // then
  assert.deepEqual(reading.unread, [{ fromLine: 1, toLine: 1, reason: "a description on the line of its declaration is not read" }]);
});

test("should list the whole block as not read where a brace does not close", () => {
  // when
  const reading = readGraphQl(["type Cheese {", "  name: String", "type Jam {", "  name: String", "}"]);

  // then
  assert.deepEqual(reading, { abstractions: [], relations: [], unread: [{ fromLine: 1, toLine: 5, reason: "the brackets of the block do not balance" }] });
});

test("should list what follows a type name and make an inner abstraction of each enum value when a schema holds both", () => {
  // when
  const reading = readGraphQl([
    "# --- Orders ---",
    '"""An order of 1 customer."""',
    'type Order implements Node & Priced @key(fields: "id") {',
    "  id: ID!",
    '  "Set by the shop."',
    '  status: OrderStatus! @deprecated(reason: "use {state}")',
    "  lines(",
    '    "How many"',
    "    first: Int = 20",
    "    after: String",
    "  ): LineConnection!",
    "  ...",
    "}",
    "enum OrderStatus {",
    "  PAID",
    "  OPEN @deprecated",
    "}",
    "union Found =",
    "  | Cheese",
    "  | Jam",
    "input OrderInput { id: ID! }",
    "extend type Query {",
    "  # ...",
    "  order(id: ID!): Order",
    "}",
    "directive @key(fields: String!) on OBJECT",
    "schema { query: Query }",
  ]);

  // then
  assert.deepEqual(reading.abstractions.map(({ key }) => key), ["Order", "OrderStatus", "OrderStatus.PAID", "OrderStatus.OPEN", "Found","OrderInput", "Query", "Order.id", "Order.status", "Order.lines", "OrderInput.id", "Query.order"]);
  assert.deepEqual(findAbstraction(reading, "OrderStatus").limits, [createText("PAID", 15), createText("OPEN @deprecated", 16)]);
  assert.equal(findAbstraction(reading, "Query.order").visiblePart, undefined);
  assert.deepEqual(reading.unread.map(({ fromLine }) => fromLine), [3, 26, 27]);
  assert.equal(reading.unread[0].reason, "what follows the name of a type is not read");
});

for (const [condition, field, expectedMark] of [
  ["only its type", "fee: Money!", true],
  ["a comment", "fee: Money! # paid at noon", undefined],
  ["a directive", 'fee: Money! @deprecated(reason: "use price")', undefined],
  ["a default value", "fee(day: Int = 1): Money!", undefined],
]) {
  test(`should ${expectedMark ? "" : "not "}mark the line of a field as the type of a field when it states ${condition}`, () => {
    // when
    const reading = readGraphQl(["type Berth {", `  ${field}`, "}"]);

    // then
    const [limit] = findAbstraction(reading, "Berth.fee").limits;
    assert.equal(limit.isTheTypeOfAField, expectedMark);
  });
}

test("should give the comments of a block 1 time to each field and never search them again for the next field", context => {
  // given
  const fieldCount = 40;
  const lines = ["type Order {", ...Array.from({ length: fieldCount }, (_, index) => `  line${index}: String! # note ${index}`), "}"];
  const testText = context.mock.method(RegExp.prototype, "test");

  // when
  const reading = readGraphQl(lines);

  // then
  const readsOfTheFirstNote = testText.mock.calls.filter(({ arguments: [text] }) => text === "note 0").length;
  assert.equal(reading.abstractions.length, fieldCount + 1);
  assert.ok(reading.abstractions.slice(1).every(({ limits: [limit] }) => limit.isTheTypeOfAField === undefined));
  assert.equal(readsOfTheFirstNote, 1);
});
