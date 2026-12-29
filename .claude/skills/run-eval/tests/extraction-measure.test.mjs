import { test } from "node:test";
import assert from "node:assert/strict";
import { parseExpectedAbstractionsMarkdown, parseExpectedLinesColumn } from "../scripts/abstraction-eval/ExpectedAbstractionsTable.mjs";
import { measureExtraction, measureStability } from "../scripts/abstraction-eval/ExtractionMeasure.mjs";
import { createAbstractionsFile, createRelation } from "../../run-checklist/tests/abstraction-review/abstractionsFixture.mjs";

const EXPECTED_MARKDOWN = `# orders-case

## Abstractions

| Id | Name | Lines | Enclosing abstraction | Decision |
|---|---|---|---|---|
| \`document:/\` | Orders architecture | 1 | | |
| \`document:/order-rules\` | Order rules | 3-9 | \`document:/\` | An order holds 1 \\| 2 lines. |
| \`design:/checkout-service\` | checkout service | 5, 8 | | |
| \`design:/order\` | order | 6 | | |

## Relations

| Relation | From | To | Lines | Text |
|---|---|---|---|---|
| writes | \`design:/checkout-service\` | \`design:/order\` | 8 | The checkout service sets the order |
`;

const createPlace = (fromLine, toLine = fromLine) => ({ source: "document.md", heading: "H", fromLine, toLine });

const createAbstraction = (id, name, fromLine, toLine, extra = {}) => ({
  id,
  name,
  namePlace: createPlace(fromLine),
  limits: [],
  places: [createPlace(fromLine, toLine)],
  ...extra,
});

const createExtractedFile = (abstractions, relations = []) => ({ ...createAbstractionsFile(abstractions, relations), sources: [] });

const PERFECT_ABSTRACTIONS = [
  createAbstraction("document:/", "Orders architecture", 1, 1),
  createAbstraction("document:/order-rules", "Order rules", 3, 3),
  createAbstraction("design:/checkout-service", "Checkout service", 5, 5),
  createAbstraction("design:/order", "order", 6, 6),
];

const WRITES_RELATION = createRelation({ kind: "writes", fromId: "design:/checkout-service", toId: "design:/order", place: createPlace(8), text: "x" });

test("should read the 2 tables and the escaped bar when the file has the form", () => {
  const expectedFile = parseExpectedAbstractionsMarkdown(EXPECTED_MARKDOWN);
  assert.equal(expectedFile.caseName, "orders-case");
  assert.equal(expectedFile.abstractions.length, 4);
  assert.deepEqual(expectedFile.abstractions[2].lineRanges, [{ fromLine: 5, toLine: 5 }, { fromLine: 8, toLine: 8 }]);
  assert.equal(expectedFile.abstractions[1].decision, "An order holds 1 | 2 lines.");
  assert.equal(expectedFile.abstractions[1].enclosingAbstractionId, "document:/");
  assert.equal(expectedFile.abstractions[0].enclosingAbstractionId, undefined);
  assert.deepEqual(expectedFile.relations[0], { kind: "writes", fromId: "design:/checkout-service", toId: "design:/order", lineRanges: [{ fromLine: 8, toLine: 8 }], text: "The checkout service sets the order" });
});

test("should stop with the name of the column when the table holds the retired column Parent", () => {
  const markdownWithTheRetiredColumn = EXPECTED_MARKDOWN.replace("| Enclosing abstraction |", "| Parent |");
  assert.throws(() => parseExpectedAbstractionsMarkdown(markdownWithTheRetiredColumn), /holds the retired column Parent/);
});

test("should stop when a Lines cell is not single lines and ranges", () => {
  assert.throws(() => parseExpectedLinesColumn("3 to 9", "row"), /single lines and ranges/);
});

test("should give recall 1 and no unmatched abstraction when the extraction matches by name and overlap", () => {
  const expectedFile = parseExpectedAbstractionsMarkdown(EXPECTED_MARKDOWN);
  const measure = measureExtraction(expectedFile, createExtractedFile(PERFECT_ABSTRACTIONS, [WRITES_RELATION]));
  assert.equal(measure.recall, 1);
  assert.deepEqual(measure.unmatchedAbstractionIds, []);
  assert.equal(measure.relations.recall, 1);
});

test("should match a heading range by overlap and not by equality", () => {
  const expectedFile = parseExpectedAbstractionsMarkdown(EXPECTED_MARKDOWN);
  const heading = createAbstraction("document:/order-rules", "Order rules", 9, 9);
  const measure = measureExtraction(expectedFile, createExtractedFile([PERFECT_ABSTRACTIONS[0], heading, PERFECT_ABSTRACTIONS[2], PERFECT_ABSTRACTIONS[3]]));
  assert.equal(measure.foundCount, 4);
});

