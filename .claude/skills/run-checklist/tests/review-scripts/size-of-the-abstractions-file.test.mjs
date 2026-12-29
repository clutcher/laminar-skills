import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { scripts } from "./scratch-change.mjs";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const { readAbstractionsFileOfTheRun } = await import(path.join(scripts, "enrichments/file/AbstractionsFileReading.mjs"));
const { writeJsonFile, writeJsonFileThatCanBeRead } = await import(path.join(scripts, "files/jsonFile.mjs"));
const { RunFileStop } = await import(path.join(scripts, "files/runFile.mjs"));

const ITEM_COUNT = 20_000;
const MOST_MILLISECONDS = 10_000;

const createFile = () => path.join(createTemporaryFolder("size-of-the-file-"), "abstractions.json");

function createMethod(_, index) {
  const place = { source: `src/Order${index % 500}.java`, fromLine: index + 1, toLine: index + 9 };
  return { id: `A${index + 2}`, scale: "method", name: `priceOrder${index}`, namePlace: place, places: [place], enclosingAbstractionId: "A1", visiblePart: { text: `int priceOrder${index}(Order order)`, place }, internals: { text: "return order.price();".repeat(20), place } };
}

test("should stop, leave an empty file and say the way out when the file is longer than a text can be", () => {
  // given
  const file = createFile();

  // when
  const write = () => writeJsonFileThatCanBeRead(file, { names: ["order", "cart"] }, "run a part of the change with --paths", 10);

  // then
  assert.throws(write, error => error instanceof RunFileStop && error.message === "run a part of the change with --paths");
  assert.equal(fs.readFileSync(file, "utf8"), "");
});

test("should write the same text as every other file when it can be read", () => {
  // given
  const [file, other] = [createFile(), createFile()];

  // when
  writeJsonFileThatCanBeRead(file, { names: ["order", "cart"] }, "");
  writeJsonFile(other, { names: ["order", "cart"] });

  // then
  assert.equal(fs.readFileSync(file, "utf8"), fs.readFileSync(other, "utf8"));
});

test("should read a file of 20,000 items in less than 10 seconds", () => {
  // given
  const file = createFile();
  const place = { source: "folders.txt", heading: "src", fromLine: 1, toLine: 1 };
  writeJsonFile(file, { version: 5, sourceRoot: "source", sources: [{ path: "folders.txt", lineCount: 1 }], abstractions: [{ id: "A1", scale: "module", name: "src", namePlace: place, places: [place] }, ...Array.from({ length: ITEM_COUNT }, createMethod)], decisions: [], relations: [] });

  // when
  const start = performance.now();
  const { abstractions } = readAbstractionsFileOfTheRun(file);
  const milliseconds = performance.now() - start;

  // then
  assert.equal(abstractions.length, ITEM_COUNT + 1);
  assert.ok(milliseconds < MOST_MILLISECONDS, `${milliseconds} ms`);
});
