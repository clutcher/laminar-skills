import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";
import { createHeading } from "./joinFixture.mjs";

const { readBlock } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "readers/ReaderRegistry.mjs"));
const { addStatesToTheirClosedSets } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "StatesOfAClosedSet.mjs"));
const { joinThings } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "join/ThingJoin.mjs"));
const { listPossiblePairs } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "join/PossiblePairs.mjs"));

const HEADINGS = [createHeading("document:/", "Cheese shop", 1)];

const VALUE_REASON = "value of a closed set";

const readLines = (formWord, lines, firstLine = 2) => readBlock({ formWord, lines, firstLine });

const listValues = ({ abstractions }) => abstractions.filter(({ reason }) => reason === VALUE_REASON).map(({ name }) => name.text);

for (const [form, formWord, lines, expectedValues] of [
  ["a GraphQL enum", "graphql", ["enum Ripeness {", "  YOUNG", "  OLD", "}"], ["YOUNG", "OLD"]],
  ["a SQL enum", "sql", ["CREATE TYPE ripeness AS ENUM ('young', 'old');"], ["young", "old"]],
  ["a check of a SQL column", "sql", ["CREATE TABLE cheese (", "  ripeness TEXT CHECK (ripeness IN ('young', 'old'))", ");"], ["young", "old"]],
  ["a class diagram", "mermaid", ["classDiagram", "class Ripeness {", "<<enumeration>>", "YOUNG", "OLD", "}"], ["YOUNG", "OLD"]],
  ["a Java enum", "java", ["enum Ripeness {", "  YOUNG(\"y\"),", "  OLD;", "  private final String code;", "}"], ["YOUNG", "OLD"]],
  ["a Python enum", "python", ["class Ripeness(Enum):", "    YOUNG = 1", "    OLD = 2"], ["YOUNG", "OLD"]],
]) {
  test(`should make an inner abstraction of each value when the set is ${form}`, () => {
    // when
    const reading = readLines(formWord, lines);

    // then
    assert.deepEqual(listValues(reading), expectedValues);
  });
}

test("should make no value of the words that a check rules out", () => {
  // when
  const reading = readLines("sql", ["CREATE TABLE cheese (", "  ripeness TEXT CHECK (ripeness NOT IN ('rotten'))", ");"]);

  // then
  assert.deepEqual(listValues(reading), []);
});

test("should take the description of a GraphQL value as its visible part and keep the value as a limit of the set", () => {
  // when
  const reading = readLines("graphql", ["enum Ripeness {", "  \"less than 3 months\"", "  YOUNG", "}"]);

  // then
  assert.equal(reading.abstractions.find(({ name }) => name.text === "YOUNG").visiblePart.text, "less than 3 months");
  assert.deepEqual(reading.abstractions.find(({ name }) => name.text === "Ripeness").limits.map(({ text }) => text), ["YOUNG"]);
  assert.deepEqual(reading.unread, []);
});

test("should keep a value apart from a box of the same name and list the 2 as a possible pair", () => {
  // given
  const readings = [readLines("graphql", ["enum Origin {", "  FARM", "}"]), readLines("mermaid", ["flowchart LR", "Farm --> Shop"], 8)];

  // when
  const { things } = joinThings(readings, HEADINGS);

  // then
  const farms = things.filter(({ name }) => name.toLowerCase() === "farm");
  assert.equal(farms.length, 2);
  assert.deepEqual(listPossiblePairs(things, []).map(({ refs }) => refs), [farms.map(({ ref }) => ref)]);
});

test("should join the states of a diagram with the values of the only set that holds them all", () => {
  // given
  const readings = [readLines("graphql", ["enum OrderStatus {", "  OPEN", "  PAID", "}"]), readLines("mermaid", ["stateDiagram-v2", "OPEN --> PAID : the bank confirms"], 8)];

  // when
  const { things } = joinThings(addStatesToTheirClosedSets(readings), HEADINGS);

  // then
  const openThings = things.filter(({ name }) => name === "OPEN");
  assert.deepEqual(openThings.map(({ limits }) => limits.map(({ text }) => text)), [["the bank confirms"]]);
});

test("should leave the states apart when 1 of them is no value of the set", () => {
  // given
  const readings = [readLines("graphql", ["enum OrderStatus {", "  OPEN", "  PAID", "}"]), readLines("mermaid", ["stateDiagram-v2", "OPEN --> LOST"], 8)];

  // when
  const { things } = joinThings(addStatesToTheirClosedSets(readings), HEADINGS);

  // then
  assert.equal(things.filter(({ name }) => name === "OPEN").length, 2);
});

const STATE_DIAGRAM = ["stateDiagram-v2", "OPEN --> PAID : the bank confirms"];

const SCHEMA_WITH_A_STATE = ["definitions:", "  Order:", "    type: object", "    properties:", "      state: { type: string, enum: [OPEN, PAID] }"];

const SQL_COLUMN_WITH_A_CHECK = ["CREATE TABLE orders (", "  state TEXT CHECK (state IN ('OPEN', 'PAID'))", ");"];

for (const [form, formWord, lines] of [["a field of a REST schema", "yaml", SCHEMA_WITH_A_STATE], ["a column of a table", "sql", SQL_COLUMN_WITH_A_CHECK]]) {
  test(`should join the states of a diagram with the set when the set is ${form}`, () => {
    // given
    const readings = [readLines(formWord, lines), readLines("mermaid", STATE_DIAGRAM, 12)];

    // when
    const { things } = joinThings(addStatesToTheirClosedSets(readings), HEADINGS);

    // then
    const openThings = things.filter(({ name }) => name === "OPEN");
    assert.deepEqual(openThings.map(({ limits }) => limits.map(({ text }) => text)), [["the bank confirms"]]);
    assert.equal(things.filter(({ name }) => name === "state").length, 1);
  });
}

test("should leave the states apart when 2 types each hold a set with all of them", () => {
  // given
  const schemaOfTwoTypes = [...SCHEMA_WITH_A_STATE, "  Invoice:", "    type: object", "    properties:", "      state: { type: string, enum: [OPEN, PAID] }"];
  const readings = [readLines("yaml", schemaOfTwoTypes), readLines("mermaid", STATE_DIAGRAM, 14)];

  // when
  const { things } = joinThings(addStatesToTheirClosedSets(readings), HEADINGS);

  // then
  assert.equal(things.filter(({ name }) => name === "OPEN").length, 3);
});
