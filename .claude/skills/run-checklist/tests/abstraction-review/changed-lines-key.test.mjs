import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ASK_SCRIPTS_FOLDER } from "./planFixture.mjs";
import { createClassRecords } from "./targetsRunFixture.mjs";

const { createAbstractionsFileFromJson } = await import(pathToFileURL(path.join(ASK_SCRIPTS_FOLDER, "../enrichments/file/AbstractionsFileReading.mjs")).href);

test("should name the enrichment that holds the changed lines when a change still holds them", () => {
  // given
  const change = { abstractionId: "A1", kind: "created", changedLines: [] };
  const content = { version: 5, sourceRoot: ".", sources: [], abstractions: createClassRecords(1), decisions: [], changes: [change], relations: [] };

  // when
  const reading = () => createAbstractionsFileFromJson(content);

  // then
  assert.throws(reading, /as the enrichment "changedLinesOfTheFiles"/);
});
