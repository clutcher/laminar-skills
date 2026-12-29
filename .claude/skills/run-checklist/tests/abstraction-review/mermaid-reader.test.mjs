import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";

const { MERMAID_READER } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "readers/diagrams/MermaidReader.mjs"));

const readDiagram = lines => MERMAID_READER.readBlock({ formWord: "mermaid", lines, firstLine: 1 });

const listBoxes = reading => reading.abstractions.map(({ name, sourceWord, enclosingKey }) => [name.text, sourceWord?.text, enclosingKey]);

const listRelations = reading => reading.relations.map(({ relation, fromKey, toKey, text }) => [relation, fromKey, toKey, text.text]);

const listDetails = ({ abstractions }) => abstractions.map(({ name, visiblePart, limits }) => [name.text, visiblePart?.text, limits.map(limit => limit.text)]);

const listUnreadLines = reading => reading.unread.map(({ fromLine, toLine }) => [fromLine, toLine]);

test("should read a participant as a box and take the source word from actor, database and queue", () => {
  // when
  const reading = readDiagram(["sequenceDiagram", "participant O as Order service", "actor C", "database D", "queue Q"]);

  // then
  assert.deepEqual(listBoxes(reading), [["Order service", undefined, undefined], ["C", "actor", undefined], ["D", "database", undefined], ["Q", "queue", undefined]]);
  assert.deepEqual(reading.unread, []);
});

test("should read a message as calls and an answer arrow as a return message", () => {
  // when
  const reading = readDiagram(["sequenceDiagram", "J->>O: ask for the address", "O-->>J: the address"]);

  // then
  assert.deepEqual(listRelations(reading), [["calls", "J", "O", "ask for the address"]]);
  assert.deepEqual(reading.returnMessages.map(({ fromKey, toKey, text }) => [fromKey, toKey, text.text]), [["O", "J", "the address"]]);
  assert.deepEqual(reading.unread, []);
});

test("should read the messages of a choice with its condition around each of them", () => {
  // when
  const reading = readDiagram(["sequenceDiagram", "alt cart is empty", "A->>B: warn", "else", "A->>B: pay", "end"]);

  // then
  assert.deepEqual(listRelations(reading), [["calls", "A", "B", "warn"], ["calls", "A", "B", "pay"]]);
  assert.deepEqual(reading.relations.map(({ around }) => around), [[{ word: "alt", text: "cart is empty" }], [{ word: "else" }]]);
  assert.deepEqual(reading.unread, []);
});

test("should not read a note", () => {
  // when
  const reading = readDiagram(["sequenceDiagram", "participant O", "Note over O: keeps the order 30 days"]);

  // then
  assert.deepEqual(listUnreadLines(reading), [[3, 3]]);
});

test("should read the states and give the words of an arrow as a limit of the state that it leaves", () => {
  // when
  const reading = readDiagram(["stateDiagram-v2", "Active --> Expired : 30 days pass"]);

  // then
  assert.deepEqual(listDetails(reading), [["Active", undefined, ["30 days pass"]], ["Expired", undefined, []]]);
  assert.deepEqual(reading.relations, []);
});

test("should read a state with states inside as a boundary", () => {
  // when
  const reading = readDiagram(["stateDiagram-v2", "state \"Paid order\" as Paid {", "Packed --> Sent", "}"]);

  // then
  assert.deepEqual(listBoxes(reading), [["Paid order", undefined, undefined], ["Packed", undefined, "Paid"], ["Sent", undefined, "Paid"]]);
  assert.deepEqual(reading.unread, []);
});

test("should read a method of a class as an inner abstraction and any other member as a limit", () => {
  // when
  const reading = readDiagram(["classDiagram", "class Cart {", "+total() Money", "String status", "}"]);

  // then
  assert.deepEqual(listBoxes(reading), [["Cart", "class", undefined], ["total", undefined, "Cart"]]);
  assert.deepEqual(reading.abstractions[0].limits.map(limit => limit.text), ["String status"]);
  assert.deepEqual(reading.unread, []);
});

