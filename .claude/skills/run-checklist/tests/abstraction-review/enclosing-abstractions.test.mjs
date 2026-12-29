import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { DOCUMENT_SCRIPTS_FOLDER, createAbstraction, createHeading, createReading, createRelation, createText, findNameOfTheEnclosing, findThingByName } from "./joinFixture.mjs";

const { ReadingOrigin, joinThings } = await import(path.join(DOCUMENT_SCRIPTS_FOLDER, "join/ThingJoin.mjs"));
const { joinRelations } = await import(path.join(DOCUMENT_SCRIPTS_FOLDER, "join/RelationJoin.mjs"));
const { setEnclosingAbstractions } = await import(path.join(DOCUMENT_SCRIPTS_FOLDER, "join/EnclosingAbstractions.mjs"));

const HEADINGS = [createHeading("document:/", "Cheese shop", 1), createHeading("document:/services", "Services", 3, "document:/")];

function setEnclosingOfTheReadings(readings) {
  const { things } = joinThings(readings, HEADINGS);
  const { relations } = joinRelations(readings, things, HEADINGS);
  return setEnclosingAbstractions(things, HEADINGS, relations);
}

const findEnclosingName = (things, name) => findNameOfTheEnclosing(things, findThingByName(things, name));

test("should give a box that no row, item or statement is about no enclosing abstraction", () => {
  // given
  const readings = [createReading(ReadingOrigin.BLOCK, [createAbstraction("c", "Cart", 8)])];

  // when
  const things = setEnclosingOfTheReadings(readings);

  // then
  assert.equal(findThingByName(things, "Cart").enclosingRef, undefined);
});

test("should put a thing under the nearest heading of its first table row and not of its box", () => {
  // given
  const readings = [
    createReading(ReadingOrigin.BLOCK, [createAbstraction("c", "Cart", 2)]),
    createReading(ReadingOrigin.TABLE, [createAbstraction("r1", "Cart", 6)]),
  ];

  // when
  const things = setEnclosingOfTheReadings(readings);

  // then
  assert.equal(findEnclosingName(things, "Cart"), "Services");
});

test("should take the stated enclosing abstraction before the owner and the owner where none is stated", () => {
  // given
  const readings = [
    createReading(ReadingOrigin.BLOCK, [createAbstraction("s", "Shop", 5), createAbstraction("c", "Cart", 5, { enclosingKey: "s" })]),
    createReading(
      ReadingOrigin.TABLE,
      [
        createAbstraction("j", "Parcel job", 10),
        createAbstraction("p", "parcel number", 10),
        createAbstraction("o", "Order", 11),
        createAbstraction("l", "label", 11, { enclosingKey: "o" }),
        createAbstraction("c", "Cart", 12),
      ],
      [createRelation("owns", "j", "p", "the parcel number", 10), createRelation("owns", "j", "l", "the label", 11), createRelation("owns", "j", "c", "the cart", 12)],
    ),
  ];

  // when
  const things = setEnclosingOfTheReadings(readings);

  // then
  assert.deepEqual(["Cart", "parcel number", "label"].map(name => findEnclosingName(things, name)), ["Shop", "Parcel job", "Order"]);
});

test("should drop the link of the lower rule when 2 links close a circle", () => {
  // given
  const readings = [
    createReading(ReadingOrigin.BLOCK, [createAbstraction("s", "Shop", 5), createAbstraction("c", "Cart", 5, { enclosingKey: "s" })]),
    createReading(ReadingOrigin.LIST, [createAbstraction("c", "Cart", 7), createAbstraction("s", "Shop", 8, { enclosingKey: "c" })]),
  ];

  // when
  const things = setEnclosingOfTheReadings(readings);

  // then
  const shop = findThingByName(things, "Shop");
  assert.equal(findEnclosingName(things, "Cart"), "Shop");
  assert.equal(findEnclosingName(things, "Shop"), "Services");
  assert.deepEqual(shop.droppedEnclosingRefs, [findThingByName(things, "Cart").ref]);
});

test("should put a rule with no name of who works it out under its heading", () => {
  // given
  const sentence = "An old cheese costs 5 euros less.";
  const readings = [createReading(ReadingOrigin.SENTENCE, [createAbstraction("r1", sentence, 9, { decision: createText(sentence, 9) })])];

  // when
  const things = setEnclosingOfTheReadings(readings);

  // then
  assert.equal(findEnclosingName(things, sentence), "Services");
});
