import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";

const { readBlock } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "readers/ReaderRegistry.mjs"));

const createBlock = (formWord, lines = ["a", "b"]) => ({ formWord, lines, firstLine: 5 });

const createReader = formWord => ({ formWords: [formWord], readBlock: block => ({ abstractions: [], relations: [], unread: [], formWord: block.formWord }) });

const unreadBlock = reason => ({ abstractions: [], relations: [], unread: [{ fromLine: 5, toLine: 6, reason }] });

test("should give the block to the first reader that holds its form word", () => {
  // given
  const readers = [createReader("sql"), createReader("mermaid")];

  // when
  const reading = readBlock(createBlock("mermaid"), readers);

  // then
  assert.equal(reading.formWord, "mermaid");
});

test("should give a block with no form word that starts with @startuml to the PlantUML reader", () => {
  // when
  const reading = readBlock(createBlock("", ["", "@startuml", "@enduml"]), [createReader("plantuml")]);

  // then
  assert.equal(reading.formWord, "plantuml");
});

test("should list the whole block as not read with the reason of its form", () => {
  // when
  const readings = [createBlock("yaml"), createBlock(""), createBlock("picture")].map(block => readBlock(block, []));

  // then
  assert.deepEqual(readings, [unreadBlock("no reader for yaml"), unreadBlock("the block names no form"), unreadBlock("no reader for pictures yet")]);
});

test("should list the whole block as not read with the message of the error when the reader fails", () => {
  // given
  const failingReader = {
    formWords: ["sql"],
    readBlock: () => {
      throw new Error("a bracket does not close");
    },
  };

  // when
  const reading = readBlock(createBlock("sql"), [failingReader]);

  // then
  assert.deepEqual(reading, unreadBlock("a bracket does not close"));
});

test("should list the whole block as not read when it does not close", () => {
  // when
  const reading = readBlock({ ...createBlock("mermaid", ["flowchart TD", "Risks"]), isUnclosed: true });

  // then
  assert.deepEqual(reading, unreadBlock("the block does not close, so it takes every line to the end of the document"));
});

test("should guess no form when a block without a form word holds a flowchart", () => {
  // when
  const reading = readBlock(createBlock("", ["flowchart TD", "A --> B"]));

  // then
  assert.deepEqual(reading, unreadBlock("the block names no form"));
});
