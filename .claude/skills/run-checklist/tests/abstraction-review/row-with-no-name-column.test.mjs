import test from "node:test";
import assert from "node:assert/strict";
import { createHoldsOf, createRulesOf, listRulesOf, listTextsAskedBy, readTheStages, stateEachRule } from "./readStagesFixture.mjs";

const createLines = (header, row) => ["# Tea shop", "", "## Requirements", "", `| ${header.join(" | ")} |`, `|${"---|".repeat(header.length)}`, `| ${row.join(" | ")} |`];

const RETURN_FOR_30_DAYS = "A customer can return an order for 30 days";

const REQUIREMENT_LINES = createLines(["Id", "Requirement", "Priority"], ["R1", RETURN_FOR_30_DAYS, "high"]);

const NO_NAME = createHoldsOf(["label", "text", "label"]);

test("should show the header of each cell when no column of the table holds names", () => {
  // when
  const { askedCalls } = readTheStages(REQUIREMENT_LINES, { EA1: NO_NAME });

  // then
  assert.deepEqual(listTextsAskedBy(askedCalls, "EA4"), [`Id: R1 | Requirement: ${RETURN_FOR_30_DAYS} | Priority: high`]);
});

test("should keep only the cell in words as the rule when the other cells of the row are short labels", () => {
  // when
  const { abstractionsFile } = readTheStages(REQUIREMENT_LINES, { EA1: NO_NAME, EA4: createRulesOf(/30 days/), EA8: stateEachRule });

  // then
  assert.deepEqual(listRulesOf(abstractionsFile), [RETURN_FOR_30_DAYS]);
});

test("should keep the whole row as the rule when 2 of its cells say it together", () => {
  // given
  const lines = createLines(["When", "Then"], ["the cart holds more than 100 items", "the order is refused"]);

  // when
  const { abstractionsFile } = readTheStages(lines, { EA1: createHoldsOf(["text", "text"]), EA4: createRulesOf(/100 items/), EA8: stateEachRule });

  // then
  assert.deepEqual(listRulesOf(abstractionsFile), ["the cart holds more than 100 items | the order is refused"]);
});
