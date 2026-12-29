import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";

const { PLANTUML_READER } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "readers/diagrams/PlantUmlReader.mjs"));

const readDiagram = lines => PLANTUML_READER.readBlock({ formWord: "plantuml", lines, firstLine: 1 });

const listBoxes = reading => reading.abstractions.map(({ name, sourceWord, enclosingKey }) => [name.text, sourceWord?.text, enclosingKey]);

const listRelations = reading => reading.relations.map(({ relation, fromKey, toKey, text }) => [relation, fromKey, toKey, text.text]);

const listUnreadLines = reading => reading.unread.map(({ fromLine, toLine }) => [fromLine, toLine]).sort(([left], [right]) => left - right);

test("should read participants of a sequence diagram with their source words", () => {
  // when
  const reading = readDiagram(["@startuml", "participant \"Order service\" as O", "database D as \"Order table\"", "@enduml"]);

  // then
  assert.deepEqual(listBoxes(reading), [["Order service", undefined, undefined], ["Order table", "database", undefined]]);
  assert.deepEqual(reading.unread, []);
});

test("should read a message as calls, leave a message to a data store open and read an answer as a return message", () => {
  // when
  const reading = readDiagram(["database D", "J -> O : ask for the address", "O -> D : save", "D --> O : saved"]);

  // then
  assert.deepEqual(listRelations(reading), [["calls", "J", "O", "ask for the address"], [undefined, "O", "D", "save"]]);
  assert.deepEqual(reading.returnMessages.map(({ fromKey, toKey, text }) => [fromKey, toKey, text.text]), [["D", "O", "saved"]]);
  assert.deepEqual(reading.unread, []);
});

test("should read a message in a loop with the condition of the loop around it", () => {
  // when
  const reading = readDiagram(["participant A", "loop 3 times", "A -> B : retry", "end"]);

  // then
  assert.deepEqual(listRelations(reading), [["calls", "A", "B", "retry"]]);
  assert.deepEqual(reading.relations.map(({ around }) => around), [[{ word: "loop", text: "3 times" }]]);
  assert.deepEqual(reading.unread, []);
});

test("should not read a note of 1 line or of several lines", () => {
  // when
  const reading = readDiagram(["participant O", "note over O : keeps the order", "note over O", "for 30 days", "end note"]);

  // then
  assert.deepEqual(listUnreadLines(reading), [[2, 5]]);
});

test("should read the states and give the words of an arrow as a limit of the state that it leaves", () => {
  // when
  const reading = readDiagram(["[*] --> Active", "Active --> Expired : 30 days pass"]);

  // then
  assert.deepEqual(reading.abstractions.map(({ name, limits }) => [name.text, limits.map(limit => limit.text)]), [["Active", ["30 days pass"]], ["Expired", []]]);
  assert.deepEqual(reading.relations, []);
});

test("should read a state with states inside as a boundary", () => {
  // when
  const reading = readDiagram(["state \"Paid order\" as Paid {", "state Packed", "}"]);

  // then
  assert.deepEqual(listBoxes(reading), [["Paid order", undefined, undefined], ["Packed", undefined, "Paid"]]);
});

test("should read a method of a class as an inner abstraction and any other member as a limit", () => {
  // when
  const reading = readDiagram(["class Cart {", "+total() : Money", "status : String", "}"]);

  // then
  assert.deepEqual(listBoxes(reading), [["Cart", "class", undefined], ["total", undefined, "Cart"]]);
  assert.deepEqual(reading.abstractions[0].limits.map(limit => limit.text), ["status : String"]);
});

test("should let a composition enclose and give depends for inheritance", () => {
  // when
  const reading = readDiagram(["Order *-- OrderLine", "Cart <|-- GiftCart"]);

  // then
  assert.deepEqual(listBoxes(reading).slice(0, 2), [["Order", undefined, undefined], ["OrderLine", undefined, "Order"]]);
  assert.deepEqual(listRelations(reading), [["depends", "GiftCart", "Cart", "Cart <|-- GiftCart"]]);
});

