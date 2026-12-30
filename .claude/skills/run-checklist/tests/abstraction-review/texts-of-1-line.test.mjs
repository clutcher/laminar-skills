import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createAbstraction, createAbstractionsFile, createPlace, createRelation, createStatedText, DOCUMENT_SOURCE, MARKS_OF_A_HEADING, withTheEnrichments } from "./abstractionsFixture.mjs";
import { ASK_SCRIPTS_FOLDER } from "./planFixture.mjs";
import { createTextOnTheHeading } from "../../../../../plugins/laminar/skills/review/scripts/enrichments/declarations/TextOnTheHeading.mjs";

const { listAbstractionFields } = await import("./handBuiltFilesFixture.mjs");

const PAYMENT_ID = "document:/payment";

const createCell = (columnName, text) => ({ ...createStatedText(text, createPlace(2, 2, "Payment")), cell: { columnName } });

const createPayment = overrides => createAbstraction({ id: PAYMENT_ID, name: "Payment", namePlace: createPlace(1, 1, "Payment"), places: [createPlace(1, 1, "Payment")], ...MARKS_OF_A_HEADING, ...overrides });

const createFileOfThePayment = (abstractions, textsOnTheHeading = []) =>
  withTheEnrichments(createAbstractionsFile(abstractions), createTextOnTheHeading(PAYMENT_ID, textsOnTheHeading));

const createStep = (limits, name = "Pay the order") => createAbstraction({ id: "design:/pay-the-order", name, namePlace: createPlace(2, 2, "Payment"), places: [createPlace(2, 2, "Payment")], limits });

const listTextsInThePayment = (abstractionsFile, sourceLines) => listAbstractionFields({ ...abstractionsFile, sourceTextByPathMap: new Map([[DOCUMENT_SOURCE, sourceLines]]) }, PAYMENT_ID).textsInside.map(({ text }) => text);

test("should show both cells of a row when they hold the same text", () => {
  // given
  const cells = [createCell("When it works", "The customer sees a receipt."), createCell("When it fails", "The customer sees a receipt.")];

  // when
  const texts = listTextsInThePayment(createFileOfThePayment([createPayment(), createStep(cells)]), ["# Payment", "| Pay the order | The customer sees a receipt. | The customer sees a receipt. |"]);

  // then
  assert.equal(texts.length, 2);
  assert.match(texts[0], /When it works/);
  assert.match(texts[1], /When it fails/);
});

test("should show a text once when 2 abstractions state it at 1 place outside a table", () => {
  // given
  const statement = createStatedText("The customer sees a receipt.", createPlace(2, 2, "Payment"));

  // when
  const texts = listTextsInThePayment(createFileOfThePayment([createPayment(), { ...createStep([]), visiblePart: statement }], [statement]), ["# Payment", "The customer sees a receipt."]);

  // then
  assert.equal(texts.length, 1);
});

test("should keep the order of the sentences when 1 source line holds several", () => {
  // given
  const sentences = ["The shop asks the bank.", "The bank refuses the card.", "The customer sees a receipt."];
  const ownText = [sentences[2], sentences[0], sentences[1]].map(sentence => createStatedText(sentence, createPlace(2, 2, "Payment")));

  // when
  const texts = listTextsInThePayment(createFileOfThePayment([createPayment()], ownText), ["# Payment", sentences.join(" ")]);

  // then
  assert.deepEqual(texts, sentences);
});

test("should keep the order of the calls when 1 source line states several", () => {
  // given
  const service = createAbstraction({ id: "design:/order-service", name: "Order Service" });
  const targets = ["Bank", "Stock"].map(name => createAbstraction({ id: `design:/${name.toLowerCase()}`, name }));
  const relations = [["design:/stock", "then takes the items"], ["design:/bank", "asks for the money"]].map(([toId, text]) => createRelation({ toId, text, place: createPlace(2) }));
  const sourceTextByPathMap = new Map([[DOCUMENT_SOURCE, ["# Orders", "The Order Service asks for the money, then takes the items."]]]);

  // when
  const { calls } = listAbstractionFields({ ...createAbstractionsFile([service, ...targets], relations), sourceTextByPathMap }, service.id);

  // then
  assert.deepEqual(calls.map(({ to }) => to), ["Bank", "Stock"]);
});

test("should not show a text that says nothing when it stands in a column with no header", () => {
  // given
  const texts = [{ ...createStatedText("Cashier", createPlace(2, 2, "Payment")), saysNothingOfTheName: true }, createStatedText("refuses a torn note", createPlace(2, 2, "Payment"))];

  // when
  const shownTexts = listTextsInThePayment(createFileOfThePayment([createPayment(), createStep(texts)]), ["# Payment", "| Pay the order | Cashier | refuses a torn note |"]);

  // then
  assert.deepEqual(shownTexts, ["Pay the order | refuses a torn note"]);
});
