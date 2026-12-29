import test from "node:test";
import { listRecords } from "./abstractionsFixture.mjs";
import assert from "node:assert/strict";
import { createAbstractionsOfTheReadings, createReading, createReadingAbstraction, createStatedTextOfTheLine } from "./documentExtractFixture.mjs";
import { listPairsThatArePossiblyTheSame } from "../../../../../plugins/laminar/skills/review/scripts/enrichments/declarations/PossiblyTheSame.mjs";

const SHOP_LINES = Object.freeze([
  "# Shop design",
  "",
  "## Services",
  "",
  "- **Order Service:** books each order.",
  "  - **Place order:** creates the order.",
  "- The orders service mails the invoice.",
  "- Order Service sends the order to the Courier.",
  "",
  "## Rules",
  "",
  "- An order ships free above 50 euros.",
]);

const RULE_SENTENCE = "An order ships free above 50 euros.";

const createOrderService = () => createReadingAbstraction("i1", "Order Service", 5, { visiblePart: createStatedTextOfTheLine("books each order.", 5) });

const createPlaceOrder = () => createReadingAbstraction("i2", "Place order", 6, { enclosingKey: "i1" });

const createRuleReading = () =>
  createReading([createReadingAbstraction("rule-1", RULE_SENTENCE, 12, { decision: createStatedTextOfTheLine(RULE_SENTENCE, 12) })], { origin: "sentence" });

const listIds = abstractionsFile => listRecords(abstractionsFile).map(abstraction => abstraction.id);

const findAbstraction = (abstractionsFile, abstractionId) => listRecords(abstractionsFile).find(abstraction => abstraction.id === abstractionId);

test("should put a thing into the design tree under the heading above it and a rule into the document tree under its section", () => {
  // given
  const readings = [createReading([createOrderService(), createPlaceOrder()]), createRuleReading()];

  // when
  const { abstractionsFile, failedSpans } = createAbstractionsOfTheReadings(SHOP_LINES, readings);

  // then
  assert.deepEqual(failedSpans, []);
  assert.deepEqual(listRecords(abstractionsFile).map(abstraction => [abstraction.id, abstraction.enclosingAbstractionId]), [
    ["document:/", undefined],
    ["document:/services", "document:/"],
    ["design:/order-service", "document:/services"],
    ["design:/order-service/place-order", "design:/order-service"],
    ["document:/rules", "document:/"],
    ["document:/rules/an-order-ships-free-above-50-euros", "document:/rules"],
  ]);
});

test("should mark a type of a code block as a name that must be opened and never as the subject of a text", () => {
  // given
  const typeOfACodeBlock = { ...createOrderService(), isATypeOfCode: true };

  // when
  const { abstractionsFile } = createAbstractionsOfTheReadings(SHOP_LINES, [createReading([typeOfACodeBlock, createPlaceOrder()])]);

  // then
  const marks = ["design:/order-service", "design:/order-service/place-order"].map(id => findAbstraction(abstractionsFile, id)).map(({ body, naming }) => [body?.availability, naming?.namesTheSubject]);
  assert.deepEqual(marks, [["must be opened", undefined], [undefined, undefined]]);
});

test("should give each relation the ids of its ends and the heading of its place", () => {
  // given
  const relations = [{ relation: "calls", fromKey: "i1", toKey: "i3", text: createStatedTextOfTheLine("Order Service sends the order to the Courier.", 8) }];
  const reading = createReading([createOrderService(), createReadingAbstraction("i3", "Courier", 8)], { relations });

  // when
  const { abstractionsFile } = createAbstractionsOfTheReadings(SHOP_LINES, [reading]);

  // then
  assert.deepEqual(abstractionsFile.relations.map(relation => [relation.fromId, relation.toId, relation.statement.place.heading, relation.kind]), [
    ["design:/order-service", "design:/courier", "Services", "calls"],
  ]);
});

test("should list 2 names that may be 1 thing as a possible pair by their ids and print them in the found file", () => {
  // given
  const readings = [createReading([createOrderService()]), createReading([createReadingAbstraction("i4", "orders service", 7, { visiblePart: createStatedTextOfTheLine("mails the invoice.", 7) })], { origin: "sentence" })];

  // when
  const { enrichments, found } = createAbstractionsOfTheReadings(SHOP_LINES, readings);

  // then
  assert.deepEqual(listPairsThatArePossiblyTheSame(enrichments).map(pair => pair.ids), [["design:/order-service", "design:/orders-service"]]);
  assert.match(found, /MAY BE 1 THING, NOT JOINED\nOrder Service \(line 5\) and orders service \(line 7\)/);
});

test("should drop an abstraction whose name does not stand in its line and name the dropped span", () => {
  // given
  const reading = createReading([createReadingAbstraction("i5", "Parcel job", 5)]);

  // when
  const { abstractionsFile, failedSpans } = createAbstractionsOfTheReadings(SHOP_LINES, [reading]);

  // then
  assert.deepEqual(failedSpans.map(failed => failed.field), ["name"]);
  assert.equal(listIds(abstractionsFile).includes("design:/parcel-job"), false);
});

test("should print the lines that no reader read in the found file and in the coverage", () => {
  // given
  const reading = createReading([], { origin: "block", unread: [{ fromLine: 8, toLine: 8, reason: "no reader for pictures yet" }] });

  // when
  const { coverage, found } = createAbstractionsOfTheReadings(SHOP_LINES, [reading]);

  // then
  assert.deepEqual(coverage.createCoverageJson().notRead.map(entry => [entry.fromLine, entry.reason]), [[8, "no reader for pictures yet"]]);
  assert.match(found, /NOT READ\nline 8 {3}no reader for pictures yet/);
});

test("should keep the same ids when 1 document is read twice with the same readings", () => {
  // given
  const readings = [createReading([createOrderService(), createPlaceOrder()]), createRuleReading()];

  // when
  const first = createAbstractionsOfTheReadings(SHOP_LINES, readings);
  const second = createAbstractionsOfTheReadings(SHOP_LINES, readings);

  // then
  assert.deepEqual(listIds(second.abstractionsFile), listIds(first.abstractionsFile));
});

test("should print a limit once when a declared type with the same text does not stand in its line", () => {
  // given
  const limits = [{ ...createStatedTextOfTheLine("books each order", 6), isTheTypeOfAField: true }, { ...createStatedTextOfTheLine("books each order", 5), columnName: "Limit" }];
  const readings = [createReading([createReadingAbstraction("i1", "Order Service", 5, { limits })])];

  // when
  const { found } = createAbstractionsOfTheReadings(SHOP_LINES, readings);

  // then
  assert.equal(found.split("\n").filter(line => /limit\b.*books each order/.test(line)).length, 1, found);
});

test("should report every line of a change whose first line does not stand and write a file that is accepted again", () => {
  // given
  const change = { change: "modified", changeText: createStatedTextOfTheLine("is rebuilt from scratch.", 5), furtherChangeTexts: [createStatedTextOfTheLine("books each order.", 5)] };
  const readings = [createReading([createReadingAbstraction("i1", "Order Service", 5, change)])];

  // when
  const { abstractionsFile, coverage, found } = createAbstractionsOfTheReadings(SHOP_LINES, readings);

  // then
  assert.deepEqual(abstractionsFile.changes, []);
  assert.deepEqual(coverage.failedSpans.map(({ text }) => text), ["is rebuilt from scratch.", "books each order."]);
  assert.equal(found.split("\n").filter(line => line.includes("changes[0].statements")).length, 2, found);
});
