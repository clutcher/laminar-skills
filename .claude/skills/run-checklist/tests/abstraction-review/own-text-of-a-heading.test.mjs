import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { listStatementsOf, readTheMuseum } from "./museumFixture.mjs";
import { ASK_SCRIPTS_FOLDER, readShippedChecks } from "./planFixture.mjs";

const { createCallsOfTheStage, matchChecksToAbstractions } = await import("./handBuiltFilesFixture.mjs");

const MISLEADING_NAME = (await readShippedChecks()).find(check => check.id === "PF/misleadingName");

const LINES = Object.freeze([
  "# Lighthouse museum",
  "",
  "## Rooms",
  "",
  "The rooms stand around the tower.",
  "",
  "- **Cellar:** keeps the old lenses.",
  "- Each room closes at 6.",
  "",
  "## Appendix",
  "",
  "- **Map:** shows the way to the cellar.",
  "",
  "## Prices",
  "",
  "| Visitor | Price |",
  "|---|---|",
  "|  | 5 euros in winter |",
]);

test("should state the own text of a heading and no line of the items under it", () => {
  // when
  const { abstractionsFile } = readTheMuseum(LINES);

  // then
  assert.deepEqual(listStatementsOf(abstractionsFile, "document:/rooms"), ["The rooms stand around the tower.", "Each room closes at 6."]);
});

test("should not ask PF/misleadingName about a heading that has no text of its own", () => {
  // given
  const { abstractionsFile } = readTheMuseum(LINES);

  // when
  const { pairs, unsent } = matchChecksToAbstractions(abstractionsFile, [MISLEADING_NAME], []);

  // then
  assert.equal(pairs.some(pair => pair.target.ids[0] === "document:/appendix"), false);
  assert.equal(unsent.find(pair => pair.target.ids[0] === "document:/appendix").notCheckedReason.cause, "less than the check needs");
});

test("should tell the first question of PF/misleadingName that a name is a heading, and say nothing of it where the name is an item", () => {
  // given
  const { abstractionsFile } = readTheMuseum(LINES);
  const { pairs } = matchChecksToAbstractions(abstractionsFile, [MISLEADING_NAME], []);

  // when
  const calls = createCallsOfTheStage(pairs, () => undefined, 1);
  const findMessageAbout = name => calls.find(call => call.shownFields.name === name).message;

  // then
  assert.equal(findMessageAbout("Rooms"), "Is a heading: yes\nName: Rooms\nEnclosing abstraction: Lighthouse museum\n");
  assert.ok(!findMessageAbout("Cellar").includes("Is a heading"));
});

test("should state the cells of a row with no name as text of the heading, each with the name of its column", () => {
  // when
  const { abstractionsFile } = readTheMuseum(LINES);

  // then
  assert.deepEqual(listStatementsOf(abstractionsFile, "document:/prices"), ["Price: 5 euros in winter"]);
});

test("should state the rule under a heading once", () => {
  // when
  const { abstractionsFile } = readTheMuseum(LINES, { ruleTexts: ["Each room closes at 6."] });

  // then
  assert.deepEqual(listStatementsOf(abstractionsFile, "document:/rooms"), ["The rooms stand around the tower.", "Each room closes at 6."]);
});
