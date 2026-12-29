import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { DOCUMENT_SOURCE, createAbstractionsFile, createPlace, REVIEW_DOCUMENT_SCRIPTS_FOLDER } from "./abstractionsFixture.mjs";
import { createRule, createService } from "./matchFixture.mjs";

const { addPiecesOfTheInternals } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "extract/InnerParts.mjs"));
const { createPiecesOfTheInternals, findPiecesOfTheInternals, PIECES_OF_THE_INTERNALS } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "../enrichments/declarations/PiecesOfTheInternals.mjs"));
const { EnrichmentsFile } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "../enrichments/file/EnrichmentsFile.mjs"));

const TICKETS_ID = "document:/tickets";

const createHeading = (id, name, line) => ({ ...createService(id, name, line), namePlace: createPlace(line, line, name), naming: { namesTheSubject: true } });

const splitTheTickets = (linesOfTheTickets, enrichments = new EnrichmentsFile()) => {
  const abstractionsFile = createAbstractionsFile([createHeading(TICKETS_ID, "Tickets", 1)]);
  addPiecesOfTheInternals(enrichments, abstractionsFile, new Map([[DOCUMENT_SOURCE, ["## Tickets", "", ...linesOfTheTickets]]]));
  return enrichments;
};

const listInnerPartsOfTheTickets = linesOfTheTickets => findPiecesOfTheInternals(splitTheTickets(linesOfTheTickets), TICKETS_ID);

const loadAgain = content => EnrichmentsFile.createFromJson(JSON.parse(JSON.stringify(content)), [PIECES_OF_THE_INTERNALS]);

const listNamesWithLines = innerParts => innerParts.map(({ name, place }) => [name, place.fromLine, place.toLine]);

test("should keep a paragraph and a list as 1 inner part each and make each row of the table 1 when none of them has a name", () => {
  // given
  const lines = ["A visitor buys a ticket at the desk.", "", "| Ticket | Price |", "|---|---|", "| child | 4 |", "| adult | 9 |", "", "- 1 day", "- 1 year"];

  // when
  const innerParts = listInnerPartsOfTheTickets(lines);

  // then
  assert.deepEqual(listNamesWithLines(innerParts), [[undefined, 3, 3], ["child", 7, 7], ["adult", 8, 8], [undefined, 10, 11]]);
});

test("should make each item an inner part with its label when every item of the list has a bold label", () => {
  // given
  const lines = ["- **Day ticket:** opens the door for 1 day.", "- **Year ticket.** opens the door for 1 year."];

  // when
  const innerParts = listInnerPartsOfTheTickets(lines);

  // then
  assert.deepEqual(listNamesWithLines(innerParts), [["Day ticket", 3, 3], ["Year ticket", 4, 4]]);
});

test("should keep the list whole and with no name when only its first item has a bold label", () => {
  // given
  const lines = ["- **Day ticket:** opens the door for 1 day.", "- A year ticket opens the door for 1 year."];

  // when
  const innerParts = listInnerPartsOfTheTickets(lines);

  // then
  assert.deepEqual(listNamesWithLines(innerParts), [[undefined, 3, 4]]);
});

test("should join a paragraph that ends with a colon to the list below it and name the inner part by it", () => {
  // given
  const lines = ["A ticket opens these doors:", "", "- the museum", "- the garden"];

  // when
  const innerParts = listInnerPartsOfTheTickets(lines);

  // then
  assert.deepEqual(listNamesWithLines(innerParts), [["A ticket opens these doors", 3, 6]]);
});

test("should keep the lead of a table as 1 inner part of its own when the lead ends with a colon", () => {
  // given
  const lines = ["The desk sells:", "", "| Ticket | Price |", "|---|---|", "| child | 4 |", "| | for 1 day |", "| adult | 9 |"];

  // when
  const innerParts = listInnerPartsOfTheTickets(lines);

  // then
  assert.deepEqual(listNamesWithLines(innerParts), [[undefined, 3, 3], ["child", 7, 8], ["adult", 9, 9]]);
});

test("should name each line of a folder tree by its path when the block has no language", () => {
  // given
  const lines = ["```", "museum/", "  tickets/      sells the tickets", "  lamp.txt      says who cleans the lamp", "```"];

  // when
  const innerParts = listInnerPartsOfTheTickets(lines);

  // then
  assert.deepEqual(listNamesWithLines(innerParts), [["museum/", 4, 4], ["museum/tickets/", 5, 5], ["museum/lamp.txt", 6, 6]]);
});

test("should tell 2 files with 1 name apart when they stand in 2 folders of a drawn tree", () => {
  // given
  const lines = ["```text", ".", "├── tickets/", "│   └── index.ts", "└── guides/", "    └── index.ts", "```"];

  // when
  const innerParts = listInnerPartsOfTheTickets(lines);

  // then
  assert.deepEqual(innerParts.map(({ name }) => name), [".", "tickets/", "tickets/index.ts", "guides/", "guides/index.ts"]);
});

test("should keep a block whole when its only line with a slash at the end is an address", () => {
  // given
  const lines = ["```", "open https://museum.example/", "then: sort the tickets", "https://museum.example/", "```"];

  // when
  const innerParts = listInnerPartsOfTheTickets(lines);

  // then
  assert.deepEqual(listNamesWithLines(innerParts), [[undefined, 3, 7]]);
});

