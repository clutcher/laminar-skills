import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";

const { readBlock } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "readers/ReaderRegistry.mjs"));

const readMermaid = lines => readBlock({ formWord: "mermaid", lines, firstLine: 1 });

const listRelations = ({ relations }) => relations.map(({ relation, fromKey, toKey }) => `${fromKey} ${relation} ${toKey}`);

test("should give the call to the endpoint beside the service when a message of a sequence names it", () => {
  // when
  const reading = readMermaid(["sequenceDiagram", "Kiosk->>Cellar: POST /jars/{id}/labels"]);

  // then
  assert.deepEqual(listRelations(reading), ["Kiosk calls Cellar", "Kiosk calls POST /jars/{id}/labels"]);
});

test("should keep the endpoint a dependency when an arrow of a flowchart names it", () => {
  // when
  const reading = readMermaid(["flowchart LR", "Kiosk -->|POST /jars/{id}/labels| Cellar"]);

  // then
  assert.equal(listRelations(reading).at(-1), "Kiosk depends POST /jars/{id}/labels");
});
