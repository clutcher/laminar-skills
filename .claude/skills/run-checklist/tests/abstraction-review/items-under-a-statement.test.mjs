import test from "node:test";
import assert from "node:assert/strict";
import { createStartsOf, listEntriesUnder, readTheStages } from "./readStagesFixture.mjs";

const PAGES_OF_THE_ORDER_SERVICE = ["- The order service handles these pages:", "  - Basket page: shows the basket", "  - Payment page: takes the payment"];

test("should leave a named item under an item with no name out of the entries of the heading when the heading has other entries", () => {
  // given
  const lines = ["# Tea shop", "", "## Services", "", ...PAGES_OF_THE_ORDER_SERVICE, "- Stock service: keeps the stock", "- Mail service: sends the mails"];

  // when
  const { abstractionsFile } = readTheStages(lines, { EA2: createStartsOf(["statement", "name", "name", "name", "name"]) });

  // then
  assert.deepEqual(listEntriesUnder(abstractionsFile, "Services"), ["Stock service", "Mail service"]);
});

test("should leave such an item out when the other entries of the heading stand in another list", () => {
  // given
  const lines = ["# Tea shop", "", "## Services", "", "- Stock service: keeps the stock", "", "The pages follow.", "", ...PAGES_OF_THE_ORDER_SERVICE];
  const createStarts = ({ shownFields: fields }) => ({ items: fields.items.map(({ number, text }) => ({ number, starts: text.endsWith("pages:") ? "statement" : "name" })) });

  // when
  const { abstractionsFile } = readTheStages(lines, { EA2: createStarts });

  // then
  assert.deepEqual(listEntriesUnder(abstractionsFile, "Services"), ["Stock service"]);
});

test("should keep the named items as entries of the heading when all of them stand under 1 item with no name", () => {
  // given
  const lines = ["# Tea shop", "", "## Pages", "", ...PAGES_OF_THE_ORDER_SERVICE];

  // when
  const { abstractionsFile } = readTheStages(lines, { EA2: createStartsOf(["statement", "name", "name"]) });

  // then
  assert.deepEqual(listEntriesUnder(abstractionsFile, "Pages"), ["Basket page", "Payment page"]);
});
