import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { DOCUMENT_SCRIPTS_FOLDER, createAbstraction, createHeading, createReading, createText, findNameOfTheEnclosing, findThingByName } from "./joinFixture.mjs";

const { ReadingOrigin, joinThings } = await import(path.join(DOCUMENT_SCRIPTS_FOLDER, "join/ThingJoin.mjs"));
const { setEnclosingAbstractions } = await import(path.join(DOCUMENT_SCRIPTS_FOLDER, "join/EnclosingAbstractions.mjs"));

const HEADINGS = [
  createHeading("document:/", "Cheese shop", 1),
  createHeading("document:/packing", "Packing", 3, "document:/"),
  createHeading("document:/sending", "Sending", 9, "document:/"),
  createHeading("document:/checkout-service", "2.1 Checkout service", 15, "document:/"),
];

const RULE = "A box holds 12 cheeses at most.";

const createRule = (key, line, extra = {}) => createAbstraction(key, RULE, line, { decision: createText(RULE, line), ...extra });

test("should keep 1 rule under each of 2 headings when no thing is named for it", () => {
  // given
  const readings = [createReading(ReadingOrigin.SENTENCE, [createRule("a", 5), createRule("b", 11)])];

  // when
  const things = setEnclosingAbstractions(joinThings(readings, HEADINGS).things, HEADINGS, []);

  // then
  assert.deepEqual(things.filter(thing => thing.isRule).map(thing => thing.enclosingRef), ["document:/packing", "document:/sending"]);
});

test("should keep the rule of each column when 2 cells of 1 row hold the same text", () => {
  // given
  const rules = ["When the box is full", "When the box is empty"].map((columnName, index) => createRule(`${index}`, 5, { decision: { ...createText(RULE, 5), columnName }, enclosingKey: "s" }));
  const readings = [createReading(ReadingOrigin.SENTENCE, [createAbstraction("s", "cold store", 5), ...rules])];

  // when
  const { things } = joinThings(readings, HEADINGS);

  // then
  assert.deepEqual(things.filter(thing => thing.isRule).map(thing => thing.decision.columnName), ["When the box is full", "When the box is empty"]);
});

test("should put a thing whose only statement is a rule under the heading of the rule", () => {
  // given
  const readings = [createReading(ReadingOrigin.SENTENCE, [createAbstraction("s", "cold store", 5), createRule("a", 5, { enclosingKey: "s" })])];

  // when
  const things = setEnclosingAbstractions(joinThings(readings, HEADINGS).things, HEADINGS, []);

  // then
  assert.equal(findNameOfTheEnclosing(things, findThingByName(things, "cold store")), "Packing");
});

test("should show the name a thing of a heading is also said to stand in", () => {
  // given
  const readings = [
    createReading(ReadingOrigin.LIST, [createAbstraction("w", "warehouse", 17), createAbstraction("c", "Checkout service", 17, { enclosingKey: "w" })]),
  ];

  // when
  const { things } = joinThings(readings, HEADINGS);

  // then
  assert.deepEqual(things.find(thing => thing.ref === "document:/checkout-service").alsoSaidToStandIn, ["warehouse"]);
});

test("should make a thing that equals a numbered heading without its number that heading", () => {
  // given
  const readings = [createReading(ReadingOrigin.LIST, [createAbstraction("c", "Checkout service", 17)])];

  // when
  const { things } = joinThings(readings, HEADINGS);

  // then
  assert.deepEqual(things.filter(thing => !thing.isHeading), []);
  assert.equal(things.find(thing => thing.ref === "document:/checkout-service").name, "2.1 Checkout service");
});

test("should list the line of each rule that stands in a thing among the places of the thing", () => {
  // given
  const readings = [createReading(ReadingOrigin.SENTENCE, [createAbstraction("s", "cold store", 5), createRule("a", 11, { enclosingKey: "s" })])];

  // when
  const { things } = joinThings(readings, HEADINGS);

  // then
  assert.deepEqual(findThingByName(things, "cold store").places.map(place => place.fromLine), [5, 11]);
});