test("should let a composition enclose and give depends for inheritance and a dotted arrow", () => {
  // when
  const reading = readDiagram(["classDiagram", "Order *-- OrderLine", "Cart <|-- GiftCart", "Cart ..> Price"]);

  // then
  assert.deepEqual(listBoxes(reading).slice(0, 2), [["Order", undefined, undefined], ["OrderLine", undefined, "Order"]]);
  assert.deepEqual(listRelations(reading), [["depends", "GiftCart", "Cart", "Cart <|-- GiftCart"], ["depends", "Cart", "Price", "Cart ..> Price"]]);
});

test("should read a C4 element with its source word, its technology and its description", () => {
  // when
  const reading = readDiagram(["C4Container", "Container(cart, \"Cart service\", \"Java\", \"Keeps the cart\")"]);

  // then
  assert.deepEqual(listBoxes(reading), [["Cart service", "Container", undefined]]);
  assert.deepEqual(listDetails(reading), [["Cart service", "Keeps the cart", ["Java"]]]);
});

test("should read a C4 boundary as a boundary", () => {
  // when
  const reading = readDiagram(["C4Context", "System_Boundary(shop, \"Cheese shop\") {", "System(cart, \"Cart\")", "}"]);

  // then
  assert.deepEqual(listBoxes(reading), [["Cheese shop", "System_Boundary", undefined], ["Cart", "System", "shop"]]);
});

test("should read a C4 arrow as open, both ways for BiRel and the same with a direction", () => {
  // when
  const reading = readDiagram(["C4Context", "Rel(cart, db, \"Saves the cart\", \"SQL\")", "BiRel(cart, shop, \"Syncs\")", "Rel_D(cart, mail, \"Sends\")"]);

  // then
  assert.deepEqual(listRelations(reading), [
    [undefined, "cart", "db", "Saves the cart"],
    [undefined, "cart", "shop", "Syncs"],
    [undefined, "shop", "cart", "Syncs"],
    [undefined, "cart", "mail", "Sends"],
  ]);
  assert.deepEqual(reading.unread.map(entry => entry.reason), ["the technology of a relation is not read"]);
});

test("should read flowchart boxes, a data store and an arrow with words", () => {
  // when
  const reading = readDiagram(["flowchart TD", "A[Cart service] -->|asks| B[(Order table)]"]);

  // then
  assert.deepEqual(listBoxes(reading), [["Cart service", undefined, undefined], ["Order table", undefined, undefined]]);
  assert.deepEqual(listRelations(reading), [[undefined, "A", "B", "asks"]]);
});

test("should read a chain of arrows and a list of boxes of a flowchart", () => {
  // when
  const reading = readDiagram(["flowchart LR", "A --> B --> C", "D & E --> F"]);

  // then
  assert.deepEqual(reading.relations.map(({ fromKey, toKey }) => `${fromKey}${toKey}`), ["AB", "BC", "DF", "EF"]);
});

test("should read a flowchart group as a boundary", () => {
  // when
  const reading = readDiagram(["flowchart TD", "subgraph shop [Cheese shop]", "A[Cart]", "end"]);

  // then
  assert.deepEqual(listBoxes(reading), [["Cheese shop", undefined, undefined], ["Cart", undefined, "shop"]]);
});

test("should not read a flowchart question nor the arrows at it", () => {
  // when
  const reading = readDiagram(["flowchart TD", "A[Cart] --> C{Is it paid?}", "C --> D[Parcel]"]);

  // then
  assert.deepEqual(listBoxes(reading).map(([name]) => name), ["Cart", "Parcel"]);
  assert.deepEqual(reading.relations, []);
  assert.deepEqual(listUnreadLines(reading), [[2, 2], [2, 3]]);
});

