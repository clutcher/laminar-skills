import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { splitAtTopLevelCommas, findTopLevelIndex } = await import(path.join(scripts, "code/inputs/source/text/TopLevelText.mjs"));

const isAnAssignment = (text, at) => text[at] === "=";

test("should split the parameters of a fare lookup only at the commas outside every bracket", () => {
  // given
  const parameters = "Map<String, List<Fare>> faresByRoute, int[] seats, Function<Ticket, Price> pricing";

  // when
  const pieces = splitAtTopLevelCommas(parameters).map(piece => piece.trim());

  // then
  assert.deepEqual(pieces, ["Map<String, List<Fare>> faresByRoute", "int[] seats", "Function<Ticket, Price> pricing"]);
});

test("should find the assignment of a timetable outside the brackets of its type and of its default", () => {
  // given
  const declaration = "Map<Route, List<Departure>> timetable = loadTimetable(Map.of(\"a\", \"b\"))";

  // when
  const at = findTopLevelIndex(declaration, isAnAssignment);

  // then
  assert.equal(declaration.slice(0, at).trim(), "Map<Route, List<Departure>> timetable");
});

test("should ignore an assignment written inside the brackets of a call", () => {
  // given
  const call = "bookSeat(seat = 12, passenger)";

  // when
  const at = findTopLevelIndex(call, isAnAssignment);

  // then
  assert.equal(at, -1);
});

test("should keep reading at the top level after a stray closing bracket when the depth may not drop below zero", () => {
  // given
  const tail = "ferry), crossing, berth";

  // when
  const floored = splitAtTopLevelCommas(tail, { depthNeverBelowZero: true }).map(piece => piece.trim());
  const unfloored = splitAtTopLevelCommas(tail).map(piece => piece.trim());

  // then
  assert.deepEqual(floored, ["ferry)", "crossing", "berth"]);
  assert.deepEqual(unfloored, ["ferry), crossing, berth"]);
});
