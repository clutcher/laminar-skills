import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";

const { readBlock } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "readers/ReaderRegistry.mjs"));

const readMermaid = lines => readBlock({ formWord: "mermaid", lines: ["sequenceDiagram", ...lines], firstLine: 1 });

test("should put the text of each loop and choice around a nested message from the outermost inwards", () => {
  // when
  const reading = readMermaid(["loop each order", "alt in stock", "A->>B: pick", "else sold out", "A->>B: cancel", "end", "end", "A->>B: close"]);

  // then
  assert.deepEqual(reading.relations.map(({ text, around }) => [text.text, around]), [
    ["pick", [{ word: "loop", text: "each order" }, { word: "alt", text: "in stock" }]],
    ["cancel", [{ word: "loop", text: "each order" }, { word: "else", text: "sold out" }]],
    ["close", undefined],
  ]);
  assert.deepEqual(reading.unread, []);
});

test("should keep only the word when a branch has no text", () => {
  // when
  const reading = readMermaid(["par", "A->>B: pack", "and", "A->>C: invoice", "end"]);

  // then
  assert.deepEqual(reading.relations.map(({ around }) => around), [[{ word: "par" }], [{ word: "and" }]]);
});

test("should read the same words in PlantUML", () => {
  // when
  const reading = readBlock({ formWord: "plantuml", lines: ["@startuml", "participant A", "opt first order", "A -> B : greet", "end", "@enduml"], firstLine: 1 });

  // then
  assert.deepEqual(reading.relations.map(({ around }) => around), [[{ word: "opt", text: "first order" }]]);
});

test("should deliver an answer as a text and not as a call", () => {
  // when
  const reading = readMermaid(["A->>B: place", "alt no answer", "B-->>A: order placed", "end"]);

  // then
  assert.deepEqual(reading.relations.map(({ text }) => text.text), ["place"]);
  assert.deepEqual(reading.returnMessages, [{ fromKey: "B", toKey: "A", text: { text: "order placed", fromLine: 4, toLine: 4 }, around: [{ word: "alt", text: "no answer" }] }]);
});

test("should list the text of a branch as not read when no message stands inside", () => {
  // when
  const reading = readMermaid(["A->>B: place", "opt a gift", "end"]);

  // then
  assert.deepEqual(reading.unread, [{ fromLine: 3, toLine: 3, reason: "a loop or a choice with no message inside is not read" }]);
});

test("should add the endpoint that the words of a message name", () => {
  // when
  const reading = readMermaid(["A->>B: POST /orders"]);

  // then
  assert.deepEqual(reading.relations.map(({ relation, toKey }) => [relation, toKey]), [["calls", "B"], ["calls", "POST /orders"]]);
});
