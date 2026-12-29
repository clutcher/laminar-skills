import test from "node:test";
import assert from "node:assert/strict";
import { listStatementsOf, readTheMuseum } from "./museumFixture.mjs";

const createTableLines = header => ["# Lighthouse museum", "", "## Lamps", "", `| Lamp | ${header} |`, "|---|---|", "| Main lamp | a lens and a wick of wool |"];

test("should show the name of the column before the text of a cell", () => {
  // when
  const { abstractionsFile, failedSpans } = readTheMuseum(createTableLines("Spare parts"));

  // then
  assert.deepEqual(failedSpans, []);
  assert.deepEqual(listStatementsOf(abstractionsFile, "design:/main-lamp"), ["Spare parts: a lens and a wick of wool"]);
});

test("should show the text of a cell alone when its column has no name", () => {
  // when
  const { abstractionsFile } = readTheMuseum(createTableLines(""));

  // then
  assert.deepEqual(listStatementsOf(abstractionsFile, "design:/main-lamp"), ["a lens and a wick of wool"]);
});
