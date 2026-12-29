import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { REVIEW_SCRIPTS_FOLDER } from "./documentsFixture.mjs";

const { findNameOfTheText } = await import(path.join(REVIEW_SCRIPTS_FOLDER, "document/NameOfTheText.mjs"));

test("should take the title of the request before the heading of the text", () => {
  // given
  const text = "# Stock\n\nCounts the books.";

  // when
  const name = findNameOfTheText(text, " Stock  Keeper ");

  // then
  assert.equal(name, "Stock Keeper");
});

test("should take the heading of the text", () => {
  // given
  const text = "Some words first.\n\n## Stock Keeper\n\nCounts the books.";

  // when
  const name = findNameOfTheText(text);

  // then
  assert.equal(name, "Stock Keeper");
});

test("should take a label at the start when 3 words follow it", () => {
  // given
  const texts = ["Stock Keeper: counts the books", "**Stock Keeper** counts the books", "Stock Keeper: counts books"];

  // when
  const names = texts.map(text => findNameOfTheText(text));

  // then
  assert.deepEqual(names, ["Stock Keeper", "Stock Keeper", ""]);
});

test("should take a short first line that stands alone", () => {
  // given
  const text = "Stock Keeper\n\nCounts the books and sends the reminder mails.";

  // when
  const name = findNameOfTheText(text);

  // then
  assert.equal(name, "Stock Keeper");
});

test("should find no name in 1 sentence", () => {
  // given
  const text = "Stock Keeper counts the books and sends the reminder mails";

  // when
  const name = findNameOfTheText(text);

  // then
  assert.equal(name, "");
});
