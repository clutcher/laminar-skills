import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { Place } = await import(path.join(scripts, "code/graph/abstractions/Place.mjs"));
const { isPlacedInSource } = await import(path.join(scripts, "code/graph/abstractions/Abstraction.mjs"));

test("should give a span and saved lines to a boarding pass class declared on lines 12 to 40", () => {
  // given
  const place = new Place({ file: "src/boarding/BoardingPass.java", startLine: 12, endLine: 40 });

  // when
  const placed = isPlacedInSource({ place });

  // then
  assert.equal(place.hasASourceLine, true);
  assert.equal(placed, true);
  assert.deepEqual(place.span, { from: 12, to: 40 });
  assert.deepEqual(place.toJSON(), { file: "src/boarding/BoardingPass.java", startLine: 12, endLine: 40 });
});

test("should give no span and only the file to a boarding module known by its file alone", () => {
  // given
  const place = new Place({ file: "src/boarding/BoardingPass.java" });

  // when
  const placed = isPlacedInSource({ place });

  // then
  assert.equal(place.hasASourceLine, false);
  assert.equal(placed, false);
  assert.equal(place.span, null);
  assert.deepEqual(place.toJSON(), { file: "src/boarding/BoardingPass.java" });
});

test("should not place in source an abstraction that has no place", () => {
  // given
  const folder = { place: null };

  // when
  const placed = isPlacedInSource(folder);

  // then
  assert.equal(placed, false);
});
