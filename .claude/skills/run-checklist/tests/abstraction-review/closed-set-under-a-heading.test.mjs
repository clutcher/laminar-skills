import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { NO_NARROWINGS } from "./matchFixture.mjs";
import { ASK_SCRIPTS_FOLDER, readShippedChecks } from "./planFixture.mjs";
import { readDocument } from "./readDocumentFixture.mjs";

const { matchChecksToAbstractions } = await import("./handBuiltFilesFixture.mjs");

const DETAILS_AMONG_PARTS = (await readShippedChecks()).find(({ id }) => id === "UP/detailsAmongParts");

const NAME_OF_THE_SET = "Delivery window";

const GRAPHQL_ENUM = ["```graphql", "enum DeliveryWindow {", "  MORNING", "  NOON", "  PAID_BY_INVOICE", "}", "```"];

const SQL_ENUM = ["```sql", "CREATE TYPE delivery_window AS ENUM ('MORNING', 'NOON', 'PAID_BY_INVOICE');", "```"];

function readSectionWithTheBlock(heading, blockLines) {
  const lines = ["# Mug shop", "", `## ${heading}`, "", ...blockLines];
  return readDocument(lines).abstractionsFile;
}

for (const [condition, heading, blockLines] of [
  ["a GraphQL enum has the name of its heading", NAME_OF_THE_SET, GRAPHQL_ENUM],
  ["a GraphQL enum has another name than its heading", "When the parcel comes", GRAPHQL_ENUM],
  ["a SQL enum has the name of its heading", NAME_OF_THE_SET, SQL_ENUM],
]) {
  test(`should ask about the values of a closed set when ${condition}`, () => {
    // given
    const abstractionsFile = readSectionWithTheBlock(heading, blockLines);

    // when
    const { pairs } = matchChecksToAbstractions(abstractionsFile, [DETAILS_AMONG_PARTS], NO_NARROWINGS);

    // then
    assert.deepEqual(pairs.map(({ fields }) => fields.innerAbstractions.map(({ name }) => name)), [["MORNING", "NOON", "PAID_BY_INVOICE"]]);
  });
}