test("should read 2 entities and an open relation", () => {
  // when
  const reading = readDiagram(["erDiagram", "CUSTOMER ||--o{ ORDER : places"]);

  // then
  assert.deepEqual(listBoxes(reading).map(([name]) => name), ["CUSTOMER", "ORDER"]);
  assert.deepEqual(listRelations(reading), [[undefined, "CUSTOMER", "ORDER", "places"]]);
});

test("should read an entity field with its type as a limit and its comment as its visible part", () => {
  // when
  const reading = readDiagram(["erDiagram", "ORDER {", "string status \"paid or open\"", "}"]);

  // then
  assert.deepEqual(listDetails(reading)[1], ["status", "paid or open", ["string"]]);
  assert.equal(reading.abstractions[1].enclosingKey, "ORDER");
});

test("should read the fields of an entity written on 1 line", () => {
  // when
  const reading = readDiagram(["erDiagram", 'PARCEL { int id PK "as sent" string state }']);

  // then
  assert.deepEqual(listDetails(reading).slice(1), [["id", "as sent", ["int", "PK"]], ["state", undefined, ["string"]]]);
  assert.deepEqual(reading.unread, []);
});

test("should mark the type and the key of an entity field as the type of a field", () => {
  // when
  const reading = readDiagram(["erDiagram", "PARCEL {", "int id PK", "}"]);

  // then
  assert.deepEqual(reading.abstractions[1].limits.map(limit => [limit.text, limit.isTheTypeOfAField]), [["int", true], ["PK", true]]);
});

test("should not read another kind of diagram", () => {
  // when
  const readings = ["gantt", "pie", "journey", "mindmap"].map(word => readDiagram([word, "title Plan", "section A"]));

  // then
  for (const reading of readings) assert.deepEqual(listUnreadLines(reading), [[1, 3]]);
});

test("should skip front matter, comments, titles, styles and directions", () => {
  // when
  const reading = readDiagram(["---", "title: Cart", "---", "%%{init: {}}%%", "flowchart TD", "%% a comment", "direction LR", "A[Cart]", "style A fill:#fff", "classDef big font-size:20px"]);

  // then
  assert.deepEqual(listBoxes(reading).map(([name]) => name), ["Cart"]);
  assert.deepEqual(reading.unread, []);
});

test("should lose no line of a broken block", () => {
  // when
  const reading = readDiagram(["flowchart TD", "A[Cart] --> B[Shop]", "B --> C[unclosed", "subgraph x", "???", "end", "end"]);

  // then
  assert.deepEqual(listUnreadLines(reading), [[3, 7]]);
});

test("should read each statement of a sequence diagram when semicolons separate them on 1 line", () => {
  // when
  const reading = readDiagram(["sequenceDiagram; actor C", "participant A as Cart; participant B as Orders;", "autonumber; A->>B: place the order; B->>A: ask for the address;", "loop each day; A->>B: count; end", "activate B; C->>A: open"]);

  // then
  assert.deepEqual(listBoxes(reading).map(([name]) => name), ["C", "Cart", "Orders"]);
  assert.deepEqual(listRelations(reading), [["calls", "A", "B", "place the order"], ["calls", "B", "A", "ask for the address"], ["calls", "A", "B", "count"], ["calls", "C", "A", "open"]]);
  assert.deepEqual(reading.relations.map(({ around }) => around), [undefined, undefined, [{ word: "loop", text: "each day" }], undefined]);
  assert.deepEqual(reading.unread, []);
});

test("should keep a semicolon when it stands inside the text of a message, a quoted name or a character code", () => {
  // when
  const reading = readDiagram(["sequenceDiagram", 'participant A as "Cart; new"', "participant B as Orders #59; bills", "A->>B: place; the shop then waits", "B->>A: paid #59; sent"]);

  // then
  assert.deepEqual(listBoxes(reading).map(([name]) => name), ["Cart; new", "Orders #59; bills"]);
  assert.deepEqual(listRelations(reading).map(([, , , text]) => text), ["place; the shop then waits", "paid #59; sent"]);
});
