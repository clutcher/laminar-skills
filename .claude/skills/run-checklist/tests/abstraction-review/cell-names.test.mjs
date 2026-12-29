import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";

const { listNamedPieces } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/CellNames.mjs"));
const { createNameKeyOfAThing } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "../../abstractions/NameKeyCreation.mjs"));

const listNames = (cellText, knownNames = []) =>
  listNamedPieces({ text: cellText, line: 3 }, new Set(knownNames.map(createNameKeyOfAThing))).map(piece => piece.name.text);

test("should keep the whole cell as the name when a known name only starts it", () => {
  assert.deepEqual(listNames("customer delivery address", ["customer"]), ["customer delivery address"]);
  assert.deepEqual(listNames("order status history", ["order"]), ["order status history"]);
});

test("should cut a long cell to the known name when a joining word or a mark follows it", () => {
  assert.deepEqual(listNames("delivery address until it is sent", ["delivery address"]), ["delivery address"]);
  assert.deepEqual(listNames("cart (until it is paid)", ["cart"]), ["cart"]);
});

test("should keep the whole cell when a word after a known name says which thing is meant", () => {
  assert.deepEqual(["status of the order", "status of the parcel"].flatMap(cellText => listNames(cellText, ["status"])), ["status of the order", "status of the parcel"]);
});

test("should split a cell at an and between 2 known names", () => {
  assert.deepEqual(listNames("orders and payments", ["orders", "payments"]), ["orders", "payments"]);
});

test("should keep 1 thing when a side of an and is no known name", () => {
  assert.deepEqual(listNames("orders and payments", ["orders"]), ["orders and payments"]);
});

test("should name no thing when a cell says that there is none", () => {
  assert.deepEqual(["none", "Nothing.", "n/a"].flatMap(cellText => listNames(cellText)), []);
});
