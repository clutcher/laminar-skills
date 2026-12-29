import test from "node:test";
import { listRecords } from "./abstractionsFixture.mjs";
import assert from "node:assert/strict";
import { createRulesOf, createStartsOf, listEntriesUnder, listRulesOf, listTextsAskedBy, readTheStages, stateEachRule } from "./readStagesFixture.mjs";

const REFUSES_A_LARGE_CART = "Refuse the order when the cart holds more than 100 items";

const READS_THE_STOCK_ROW = "Read the stock row of each product";

const LINES = ["# Tea shop", "", "## Place an order", "", `1. ${REFUSES_A_LARGE_CART}`, `2. ${READS_THE_STOCK_ROW}`, "3. Order service"];

const NAMES_ONLY = createStartsOf(["name", "name", "name"]);

test("should read the rule of an item when the whole item is a name", () => {
  // when
  const { abstractionsFile } = readTheStages(LINES, { EA2: NAMES_ONLY, EA4: createRulesOf(/more than 100/), EA8: stateEachRule });

  // then
  assert.deepEqual(listRulesOf(abstractionsFile), [REFUSES_A_LARGE_CART]);
  assert.deepEqual(listEntriesUnder(abstractionsFile, "Place an order"), [REFUSES_A_LARGE_CART, READS_THE_STOCK_ROW, "Order service"]);
});

test("should ask for the rules of a whole item and leave a bare name of 2 words out", () => {
  // when
  const { askedCalls } = readTheStages(LINES, { EA2: NAMES_ONLY });

  // then
  assert.deepEqual(listTextsAskedBy(askedCalls, "EA4"), [REFUSES_A_LARGE_CART, READS_THE_STOCK_ROW]);
});

test("should make no statement of an item out of its own name", () => {
  // given
  const sayWhatItDoes = ({ shownFields: fields }) => ({ statements: [{ sentence: 2, name: fields.names.find(({ name }) => name === READS_THE_STOCK_ROW).number, says: "does" }] });

  // when
  const { abstractionsFile } = readTheStages(LINES, { EA2: NAMES_ONLY, EA6: sayWhatItDoes });

  // then
  const item = listRecords(abstractionsFile).find(({ name }) => name === READS_THE_STOCK_ROW);
  assert.deepEqual([item.visiblePart, item.internals], [undefined, undefined]);
});
