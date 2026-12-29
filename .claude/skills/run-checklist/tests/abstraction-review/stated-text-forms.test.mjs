import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";
import { createGroupsOfTheLines } from "./textFixture.mjs";
import { REVIEW_DOCUMENT_SCRIPTS_FOLDER } from "./abstractionsFixture.mjs";

const SCRIPTS_FOLDER = path.join(EXTRACT_SCRIPTS_FOLDER, "../..");

const { isStatedInTheLines } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "../abstractions/StatedTextMatch.mjs"));
const { AbstractionPaths } = await import(path.join(SCRIPTS_FOLDER, "report/AbstractionPaths.mjs"));
const { createReadingOfStage1 } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextReading.mjs"));

test("should find a cell with an escaped pipe in its line", () => {
  assert.equal(isStatedInTheLines("yes | no", ["| Answer | yes \\| no |"], { fromLine: 1, toLine: 1 }), true);
});

test("should find a cell of a row that goes over 2 lines by its column", () => {
  // given
  const lines = ["| Order | packs the | daily |", "|  | cheese boxes |  |"];

  // then
  assert.equal(isStatedInTheLines("packs the cheese boxes", lines, { fromLine: 1, toLine: 2 }), true);
});

test("should take the spelling of the sentence when the answer drops a mark of a name", () => {
  // given
  const groups = createGroupsOfTheLines(["The order-status changes."]).map(group => ({ ...group, sentences: group.paragraphSentences }));
  const names = [{ sentence: 1, name: "order status" }];

  // when
  const reading = createReadingOfStage1([{ askedPart: { ask: "EA3-which-things-are-named", groupNumber: 1 }, answer: { names } }], groups);

  // then
  assert.deepEqual(reading.readings[0].abstractions.map(abstraction => abstraction.name.text), ["order-status"]);
});

test("should start no path with a separator when the document has no title", () => {
  // given
  const abstractions = [{ id: "document:/", name: "" }, { id: "document:/orders", name: "Orders", enclosingAbstractionId: "document:/" }];

  // then
  assert.equal(new AbstractionPaths({ abstractions }).createAbstractionPath("document:/orders"), "Orders");
});
