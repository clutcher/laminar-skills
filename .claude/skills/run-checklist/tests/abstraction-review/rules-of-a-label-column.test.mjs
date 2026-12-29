import test from "node:test";
import { listRecords } from "./abstractionsFixture.mjs";
import assert from "node:assert/strict";
import { createHoldsOf, createRulesOf, listTextsAskedBy, readTheStages, stateEachRule } from "./readStagesFixture.mjs";

const LINES = [
  "# Tea shop",
  "",
  "## Requirements",
  "",
  "| Requirement | Remark | Priority |",
  "|---|---|---|",
  "| Returns | a customer can return an order for 30 days | high |",
];

const NAME_AND_2_LABELS = createHoldsOf(["name", "label", "label"]);

test("should make a rule of a cell in its row when the cell stands in a column of labels", () => {
  // when
  const { abstractionsFile } = readTheStages(LINES, { EA1: NAME_AND_2_LABELS, EA4: createRulesOf(/30 days/), EA8: stateEachRule });

  // then
  const [rule] = listRecords(abstractionsFile).filter(({ decision }) => decision !== undefined);
  assert.deepEqual([rule.decision.text, rule.decision.cell.columnName], ["a customer can return an order for 30 days", "Remark"]);
  assert.equal(rule.enclosingAbstractionId, "design:/returns");
});

test("should ask the rule question about the long cells of a label column and never about a short label", () => {
  // when
  const { askedCalls } = readTheStages(LINES, { EA1: NAME_AND_2_LABELS });

  // then
  assert.deepEqual(listTextsAskedBy(askedCalls, "EA4"), ["Returns | Remark: a customer can return an order for 30 days"]);
});
