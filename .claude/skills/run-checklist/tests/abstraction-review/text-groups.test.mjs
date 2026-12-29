import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";
import { CHEESE_SHOP_LINES, createGroupsOfTheLines } from "./textFixture.mjs";

const { formatShownSentence, listSentencesOfTheGroup } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextGroups.mjs"));
const { splitIntoSentences } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "../../abstractions/text-forms/SentenceSplitting.mjs"));

test("should give 1 group with its heading path, its lists and its tables when the section is short", () => {
  // given
  const lines = CHEESE_SHOP_LINES;

  // when
  const groups = createGroupsOfTheLines(lines);

  // then
  assert.equal(groups.length, 1);
  const [group] = groups;
  assert.deepEqual([group.fromLine, group.toLine, group.headingPath], [5, 15, "Orders"]);
  assert.deepEqual(group.headings, [{ text: "Orders", fromLine: 3, toLine: 3 }]);
  assert.deepEqual(group.lists[0].items.map(item => [item.name, item.level]), [["Pick list", 1], ["Label printer", 2], ["Prints the list every morning.", 1]]);
  assert.deepEqual(group.tables[0].columns, ["Service", "Owns"]);
  assert.deepEqual(group.tables[0].rows.map(row => [row.fromLine, row.toLine]), [[14, 15]]);
});

test("should cut sentences after an end mark and keep their lines when no abbreviation or code span holds the mark", () => {
  // given
  const lines = [
    { text: "The shop sells cheese, e.g. Gouda. It calls `pay. Now` and", line: 4 },
    { text: "waits. 2 days later it closes.", line: 5 },
  ];

  // when
  const sentences = splitIntoSentences(lines);

  // then
  assert.deepEqual(sentences, [
    { text: "The shop sells cheese, e.g. Gouda.", fromLine: 4, toLine: 4 },
    { text: "It calls `pay. Now` and waits.", fromLine: 4, toLine: 5 },
    { text: "2 days later it closes.", fromLine: 5, toLine: 5 },
  ]);
});

test("should show an item after its name and leave the table cells out when the columns are not known", () => {
  // given
  const [group] = createGroupsOfTheLines(CHEESE_SHOP_LINES);

  // when
  const sentences = listSentencesOfTheGroup(group).map(formatShownSentence);

  // then
  assert.deepEqual(sentences, [
    "The Order service takes an order, e.g. Gouda.",
    "It writes the pick list.",
    "Pick list: the cheeses of 1 order",
    "Label printer: prints 1 label",
    "Prints the list every morning.",
  ]);
});

test("should add the cells of a text column after the name of the row and an arrow of the group", () => {
  // given
  const [group] = createGroupsOfTheLines(CHEESE_SHOP_LINES);
  const columnsByTableLineMap = new Map([[12, { nameColumn: 0, textColumns: [1], limitColumns: [] }]]);
  const arrows = [{ text: "saves the order", shownName: "Cart -> Ledger", fromLine: 11, toLine: 11 }];

  // when
  const sentences = listSentencesOfTheGroup(group, { arrows, columnsByTableLineMap }).map(formatShownSentence);

  // then
  assert.deepEqual(sentences.slice(-2), ["Cart -> Ledger: saves the order", "Order service | Owns: orders carts"]);
});

test("should show a limit cell after the name of its row and its header, and leave a label cell out", () => {
  // given
  const lines = ["## Baskets", "", "| Thing | Longest stay | Ticket |", "|---|---|---|", "| Basket | 30 days | 12 |"];
  const [group] = createGroupsOfTheLines(lines);
  const columnsByTableLineMap = new Map([[group.tables[0].fromLine, { nameColumn: 0, textColumns: [], limitColumns: [1], labelColumns: [2] }]]);

  // when
  const sentences = listSentencesOfTheGroup(group, { columnsByTableLineMap });

  // then
  assert.deepEqual(sentences.map(formatShownSentence), ["Basket | Longest stay: 30 days"]);
});

test("should cut a list longer than a group at its top items and keep 1 structure line for its pieces", () => {
  // given
  const cheeses = Array.from({ length: 90 }, (_, index) => `- Cheese ${index + 1}`);
  const lines = ["## Stock", "", "First.", "", ...cheeses, "", "Last."];

  // when
  const groups = createGroupsOfTheLines(lines);

  // then
  const lists = groups.flatMap(group => group.lists);
  assert.deepEqual(lists.map(list => [list.fromLine, list.toLine, list.structureLine]), [[5, 84, 5], [85, 94, 5]]);
  assert.equal(lists.flatMap(list => list.items).length, 90);
});

test("should cut a table longer than a group at its rows and give each piece the header row", () => {
  // given
  const rows = Array.from({ length: 90 }, (_, index) => `| Cheese ${index + 1} | 1 wheel |`);
  const lines = ["## Stock", "", "| Cheese | Weight |", "|---|---|", ...rows];

  // when
  const tables = createGroupsOfTheLines(lines).flatMap(group => group.tables);

  // then
  assert.deepEqual(tables.map(table => [table.columns, table.headerLine, table.rows.length]), [[["Cheese", "Weight"], 3, 80], [["Cheese", "Weight"], 3, 10]]);
});

test("should join neighboring sections into 1 group when they are short, also a section that holds only a block", () => {
  // given
  const lines = ["## Orders", "", "An order is paid.", "", "## Diagram", "", "```mermaid", "flowchart LR", "```"];

  // when
  const groups = createGroupsOfTheLines(lines);

  // then
  assert.deepEqual(groups.map(group => [group.fromLine, group.toLine, group.headingPath]), [[3, 9, "Orders"]]);
});
