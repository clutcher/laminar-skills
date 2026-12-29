import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";

const { GRAPHQL_READER } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "readers/schemas/GraphQLReader.mjs"));

const readGraphQl = lines => GRAPHQL_READER.readBlock({ formWord: "graphql", lines, firstLine: 1 });

const listRelations = ({ relations }) => relations.map(({ relation, fromKey, toKey, text }) => `${fromKey} ${relation} ${toKey}: ${text.text}`);

test("should make a type depend on the type of its field when the schema declares that type", () => {
  // when
  const reading = readGraphQl([
    "type Jar {",
    "  size(unit: Unit = LITRE, rounded: Boolean): Size!",
    "  labels: [Label!]!",
    "  note: String",
    "  twin: Jar",
    "}",
    "enum Unit {",
    "  LITRE",
    "}",
    "type Size {",
    "}",
    "type Label {",
    "}",
  ]);

  // then
  assert.deepEqual(listRelations(reading), [
    "Jar depends Size: size(unit: Unit = LITRE, rounded: Boolean): Size!",
    "Jar depends Label: labels: [Label!]!",
  ]);
});