test("should read a C4 element, a C4 boundary and a C4 arrow and skip the library include", () => {
  // when
  const reading = readDiagram([
    "@startuml",
    "!include <C4/C4_Container>",
    "System_Boundary(shop, \"Cheese shop\") {",
    "  ContainerDb(db, \"Order table\", \"PostgreSQL\", \"Keeps orders\")",
    "}",
    "Container(cart, \"Cart service\", \"Java\")",
    "Rel(cart, db, \"Saves the cart\", \"SQL\")",
    "SHOW_LEGEND()",
    "@enduml",
  ]);

  // then
  assert.deepEqual(listBoxes(reading), [["Cheese shop", "System_Boundary", undefined], ["Order table", "ContainerDb", "shop"], ["Cart service", "Container", undefined]]);
  assert.deepEqual(listRelations(reading), [[undefined, "cart", "db", "Saves the cart"]]);
  assert.deepEqual(reading.unread.map(entry => entry.reason), ["the technology of a relation is not read"]);
});

test("should read components in each of their forms", () => {
  // when
  const reading = readDiagram(["component \"Cart service\" as cart", "[Order service] as orders", "interface Api", "artifact Jar", "node Server", "cloud Web", "database Db"]);

  // then
  assert.deepEqual(listBoxes(reading).map(([name]) => name), ["Cart service", "Order service", "Api", "Jar", "Server", "Web", "Db"]);
  assert.deepEqual(reading.unread, []);
});

test("should read each kind of component group as a boundary", () => {
  // when
  const readings = ["package", "rectangle", "folder", "frame", "node", "cloud", "database"].map(word => readDiagram([`${word} "Cheese shop" {`, "[Cart]", "}"]));

  // then
  for (const reading of readings) assert.deepEqual(listBoxes(reading).map(([name, , enclosingKey]) => [name, enclosingKey]), [["Cheese shop", undefined], ["Cart", "Cheese shop"]]);
});

test("should read a component arrow as open, the same with a direction or dots", () => {
  // when
  const reading = readDiagram(["component cart", "database db", "cart --> db : saves", "cart -left-> db : reads", "cart ..> db : asks"]);

  // then
  assert.deepEqual(listRelations(reading), [[undefined, "cart", "db", "saves"], [undefined, "cart", "db", "reads"], [undefined, "cart", "db", "asks"]]);
});

test("should not read another kind of diagram", () => {
  // when
  const readings = [
    ["@startuml", "start", ":Take the order;", "@enduml"],
    ["@startuml", "usecase Buy", "@enduml"],
    ["@startmindmap", "* Shop", "@endmindmap"],
  ].map(readDiagram);

  // then
  assert.deepEqual(readings.map(listUnreadLines), [[[1, 4]], [[1, 3]], [[1, 3]]]);
});

test("should not read a procedure", () => {
  // when
  const reading = readDiagram(["component a", "!procedure $draw()", "component b", "!endprocedure"]);

  // then
  assert.deepEqual(listUnreadLines(reading), [[2, 4]]);
});

test("should not read a definition", () => {
  // when
  const reading = readDiagram(["component a", "!define SHOP b"]);

  // then
  assert.deepEqual(listUnreadLines(reading), [[2, 2]]);
});

test("should not read a condition of the preprocessor", () => {
  // when
  const reading = readDiagram(["component a", "!if %true()", "component b", "!endif"]);

  // then
  assert.deepEqual(listUnreadLines(reading), [[2, 4]]);
});

test("should not read an include of a file that is no C4 library", () => {
  // when
  const reading = readDiagram(["component a", "!include shop.puml"]);

  // then
  assert.deepEqual(listUnreadLines(reading), [[2, 2]]);
});

test("should skip comments, titles, style blocks and layout lines", () => {
  // when
  const reading = readDiagram(["' a comment", "title Orders", "left to right direction", "skinparam component {", "BackgroundColor white", "}", "hide stereotype", "component a"]);

  // then
  assert.deepEqual(listBoxes(reading).map(([name]) => name), ["a"]);
  assert.deepEqual(reading.unread, []);
});

test("should lose no line of a broken block", () => {
  // when
  const reading = readDiagram(["component a", "[b] -->", "???", "}", "/' open"]);

  // then
  assert.deepEqual(listUnreadLines(reading), [[2, 2], [3, 3], [4, 4], [5, 5]]);
});