test("should keep each cell with its header and leave out an empty cell when a row goes on in the line below", () => {
  // given
  const lines = ["| Ticket | Price | Note |", "|---|---|---|", "| child | 4 | |", "| | in cash | |", "| adult | 9 | at the desk |"];

  // when
  const innerParts = listInnerPartsOfTheTickets(lines);

  // then
  assert.deepEqual(innerParts.map(({ cells }) => cells), [
    [{ columnName: "Ticket", text: "child" }, { columnName: "Price", text: "4 in cash" }],
    [{ columnName: "Ticket", text: "adult" }, { columnName: "Price", text: "9" }, { columnName: "Note", text: "at the desk" }],
  ]);
});

test("should load the enrichments file again when an inner part has cells and refuse a cell with no text", () => {
  // given
  const content = splitTheTickets(["| Ticket | Price |", "|---|---|", "| child | 4 |"]).convertToJson();

  // when
  const loadedFile = loadAgain(content);
  delete content.enrichments[0].items[0].items[0].text;

  // then
  assert.equal(findPiecesOfTheInternals(loadedFile, TICKETS_ID)[0].cells.length, 2);
  assert.throws(() => loadAgain(content), /the role "cell" lacks the field "text"/);
});

test("should keep a block whole when it holds commands and no folder tree", () => {
  // given
  const lines = ["```", "sell --ticket child", "sell --ticket adult", "```"];

  // when
  const innerParts = listInnerPartsOfTheTickets(lines);

  // then
  assert.deepEqual(listNamesWithLines(innerParts), [[undefined, 3, 6]]);
});

test("should take a section below with all its lines as 1 inner part", () => {
  // given
  const lines = ["A visitor buys a ticket at the desk.", "", "### Refunds", "", "The desk pays a ticket back.", "", "It needs the receipt."];

  // when
  const innerParts = listInnerPartsOfTheTickets(lines);

  // then
  assert.deepEqual(listNamesWithLines(innerParts), [[undefined, 3, 3], ["Refunds", 5, 9]]);
});

test("should keep the pieces of the file when the enrichments already state them", () => {
  // given
  const statedPieces = [{ text: "A visitor buys a ticket at the desk.", place: createPlace(3) }];
  const enrichments = new EnrichmentsFile();
  enrichments.addEnrichment(createPiecesOfTheInternals(TICKETS_ID, statedPieces));

  // when
  splitTheTickets(["A visitor buys a ticket at the desk.", "", "The desk pays a ticket back."], enrichments);

  // then
  assert.deepEqual(findPiecesOfTheInternals(enrichments, TICKETS_ID), statedPieces);
});

test("should give no pieces to an abstraction that is no heading", () => {
  // given
  const rule = createRule("design:/ticket-rule", "Tickets", 1, "a child pays 4 euros");
  const sourceLinesByPathMap = new Map([[DOCUMENT_SOURCE, ["## Tickets", "", "A child pays 4 euros."]]]);
  const enrichments = new EnrichmentsFile();

  // when
  addPiecesOfTheInternals(enrichments, createAbstractionsFile([rule]), sourceLinesByPathMap);

  // then
  assert.equal(findPiecesOfTheInternals(enrichments, rule.id), undefined);
});

test("should load the enrichments file again when its pieces have a text, a name and a place", () => {
  // given
  const content = splitTheTickets(["- **Day ticket:** opens the door for 1 day.", "- **Year ticket:** opens the door for 1 year."]).convertToJson();

  // when
  const loadedFile = loadAgain(content);

  // then
  assert.deepEqual(findPiecesOfTheInternals(loadedFile, TICKETS_ID).map(({ name }) => name), ["Day ticket", "Year ticket"]);
});

test("should give no inner part when the only row of a table holds no text", () => {
  assert.equal(listInnerPartsOfTheTickets(["|  |  |", "|---|---|"]), undefined);
});

const listNamesOfTheBlock = linesOfTheBlock => listInnerPartsOfTheTickets(["```", ...linesOfTheBlock, "```"]).map(({ name }) => name);

test("should name each line by its path when the branches of the tree are drawn with keyboard characters", () => {
  // given
  const lines = ["shop/", "|-- orders/", "|   |-- PlaceOrder.java", "|   `-- CancelOrder.java", "+-- carts/   holds the carts", "|   \\-- Cart.java", "`-- stock/ counts the lamps"];

  // when
  const names = listNamesOfTheBlock(lines);

  // then
  assert.deepEqual(names, ["shop/", "shop/orders/", "shop/orders/PlaceOrder.java", "shop/orders/CancelOrder.java", "shop/carts/", "shop/carts/Cart.java", "shop/stock/"]);
});

test("should keep a name of several words whole when 2 spaces or a hash end it", () => {
  // given
  const lines = ["Online shop/", "├── Order service/   places the orders", "│   └── Order form.java # checks the order", "└── Order archive/"];

  // when
  const names = listNamesOfTheBlock(lines);

  // then
  assert.deepEqual(names, ["Online shop/", "Online shop/Order service/", "Online shop/Order service/Order form.java", "Online shop/Order archive/"]);
});

test("should keep a block whole when its lines draw a box", () => {
  // given
  const boxes = [["┌──────┐", "│ Cart │", "├──────┤", "│ add  │", "└──────┘"], ["+------+", "| Cart |", "+------+", "| add  |", "+------+"]];

  // when
  const names = boxes.map(listNamesOfTheBlock);

  // then
  assert.deepEqual(names, [[undefined], [undefined]]);
});
