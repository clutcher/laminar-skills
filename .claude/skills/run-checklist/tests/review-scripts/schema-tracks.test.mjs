import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");
const { listTracks } = await import(path.join(scripts, "review/prepare/selection/TrackSelection.mjs"));
const { TRACKS } = await import(path.join(scripts, "checks/CheckCatalog.mjs"));
const { Scale } = await import(path.join(scripts, "code/graph/abstractions/Scale.mjs"));
const { CHANGE_KINDS } = await import(path.join(scripts, "code/inputs/change/AbstractionChange.mjs"));

const classAt = filePath => ({ scale: Scale.CLASS.name, changeKind: CHANGE_KINDS.CREATED, isTest: false, path: filePath, sameDecisionAt: [], comments: [] });

test("should schedule no waste check on a schema type because it holds no behavior", () => {
  // given
  const sailing = classAt("ticketing/src/main/resources/graphql/ticketing.graphqls");

  // when
  const tracks = listTracks(sailing);

  // then
  assert.ok(!tracks.includes(TRACKS.PERFORMANCE));
  assert.ok(tracks.includes(TRACKS.PREVENTION));
});

test("should keep the waste check on a class that holds behavior", () => {
  // given
  const fareTable = classAt("ticketing/src/main/java/com/example/ticketing/FareTable.java");

  // when
  const tracks = listTracks(fareTable);

  // then
  assert.ok(tracks.includes(TRACKS.PERFORMANCE));
});

test("should keep the waste check on a walked class, which carries no mark of a method body", () => {
  // given
  const fareTable = classAt("ticketing/src/main/java/com/example/ticketing/FareTable.java");

  // when
  const tracks = listTracks(fareTable);

  // then
  assert.equal("holdsAMethodBody" in fareTable, false);
  assert.ok(tracks.includes(TRACKS.PERFORMANCE));
});
