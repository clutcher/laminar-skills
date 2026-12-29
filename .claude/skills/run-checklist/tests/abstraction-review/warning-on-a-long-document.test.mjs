import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { runTheReview } from "./commandLineFixture.mjs";
import { ASK_SCRIPTS_FOLDER } from "./planFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";

const { MAXIMUM_CALLS_OF_A_STAGE, STARTING_CALLS_OF_A_STAGE_FOR_A_STATED_PART } = await import(path.join(ASK_SCRIPTS_FOLDER, "CostPlan.mjs"));

const MOST_PARTS_WITHOUT_A_WARNING = Math.floor(MAXIMUM_CALLS_OF_A_STAGE / STARTING_CALLS_OF_A_STAGE_FOR_A_STATED_PART);

const TITLE_LINES = ["# Shop", ""];

const createDocumentOfTheParts = partCount => [...TITLE_LINES, ...Array.from({ length: partCount - 1 }, (_, index) => `- **Step ${index + 1}:** writes order ${index + 1}.`)].join("\n");

async function outlineTheParts(partCount) {
  const sourcePath = path.join(createTemporaryFolder("long-document-"), "design.md");
  fs.writeFileSync(sourcePath, createDocumentOfTheParts(partCount));
  const { lines } = await runTheReview(["extract", "--by-failure", "--document", sourcePath, "--run", path.join(createTemporaryFolder("long-document-run-"), "run")], path.dirname(sourcePath));
  return lines.join("\n").split("\n");
}

const findWarning = lines => lines.find(line => line.startsWith("warning: "));

test("should warn before the first paid call and name the option for a part when the document is long", async () => {
  // when
  const lines = await outlineTheParts(MOST_PARTS_WITHOUT_A_WARNING + 1);

  // then
  const warning = findWarning(lines);
  assert.ok(warning?.includes(`${MOST_PARTS_WITHOUT_A_WARNING + 1} stated parts`), lines.join("\n"));
  assert.ok(warning.includes(`at most ${MAXIMUM_CALLS_OF_A_STAGE} calls`), warning);
  assert.ok(warning.includes("workflows, 1 after the other"), warning);
});

test("should print no warning when the document is short enough", async () => {
  assert.equal(findWarning(await outlineTheParts(MOST_PARTS_WITHOUT_A_WARNING)), undefined);
});
