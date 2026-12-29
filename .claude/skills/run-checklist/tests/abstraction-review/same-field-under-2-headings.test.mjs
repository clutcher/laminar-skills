import test from "node:test";
import assert from "node:assert/strict";
import { listStatementsOf, readTheMuseum } from "./museumFixture.mjs";
import { listPairsThatArePossiblyTheSame } from "../../../../../plugins/laminar/skills/review/scripts/enrichments/declarations/PossiblyTheSame.mjs";

const LAMP_NUMBER_SENTENCE = "The number of the lamps stands on a brass plate.";

const createLines = nameHeader => [
  "# Lighthouse museum",
  "",
  "## Tickets",
  "",
  `| ${nameHeader} | Description |`,
  "|---|---|",
  "| Number | counts the visitors |",
  "",
  "## Lamps",
  "",
  `| ${nameHeader} | Description |`,
  "|---|---|",
  "| Number | names the lamp |",
  "",
  "## Notes",
  "",
  LAMP_NUMBER_SENTENCE,
  "",
  "The guide reads the number.",
];

const listIdsOfTheName = (abstractionsFile, name) => abstractionsFile.abstractions.filter(abstraction => abstraction.name === name).map(abstraction => abstraction.id);

const GUIDE_READS_THE_NUMBER = { names: [["guide", 19], ["number", 19]], relations: [{ sentence: "The guide reads the number.", from: "guide", relation: "reads", to: "number" }] };

test("should keep 2 fields of 1 name apart and list them as names that may be 1 thing", () => {
  // when
  const { abstractionsFile, enrichments, found } = readTheMuseum(createLines("Field"));

  // then
  assert.deepEqual(listIdsOfTheName(abstractionsFile, "Number"), ["design:/number", "design:/number~2"]);
  assert.deepEqual(listPairsThatArePossiblyTheSame(enrichments).map(pair => pair.ids), [["design:/number", "design:/number~2"]]);
  assert.match(found, /Number \(line 7\) and Number \(line 13\): 1 name stands in the tables or lists of 2 headings/);
});

test("should give a sentence to the field whose heading it names", () => {
  // given
  const statements = [{ sentence: LAMP_NUMBER_SENTENCE, name: "number", says: "does" }];

  // when
  const { abstractionsFile } = readTheMuseum(createLines("Field"), { names: [["number", 17]], statements });

  // then
  assert.deepEqual(listStatementsOf(abstractionsFile, "design:/number"), ["Description: counts the visitors"]);
  assert.deepEqual(listStatementsOf(abstractionsFile, "design:/number~2"), ["Description: names the lamp", LAMP_NUMBER_SENTENCE]);
});

test("should list a sentence as not clear when it names the heading of neither field", () => {
  // when
  const { found } = readTheMuseum(createLines("Field"), GUIDE_READS_THE_NUMBER);

  // then
  assert.match(found, /NOT CLEAR WHICH ONE\nnumber \(line 19\)/);
});

test("should join 2 rows of 1 name when they are no fields and a relation names the thing", () => {
  // when
  const { abstractionsFile } = readTheMuseum(createLines("Service"), GUIDE_READS_THE_NUMBER);

  // then
  assert.deepEqual(listIdsOfTheName(abstractionsFile, "Number"), ["design:/number"]);
});