test("should list a missing abstraction and an invented one", () => {
  const expectedFile = parseExpectedAbstractionsMarkdown(EXPECTED_MARKDOWN);
  const invented = createAbstraction("design:/invoice", "invoice", 7, 7);
  const measure = measureExtraction(expectedFile, createExtractedFile([PERFECT_ABSTRACTIONS[0], PERFECT_ABSTRACTIONS[1], PERFECT_ABSTRACTIONS[2], invented]));
  assert.equal(measure.recall, 0.75);
  assert.deepEqual(measure.missingIds, ["design:/order"]);
  assert.deepEqual(measure.unmatchedAbstractionIds, ["design:/invoice"]);
  assert.equal(measure.relations.recall, 0);
});

test("should not match a name on lines it does not overlap", () => {
  const expectedFile = parseExpectedAbstractionsMarkdown(EXPECTED_MARKDOWN);
  const farOrder = createAbstraction("design:/order", "order", 40, 40);
  const measure = measureExtraction(expectedFile, createExtractedFile([PERFECT_ABSTRACTIONS[0], PERFECT_ABSTRACTIONS[1], PERFECT_ABSTRACTIONS[2], farOrder]));
  assert.deepEqual(measure.missingIds, ["design:/order"]);
});

test("should count a rule on its own abstraction apart and not as unmatched", () => {
  const expectedFile = parseExpectedAbstractionsMarkdown(EXPECTED_MARKDOWN);
  const ownRule = createAbstraction("document:/order-rules/lines-rule", "Order lines rule", 4, 4, {
    decision: { text: "An order holds 1 | 2 lines.", place: createPlace(4) },
  });
  const measure = measureExtraction(expectedFile, createExtractedFile([...PERFECT_ABSTRACTIONS, ownRule]));
  assert.deepEqual(measure.rulesOnTheirOwnAbstraction, [{ expectedId: "document:/order-rules", extractedId: "document:/order-rules/lines-rule" }]);
  assert.deepEqual(measure.unmatchedAbstractionIds, []);
  assert.equal(measure.recall, 1);
});

test("should count a rule on its heading as kept", () => {
  const expectedFile = parseExpectedAbstractionsMarkdown(EXPECTED_MARKDOWN);
  const headingWithRule = createAbstraction("document:/order-rules", "Order rules", 3, 9, { decision: { text: "An order holds 1 | 2 lines.", place: createPlace(4) } });
  const measure = measureExtraction(expectedFile, createExtractedFile([PERFECT_ABSTRACTIONS[0], headingWithRule, PERFECT_ABSTRACTIONS[2], PERFECT_ABSTRACTIONS[3]]));
  assert.equal(measure.rulesOnTheirAbstraction, 1);
  assert.deepEqual(measure.rulesOnTheirOwnAbstraction, []);
});

test("should report stable when 3 extractions give the same ids and spans", () => {
  const file = createExtractedFile(PERFECT_ABSTRACTIONS);
  assert.equal(measureStability([file, file, file]).isStable, true);
});

test("should report an id missing in 1 run and a span that moved in another", () => {
  const first = createExtractedFile(PERFECT_ABSTRACTIONS);
  const withoutOrder = createExtractedFile(PERFECT_ABSTRACTIONS.slice(0, 3));
  const moved = createExtractedFile([PERFECT_ABSTRACTIONS[0], createAbstraction("document:/order-rules", "Order rules", 3, 4), PERFECT_ABSTRACTIONS[2], PERFECT_ABSTRACTIONS[3]]);
  const stability = measureStability([first, withoutOrder, moved]);
  assert.equal(stability.isStable, false);
  assert.deepEqual(stability.idsNotInEveryRun, ["design:/order"]);
  assert.deepEqual(stability.idsWithDifferingSpans, ["document:/order-rules"]);
});

test("should match a name that differs only in an underscore", () => {
  // given
  const expectedFile = parseExpectedAbstractionsMarkdown(EXPECTED_MARKDOWN.replace("| checkout service |", "| `checkout_service` |"));

  // when
  const measure = measureExtraction(expectedFile, createExtractedFile(PERFECT_ABSTRACTIONS));

  // then
  assert.deepEqual(measure.missingIds, []);
});

test("should count no sent answer as a relation with no expected match", () => {
  const expectedFile = parseExpectedAbstractionsMarkdown(EXPECTED_MARKDOWN);
  const sentAnswer = { ...WRITES_RELATION, kind: "returns" };

  const measure = measureExtraction(expectedFile, createExtractedFile(PERFECT_ABSTRACTIONS, [WRITES_RELATION, sentAnswer]));

  assert.equal(measure.relations.unmatchedCount, 0);
});
