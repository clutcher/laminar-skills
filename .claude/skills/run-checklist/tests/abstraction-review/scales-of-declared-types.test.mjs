import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";
import { EXTRACT_SCRIPTS_FOLDER, SAMPLE_SOURCE, createAbstractionsOfTheReadings, createReading, createReadingAbstraction } from "./documentExtractFixture.mjs";
import { ABSTRACTIONS_FILE_STEP_PATH, REVIEW_DOCUMENT_SCRIPTS_FOLDER } from "./abstractionsFixture.mjs";
import { ASK_SCRIPTS_FOLDER } from "./askFixture.mjs";

const { readBlock } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "readers/ReaderRegistry.mjs"));
const { createBlockOfThePart, readStatedParts, PartForm } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "extract/StatedParts.mjs"));

const { writeAbstractionsWithTheirCoverage } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "AbstractionsWithTheirCoverage.mjs"));
const { readAbstractionsWithTheirCoverage } = await import(ABSTRACTIONS_FILE_STEP_PATH);
const { listAbstractionFields } = await import(path.join(ASK_SCRIPTS_FOLDER, "AbstractionFields.mjs"));

const TICKET_BLOCK = Object.freeze([
  "```java",
  "class Ticket {",
  "  void cancel() {",
  "    refund();",
  "  }",
  "}",
  "```",
]);

const SCHEMA_BLOCK = Object.freeze([
  "```graphql",
  "type Exhibit {",
  "  title: String",
  '  loans(since: String = "2020"): [Loan!]!',
  '  room: String @deprecated(reason: "moved")',
  "}",
  "enum Wing {",
  "  EAST",
  "}",
  "interface Loan {",
  "  id: ID!",
  "}",
  "```",
]);

function readTheBlocks(lines) {
  const { statedParts, visibleLines } = readStatedParts(SAMPLE_SOURCE, lines);
  return statedParts.filter(part => part.form === PartForm.FENCED_BLOCK).map(part => ({ ...readBlock(createBlockOfThePart(visibleLines, part)), origin: "block" }));
}

const listScales = lines => createAbstractionsOfTheReadings(lines, readTheBlocks(lines)).abstractionsFile.abstractions
  .filter(({ scale }) => scale !== undefined)
  .map(({ name, scale }) => `${name} ${scale}`);

test("should give a type in a block of code the scale class and its method the scale method", () => {
  // given
  const lines = ["# Museum", "", ...TICKET_BLOCK];

  // when
  const scales = listScales(lines);

  // then
  assert.deepEqual(scales, ["Ticket class", "cancel method"]);
});

test("should give each type of GraphQL the scale class, a field with arguments method and each other field variable", () => {
  // given
  const lines = ["# Museum", "", ...SCHEMA_BLOCK];

  // when
  const scales = listScales(lines);

  // then
  assert.deepEqual(scales, ["Exhibit class", "title variable", "loans method", "room variable", "Wing class", "Loan class", "id variable"]);
});

test("should keep the scale class when a type is declared in 2 blocks and named as a field elsewhere", () => {
  // given
  const lines = ["# Museum", "", ...SCHEMA_BLOCK, "", ...TICKET_BLOCK, "", ...TICKET_BLOCK, "", "```graphql", "type Visit {", "  ticket: Ticket", "}", "```"];

  // when
  const scales = listScales(lines);

  // then
  assert.equal(scales.filter(scale => scale.startsWith("Ticket ")).join(), "Ticket class");
});

test("should give a heading no scale when a block declares a type of its name", () => {
  // given
  const lines = ["# Museum", "", "## Ticket", "", ...TICKET_BLOCK];

  // when
  const scales = listScales(lines);

  // then
  assert.deepEqual(scales, ["cancel method"]);
});

test("should give no scale when a block is in a language that no reader knows or is a diagram", () => {
  // given
  const lines = ["# Museum", "", "```cobol", "CLASS-ID. Ticket.", "```", "", "```mermaid", "classDiagram", "  class Exhibit {", "    +lend()", "  }", "```"];

  // when
  const scales = listScales(lines);

  // then
  assert.deepEqual(scales, []);
});

const listFieldsOfTheName = (lines, name, sentenceReadings = []) => {
  const { abstractionsFile, enrichments } = createAbstractionsOfTheReadings(lines, [...readTheBlocks(lines), ...sentenceReadings]);
  const abstraction = abstractionsFile.abstractions.find(other => other.name === name);
  return listAbstractionFields({ ...abstractionsFile, enrichments }, abstraction.id);
};

