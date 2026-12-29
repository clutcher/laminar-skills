import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { DOCUMENT_SCRIPTS_FOLDER, createAbstraction, createHeading, createReading, createText } from "./joinFixture.mjs";

const { ReadingOrigin, joinThings } = await import(path.join(DOCUMENT_SCRIPTS_FOLDER, "join/ThingJoin.mjs"));
const { listPossiblePairs } = await import(path.join(DOCUMENT_SCRIPTS_FOLDER, "join/PossiblePairs.mjs"));
const { NameDifference } = await import(path.join(DOCUMENT_SCRIPTS_FOLDER, "join/NameKey.mjs"));

const { DeclaredForm } = await import(path.join(DOCUMENT_SCRIPTS_FOLDER, "reading/Reading.mjs"));

const HEADINGS = [createHeading("document:/", "Cheese shop", 1)];

const createBoxReading = (name, line) => createReading(ReadingOrigin.BLOCK, [createAbstraction("a", name, line)]);

const joinTheThings = readings => joinThings(readings, HEADINGS).things;

test("should list 2 names that differ by a plural and join neither", () => {
  // given
  const things = joinTheThings([createBoxReading("Order service", 5), createBoxReading("Orders service", 9)]);

  // when
  const pairs = listPossiblePairs(things, []);

  // then
  assert.deepEqual(pairs, [{ refs: ["thing-1", "thing-2"], reason: NameDifference.PLURAL }]);
});

test("should leave out a pair that 1 block holds together", () => {
  // given
  const things = joinTheThings([createReading(ReadingOrigin.BLOCK, [createAbstraction("a", "Order", 5), createAbstraction("b", "Orders", 6)])]);

  // when
  const pairs = listPossiblePairs(things, []);

  // then
  assert.deepEqual(pairs, []);
});

test("should leave out a pair that a relation connects", () => {
  // given
  const things = joinTheThings([createBoxReading("Order", 5), createBoxReading("Order line", 9)]);

  // when
  const pairs = listPossiblePairs(things, [{ fromRef: "thing-1", toRef: "thing-2" }]);

  // then
  assert.deepEqual(pairs, []);
});

test("should leave out a pair where 1 encloses the other", () => {
  // given
  const things = joinTheThings([createBoxReading("Order", 5), createBoxReading("Order line", 9)])
    .map(thing => (thing.ref === "thing-2" ? { ...thing, enclosingRef: "thing-1" } : thing));

  // when
  const pairs = listPossiblePairs(things, []);

  // then
  assert.deepEqual(pairs, []);
});

test("should list the type of a schema and the table of a database with 1 name as a possible pair", () => {
  // given
  const things = joinTheThings([
    createReading(ReadingOrigin.BLOCK, [createAbstraction("Berth", "Berth", 5, { declaredForm: DeclaredForm.TYPE_OF_A_SCHEMA })]),
    createReading(ReadingOrigin.BLOCK, [createAbstraction("berth", "berth", 9, { declaredForm: DeclaredForm.TABLE_OF_A_DATABASE })]),
  ]);

  // when
  const pairs = listPossiblePairs(things, []);

  // then
  assert.deepEqual(pairs, [{ refs: ["thing-1", "thing-2"], reason: NameDifference.DECLARED_IN_TWO_FORMS }]);
});

test("should list a field of a schema and the same name apart from its type as a possible pair", () => {
  // given
  const things = joinTheThings([
    createReading(ReadingOrigin.BLOCK, [
      createAbstraction("Booking", "BookingInput", 4, { declaredForm: DeclaredForm.TYPE_OF_A_SCHEMA }),
      createAbstraction("Booking.phone", "phone", 5, { enclosingKey: "Booking" }),
    ]),
    createReading(ReadingOrigin.SENTENCE, [createAbstraction("n1", "phone", 9, { internals: createText("The phone at the desk rings.", 9) })]),
  ]);

  // when
  const pairs = listPossiblePairs(things, []);

  // then
  assert.deepEqual(pairs.map(pair => pair.reason), [NameDifference.FIELD_OF_A_SCHEMA]);
});
