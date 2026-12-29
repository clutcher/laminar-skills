import test from "node:test";
import assert from "node:assert/strict";
import { readTheMuseum } from "./museumFixture.mjs";
import { readShippedChecks } from "./planFixture.mjs";

const { matchChecksToAbstractions } = await import("./handBuiltFilesFixture.mjs");

const LINES = Object.freeze(["# Lighthouse museum", "", "## Rooms", "", "The rooms stand around the tower.", "", "## Prices", "", "A visitor pays 5 euros in winter."]);

test("should share 1 list of the fields of the source when several abstractions are asked about", async () => {
  // given
  const misleadingName = (await readShippedChecks()).find(check => check.id === "PF/misleadingName");

  // when
  const { pairs } = matchChecksToAbstractions(readTheMuseum(LINES).abstractionsFile, [misleadingName], []);

  // then
  assert.ok(pairs.length > 1);
  assert.equal(new Set(pairs.map(pair => pair.fieldsOfTheSource)).size, 1);
});
