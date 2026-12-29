import test from "node:test";
import assert from "node:assert/strict";
import { createRulesOf, listEntriesUnder, listRulesOf, readTheStages, stateEachRule } from "./readStagesFixture.mjs";

const createSection = (heading, items) => ["", `## ${heading}`, "", ...items.map(item => `- ${item}`)];

const nameEachItem = ({ shownFields: fields }) => ({ items: fields.items.map(({ number }) => ({ number, starts: "name" })) });

test("should read a set of names as labels when it returns under several headings", () => {
  // given
  const lines = [
    "# Tea shop",
    ...createSection("Order service", ["**Purpose:** keeps the orders", "**Timeout:** 30 seconds"]),
    ...createSection("Stock service", ["**Timeout:** 10 seconds", "**Purpose:** keeps the stock"]),
  ];

  // when
  const { abstractionsFile } = readTheStages(lines, { EA2: nameEachItem, EA4: createRulesOf(/Timeout/), EA8: stateEachRule });

  // then
  assert.deepEqual([listEntriesUnder(abstractionsFile, "Order service"), listEntriesUnder(abstractionsFile, "Stock service")], [[], []]);
  assert.deepEqual(listRulesOf(abstractionsFile), ["**Timeout:** 30 seconds", "**Timeout:** 10 seconds"]);
});

test("should keep the names of a set when another heading has only some of them", () => {
  // given
  const lines = ["# Tea shop", ...createSection("Order", ["Number: counts the order", "Status: says how far it is"]), ...createSection("Invoice", ["Number: counts the invoice", "Total: the sum"])];

  // when
  const { abstractionsFile } = readTheStages(lines, { EA2: nameEachItem });

  // then
  assert.deepEqual(listEntriesUnder(abstractionsFile, "Order"), ["Number", "Status"]);
});

test("should keep the names of a set that returns when the text names each of them outside the lists too", () => {
  // given
  const services = ["Order service: keeps the orders", "Stock service: keeps the stock"];
  const lines = ["# Tea shop", "", "The order service asks the stock service.", ...createSection("Services", services), ...createSection("First release", services)];
  const nameTheServices = () => ({ names: [{ sentence: 1, name: "order service" }, { sentence: 1, name: "stock service" }] });

  // when
  const { abstractionsFile } = readTheStages(lines, { EA2: nameEachItem, EA3: nameTheServices });

  // then
  assert.deepEqual(listEntriesUnder(abstractionsFile, "Services"), ["Order service", "Stock service"]);
});
