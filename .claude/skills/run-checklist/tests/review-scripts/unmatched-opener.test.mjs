import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { EVERY_OPENER_AND_ANGLE, findUnmatchedOpenerBefore } = await import(path.join(scripts, "code/index.mjs"));

test("should find the parenthesis of the fare call when the passenger argument is read inside it", () => {
  // given
  const line = "int fare = fareFor(passenger.age(), crossing";

  // when
  const opening = findUnmatchedOpenerBefore(line, line.length);

  // then
  assert.equal(opening, line.indexOf("("));
});

test("should skip the brackets already closed when the list of tickets is indexed before the offset", () => {
  // given
  const line = "issue(tickets[0], seats[index]).";

  // when
  const opening = findUnmatchedOpenerBefore(line, line.lastIndexOf(")"));

  // then
  assert.equal(opening, line.indexOf("("));
});

test("should find no opener when every bracket before the offset is closed", () => {
  // given
  const line = "routes.get(harbour).departures()";

  // when
  const opening = findUnmatchedOpenerBefore(line, line.length);

  // then
  assert.equal(opening, -1);
});

test("should find the angle bracket of a generic type only when angles are counted as brackets", () => {
  // given
  const line = "Map<String, List<Booking";

  // when
  const withAngles = findUnmatchedOpenerBefore(line, line.length, EVERY_OPENER_AND_ANGLE);
  const withoutAngles = findUnmatchedOpenerBefore(line, line.length);

  // then
  assert.equal(withAngles, line.lastIndexOf("<"));
  assert.equal(withoutAngles, -1);
});
