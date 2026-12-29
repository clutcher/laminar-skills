import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { ASK_SCRIPTS_FOLDER } from "./askFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";

const { stopOnAChangedSource, writeSourceHashes } = await import(path.join(ASK_SCRIPTS_FOLDER, "../run-files/sources/SourceHashes.mjs"));

const writeRunOfOneSource = () => {
  const runFolder = createTemporaryFolder("hashes-run-");
  fs.writeFileSync(path.join(runFolder, "design.md"), "# Shop\n");
  fs.writeFileSync(path.join(runFolder, "abstractions.json"), JSON.stringify({ sourceRoot: ".", sources: [{ path: "design.md" }] }));
  return runFolder;
};

test("should pass when no source changed after its hash was written", () => {
  // given
  const runFolder = writeRunOfOneSource();
  writeSourceHashes(runFolder);

  // when
  const check = () => stopOnAChangedSource(runFolder);

  // then
  assert.doesNotThrow(check);
});

test("should stop when a source changed after its hash was written", () => {
  // given
  const runFolder = writeRunOfOneSource();
  writeSourceHashes(runFolder);
  fs.appendFileSync(path.join(runFolder, "design.md"), "A new line.\n");

  // when
  const check = () => stopOnAChangedSource(runFolder);

  // then
  assert.throws(check, /changed after the run read it/);
});

test("should stop when the run folder holds no source hashes", () => {
  // given
  const runFolder = writeRunOfOneSource();

  // when
  const check = () => stopOnAChangedSource(runFolder);

  // then
  assert.throws(check, /is missing/);
});