test("should keep 1 list of the inner abstractions of a type that a document declares", () => {
  // given
  const lines = ["# Museum", "", "```graphql", "type Query {", "  exhibits(wing: String): [Exhibit]", "  wing: String", "}", "```"];

  // when
  const fields = listFieldsOfTheName(lines, "Query");

  // then
  assert.deepEqual(fields.innerAbstractions.map(({ name }) => name), ["exhibits", "wing"]);
  assert.deepEqual([fields.publicMethods, fields.publicFields], [[], []]);
});

test("should give no texts inside a method whose body in a block of code holds only an ellipsis", () => {
  const bodies = [
    ["```java", "class Ticket {", "  void cancel() {", "    // ...", "  }", "}", "```"],
    ["```typescript", "class Ticket {", "  cancel(): void { … }", "}", "```"],
    ["```python", "class Ticket:", "    def cancel(self):", "        ...", "```"],
  ];
  for (const body of bodies) {
    // when
    const { textsInside } = listFieldsOfTheName(["# Museum", "", ...body], "cancel");

    // then
    assert.deepEqual(textsInside, [], body.join("|"));
  }
});

test("should give the body in a block of code as the texts inside of a method that a sentence names first", () => {
  // given
  const lines = ["# Museum", "", "The `cancel` method gives the money back.", "", ...TICKET_BLOCK];
  const sentence = createReading([createReadingAbstraction("sentence", "cancel", 3, { internals: { text: lines[2], fromLine: 3 } })], { origin: "sentence" });

  // when
  const { textsInside, statements } = listFieldsOfTheName(lines, "cancel", [sentence]);

  // then
  assert.deepEqual(textsInside.map(({ text }) => text), ["void cancel() {", "refund(); }"]);
  assert.equal(statements[0].text, lines[2]);
});

test("should give the same texts inside a method from the file of the abstractions of a document", () => {
  // given
  const lines = ["# Museum", "", "The `cancel` method gives the money back.", "", ...TICKET_BLOCK];
  const sentence = createReading([createReadingAbstraction("sentence", "cancel", 3, { internals: { text: lines[2], fromLine: 3 } })], { origin: "sentence" });
  const { abstractionsFile, enrichments, coverage } = createAbstractionsOfTheReadings(lines, [...readTheBlocks(lines), sentence]);
  const folder = createTemporaryFolder("scales-of-declared-types-");
  fs.writeFileSync(path.join(folder, SAMPLE_SOURCE), `${lines.join("\n")}\n`);
  writeAbstractionsWithTheirCoverage(path.join(folder, "run"), { abstractionsFile: { ...abstractionsFile, sourceRoot: folder }, enrichments, coverage });

  // when
  const givenBack = readAbstractionsWithTheirCoverage(path.join(folder, "run", "abstractions.json"), folder);

  // then
  const { id } = abstractionsFile.abstractions.find(({ name }) => name === "cancel");
  const listTextsInside = file => listAbstractionFields(file, id).textsInside.map(({ text }) => text);
  assert.deepEqual(listTextsInside({ ...givenBack.abstractionsFile, enrichments: givenBack.enrichments }), ["void cancel() {", "refund(); }"]);
});

test("should keep 2 lists of a class that a list of folders names when its methods are named in code", () => {
  // given
  const createThing = (id, name, source, more) => {
    const namePlace = { source, heading: "", fromLine: 1, toLine: 1 };
    return { id, name, namePlace, places: [namePlace], ...more };
  };
  const file = createThing("design:/tickets", "tickets", "folders.txt", { scale: "class" });
  const method = createThing("design:/tickets/cancel", "cancel", "tickets.py", { scale: "method", enclosingAbstractionId: file.id });
  const sources = [{ path: "folders.txt", lineCount: 1 }, { path: "tickets.py", lineCount: 1 }];
  const enrichments = createAbstractionsOfTheReadings(["# Museum"], []).enrichments;

  // when
  const fields = listAbstractionFields({ sources, abstractions: [file, method], changes: [], relations: [], enrichments }, file.id);

  // then
  assert.deepEqual(fields.publicMethods.map(({ name }) => name), ["cancel"]);
});
