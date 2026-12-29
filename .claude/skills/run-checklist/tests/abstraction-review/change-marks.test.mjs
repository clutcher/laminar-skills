import test from "node:test";
import assert from "node:assert/strict";
import { createAbstractionsOfTheReadings, createReading, createReadingAbstraction, createStatedTextOfTheLine } from "./documentExtractFixture.mjs";

const createLines = refundLine => [
  "# Shop design",
  "",
  "## Services",
  "",
  `- **Order Service:** is modified: ${refundLine}`,
  "- **Place order:** is created: it creates the order.",
  "- **Cancel order:** is removed.",
  "- **Close order:** is unchanged.",
];

const REFUND_LINE = "it gains a refund step.";

const createAbstractionsOfTheLines = (lines, abstractions) => createAbstractionsOfTheReadings(lines, [createReading(abstractions)]);

const createModifiedService = overrides =>
  createReadingAbstraction("i1", "Order Service", 5, { change: "modified", changeText: createStatedTextOfTheLine(`is modified: ${REFUND_LINE}`, 5), ...overrides });

const createChangedInnerAbstraction = (key, name, line, change, text) =>
  createReadingAbstraction(key, name, line, { enclosingKey: "i1", change, changeText: createStatedTextOfTheLine(text, line) });

const findAbstraction = (abstractionsFile, abstractionId) => abstractionsFile.abstractions.find(abstraction => abstraction.id === abstractionId);

const findChange = (abstractionsFile, abstractionId) => abstractionsFile.changes.find(change => change.abstractionId === abstractionId);

test("should keep each change mark with its change text when the lines state the change", () => {
  // given
  const abstractions = [
    createModifiedService(),
    createChangedInnerAbstraction("i2", "Place order", 6, "created", "is created: it creates the order."),
    createChangedInnerAbstraction("i3", "Cancel order", 7, "removed", "is removed."),
    createChangedInnerAbstraction("i4", "Close order", 8, "unchanged", "is unchanged."),
  ];

  // when
  const { abstractionsFile, failedSpans } = createAbstractionsOfTheLines(createLines(REFUND_LINE), abstractions);

  // then
  assert.deepEqual(failedSpans, []);
  assert.deepEqual(abstractionsFile.changes.map(({ abstractionId, kind }) => [abstractionId, kind]), [
    ["design:/order-service", "modified"],
    ["design:/order-service/place-order", "created"],
    ["design:/order-service/cancel-order", "removed"],
    ["design:/order-service/close-order", "unchanged"],
  ]);
});

test("should drop a change mark with its reason when its change text does not stand in the lines", () => {
  // given
  const abstractions = [createModifiedService({ changeText: createStatedTextOfTheLine("is rebuilt from scratch.", 5) })];

  // when
  const { abstractionsFile, failedSpans } = createAbstractionsOfTheLines(createLines(REFUND_LINE), abstractions);

  // then
  assert.deepEqual(failedSpans.map(failed => failed.field), ["changes[0].statements"]);
  assert.equal(findChange(abstractionsFile, "design:/order-service"), undefined);
});

test("should mark a modified abstraction partial in the script when it states no inner abstraction and no internals", () => {
  // given
  const abstractions = [createModifiedService()];

  // when
  const { abstractionsFile } = createAbstractionsOfTheLines(createLines(REFUND_LINE), abstractions);

  // then
  assert.equal(findChange(abstractionsFile, "design:/order-service").isStatedOnlyInPart, true);
});

test("should list only the stated inner abstractions of a partial abstraction, each with its own mark", () => {
  // given
  const abstractions = [createModifiedService(), createChangedInnerAbstraction("i2", "Place order", 6, "created", "is created: it creates the order.")];

  // when
  const { abstractionsFile } = createAbstractionsOfTheLines(createLines(REFUND_LINE), abstractions);

  // then
  assert.equal(findAbstraction(abstractionsFile, "design:/order-service/place-order").enclosingAbstractionId, "design:/order-service");
  assert.equal(findChange(abstractionsFile, "design:/order-service/place-order").kind, "created");
});

test("should keep the same abstraction ids when 1 document is edited without a rename and read twice", () => {
  // given
  const abstractions = [createModifiedService(), createChangedInnerAbstraction("i2", "Place order", 6, "created", "is created: it creates the order.")];
  const editedReading = [createModifiedService({ changeText: createStatedTextOfTheLine("is modified: it gains a different step.", 5) }), abstractions[1]];

  // when
  const first = createAbstractionsOfTheLines(createLines(REFUND_LINE), abstractions);
  const second = createAbstractionsOfTheLines(createLines("it gains a different step."), editedReading);

  // then
  assert.deepEqual(second.abstractionsFile.abstractions.map(abstraction => abstraction.id), first.abstractionsFile.abstractions.map(abstraction => abstraction.id));
});
