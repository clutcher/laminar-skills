import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { REVIEW_DOCUMENT_SCRIPTS_FOLDER } from "./abstractionsFixture.mjs";

const { createEndpointKey, differOnlyByAPrefix, listEndpointNames } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "extract/EndpointName.mjs"));
const { createTable, readNameCell } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "extract/text/TextBlocks.mjs"));

for (const [text, expectedNames] of [
  ["POST /orders, at most 25", ["POST /orders"]],
  ["calls `GET /orders/{id}?full=true`.", ["GET /orders/{id}"]],
  ["GET, PUT /milk", ["GET /milk", "PUT /milk"]],
  ["Get /orders from the shelf", []],
  ["see https://shop.example/orders", []],
]) {
  test(`should find ${expectedNames.length} endpoints in "${text}"`, () => {
    // when
    const names = listEndpointNames(text);

    // then
    assert.deepEqual(names, expectedNames);
  });
}

test("should give 1 key to 2 paths that differ only in the name of a parameter", () => {
  // when
  const keys = ["GET /orders/{id}", "GET /orders/{orderId}", "GET /orders/:id"].map(createEndpointKey);

  // then
  assert.equal(new Set(keys).size, 1);
});

test("should give 2 keys to 2 paths that differ in a word", () => {
  // when
  const keys = ["GET /orderItems", "GET /order-items"].map(createEndpointKey);

  // then
  assert.equal(new Set(keys).size, 2);
});

for (const [left, right, expected] of [
  ["GET /orders", "GET /v1/orders", true],
  ["GET /orders", "POST /v1/orders", false],
  ["GET /lines", "GET /orders/{id}/lines", false],
  ["GET /orders", "GET /backorders", false],
]) {
  test(`should ${expected ? "" : "not "}see ${left} and ${right} as 1 path with a prefix`, () => {
    // when
    const isAPrefix = differOnlyByAPrefix(left, right);

    // then
    assert.equal(isAPrefix, expected);
  });
}

test("should name a row by its method and its path when they stand in 2 cells", () => {
  // given
  const sourceLines = ["| Method | Path | Use |", "| POST | `/orders` | places an order |"];
  const [headerPart, rowPart] = [1, 2].map(line => ({ place: { fromLine: line, toLine: line } }));

  // when
  const table = createTable(sourceLines, [rowPart], headerPart);

  // then
  assert.deepEqual(readNameCell(table.rows[0].cells[0]).names, ["POST /orders"]);
});
