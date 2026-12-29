import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import {
  createAbstraction,
  createAbstractionsFile,
  createChange,
  createPlace,
  createRelation,
  createStatedText,
  readGardenShopAbstractionsJson,
  readGardenShopSourceTextByPathMap,
  REVIEW_DOCUMENT_SCRIPTS_FOLDER,
} from "../abstraction-review/abstractionsFixture.mjs";

const { AbstractionsCheck } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "extract/AbstractionsCheck.mjs"));
const { isStatedInTheLines } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "../abstractions/StatedTextMatch.mjs"));

const createCheck = (abstractions, relations = [], changes = []) => new AbstractionsCheck(createAbstractionsFile(abstractions, relations, changes), readGardenShopSourceTextByPathMap());

const listFieldsOfTheFailedSpans = failedSpans => failedSpans.map(failed => failed.field);

test("should fail no span when every text of the garden shop abstractions file stands in its cited lines", () => {
  // given
  const check = new AbstractionsCheck(readGardenShopAbstractionsJson(), readGardenShopSourceTextByPathMap());

  // when
  const failedSpans = check.listFailedSpans();

  // then
  assert.deepEqual(failedSpans, []);
});

test("should refuse the abstraction with its reason when a name does not stand in its lines", () => {
  // given
  const check = createCheck([createAbstraction({ name: "Reserve delivery slots" })]);

  // when
  const failedSpans = check.listFailedSpans();
  const keptAbstractions = check.createAbstractionsFileWithoutTheFailedSpans().abstractions;

  // then
  assert.equal(failedSpans.length, 1);
  assert.equal(failedSpans[0].abstractionId, "design:/get-delivery-slots");
  assert.equal(failedSpans[0].field, "name");
  assert.match(failedSpans[0].reason, /Reserve delivery slots/);
  assert.deepEqual(keptAbstractions, []);
});

test("should refuse the inner abstractions too when the name of their enclosing abstraction is refused", () => {
  // given
  const reservation = createAbstraction({ id: "design:/reserve", name: "Reserve" });
  const slots = createAbstraction({ id: "design:/reserve/slots", name: "Get delivery slots", enclosingAbstractionId: "design:/reserve" });
  const check = createCheck([reservation, slots]);

  // when
  const failedAbstractionIds = check.listFailedSpans().map(failed => failed.abstractionId);

  // then
  assert.deepEqual(failedAbstractionIds, ["design:/reserve", "design:/reserve/slots"]);
  assert.deepEqual(check.createAbstractionsFileWithoutTheFailedSpans().abstractions, []);
});

test("should drop a visible part, internals and a limit that do not stand in their lines and keep the abstraction", () => {
  // given
  const abstraction = createAbstraction({
    visiblePart: createStatedText("returns the busy slots"),
    internals: createStatedText("returns the free delivery slots for a postcode"),
    limits: [createStatedText("for 30 minutes"), createStatedText("for 45 minutes")],
  });
  const check = createCheck([abstraction, createAbstraction({ id: "design:/other", name: "Other" })]);

  // when
  const failedSpans = check.listFailedSpans();
  const keptAbstraction = check.createAbstractionsFileWithoutTheFailedSpans().abstractions.find(kept => kept.id === "design:/get-delivery-slots");

  // then
  assert.deepEqual(failedSpans.filter(failed => failed.abstractionId === "design:/get-delivery-slots").map(failed => failed.field), ["visiblePart", "limits"]);
  assert.equal(keptAbstraction.visiblePart, undefined);
  assert.equal(keptAbstraction.internals.text, "returns the free delivery slots for a postcode");
  assert.deepEqual(keptAbstraction.limits.map(limit => limit.text), ["for 30 minutes"]);
});

test("should drop a decision that does not stand in its lines and keep the abstraction", () => {
  // given
  const abstraction = createAbstraction({ decision: createStatedText("A service reads the data of another service only through the operations of that service") });
  const check = createCheck([abstraction]);

  // when
  const failedSpans = check.listFailedSpans();
  const keptAbstraction = check.createAbstractionsFileWithoutTheFailedSpans().abstractions[0];

  // then
  assert.deepEqual(listFieldsOfTheFailedSpans(failedSpans), ["decision"]);
  assert.equal(keptAbstraction.decision, undefined);
  assert.equal(keptAbstraction.name, "Get delivery slots");
});

test("should keep a decision that stands in its lines", () => {
  // given
  const place = createPlace(76, 76, "AD-1 — Each service writes only its own tables");
  const abstraction = createAbstraction({ decision: createStatedText("A service reads the data of another service only through the operations of that service", place) });
  const check = createCheck([abstraction]);

  // when
  const failedSpans = check.listFailedSpans();

  // then
  assert.deepEqual(failedSpans, []);
});

test("should drop a source word that does not stand in any place of the abstraction", () => {
  // given
  const check = createCheck([createAbstraction({ sourceWord: createStatedText("endpoint") })]);

  // when
  const failedSpans = check.listFailedSpans();
  const keptAbstraction = check.createAbstractionsFileWithoutTheFailedSpans().abstractions[0];

  // then
  assert.deepEqual(listFieldsOfTheFailedSpans(failedSpans), ["sourceWord"]);
  assert.equal(keptAbstraction.sourceWord, undefined);
});

test("should drop a relation whose span does not stand in its lines and keep the one that does", () => {
  // given
  const abstractions = [createAbstraction({ id: "design:/order-service", name: "Get delivery slots" }), createAbstraction({ id: "design:/order-shipped", name: "Get delivery slots" })];
  const standing = createRelation();
  const failing = createRelation({ relation: "writes", text: "the Billing Service sends this event" });
  const check = createCheck(abstractions, [failing, standing]);

  // when
  const failedSpans = check.listFailedSpans();
  const keptRelations = check.createAbstractionsFileWithoutTheFailedSpans().relations;

  // then
  assert.deepEqual(failedSpans.map(failed => [failed.abstractionId, failed.field]), [["design:/order-service", "relation"]]);
  assert.match(failedSpans[0].reason, /Billing Service/);
  assert.deepEqual(keptRelations, [standing]);
});

test("should drop a relation when 1 of its ends was refused", () => {
  // given
  const refused = createAbstraction({ id: "design:/order-service", name: "Reserve" });
  const kept = createAbstraction({ id: "design:/order-shipped", name: "Get delivery slots" });
  const check = createCheck([refused, kept], [createRelation()]);

  // when
  const failedSpans = check.listFailedSpans();
  const file = check.createAbstractionsFileWithoutTheFailedSpans();

  // then
  assert.deepEqual(failedSpans.map(failed => failed.field), ["name", "relation"]);
  assert.deepEqual(file.abstractions.map(abstraction => abstraction.id), ["design:/order-shipped"]);
  assert.deepEqual(file.relations, []);
});

const createCheckOfAChange = change => createCheck([createAbstraction()], [], [change]);

const SLOTS_ID = "design:/get-delivery-slots";

test("should drop a change that has no line stating it", () => {
  // given
  const check = createCheckOfAChange(createChange(SLOTS_ID, "modified"));

  // when
  const failedSpans = check.listFailedSpans();
  const keptChanges = check.createAbstractionsFileWithoutTheFailedSpans().changes;

  // then
  assert.deepEqual(listFieldsOfTheFailedSpans(failedSpans), ["changes[0].statements"]);
  assert.deepEqual(keptChanges, []);
});

test("should leave out the whole change when its first line does not stand in its lines", () => {
  // given
  const statements = [createStatedText("removes the slots"), createStatedText("Get delivery slots")];
  const check = createCheckOfAChange(createChange(SLOTS_ID, "removed", undefined, { statements }));

  // when
  const failedSpans = check.listFailedSpans();
  const keptChanges = check.createAbstractionsFileWithoutTheFailedSpans().changes;

  // then
  assert.deepEqual(listFieldsOfTheFailedSpans(failedSpans), ["changes[0].statements"]);
  assert.deepEqual(keptChanges, []);
});

test("should drop a further line of a change that does not stand in its lines and keep its kind", () => {
  // given
  const statements = [createStatedText("Get delivery slots"), createStatedText("removes the slots")];
  const check = createCheckOfAChange(createChange(SLOTS_ID, "created", undefined, { statements }));

  // when
  const failedSpans = check.listFailedSpans();
  const keptChanges = check.createAbstractionsFileWithoutTheFailedSpans().changes;

  // then
  assert.deepEqual(listFieldsOfTheFailedSpans(failedSpans), ["changes[0].statements"]);
  assert.deepEqual(keptChanges, [{ abstractionId: SLOTS_ID, kind: "created", statements: [statements[0]] }]);
});

test("should refuse a line of a change that has no kind", () => {
  // given
  const check = createCheckOfAChange(createChange(SLOTS_ID, undefined, createStatedText("Get delivery slots")));

  // when
  const failedSpans = check.listFailedSpans();

  // then
  assert.match(failedSpans[0].reason, /holds "statements" and no "kind"/);
  assert.deepEqual(check.createAbstractionsFileWithoutTheFailedSpans().changes, []);
});

test("should refuse the places of a source that is not among the source texts", () => {
  // given
  const abstraction = createAbstraction({ namePlace: { source: "other.md", heading: "Delivery Service", fromLine: 57, toLine: 57 } });
  const check = createCheck([abstraction]);

  // when
  const failedSpans = check.listFailedSpans();

  // then
  assert.equal(failedSpans[0].field, "name");
  assert.match(failedSpans[0].reason, /other\.md/);
});

test("should state a text that differs only by case, white space and markdown marks", () => {
  // given
  const lines = ["- **Place order:** checks that  every cart line", "  is still on sale."];
  const place = createPlace(1, 2);

  // when
  const isStated = isStatedInTheLines("place ORDER", lines, place);
  const isLinkTextStated = isStatedInTheLines("see the plan", ["See [the plan](plan.md) first"], createPlace(1));

  // then
  assert.equal(isStated, true);
  assert.equal(isLinkTextStated, true);
});

test("should not state a text when its lines are out of the source or empty", () => {
  // given
  const lines = ["Place order"];

  // when
  const isStatedOutside = isStatedInTheLines("Place order", lines, createPlace(2, 2));
  const isEmptyStated = isStatedInTheLines("", lines, createPlace(1));

  // then
  assert.equal(isStatedOutside, false);
  assert.equal(isEmptyStated, false);
});

test("should find a name with a space in the lines when the source holds a line break mark there", () => {
  // given
  const sourceLines = ["participant S as Order<br/>service", "database \"Order\\ntable\" as DB"];
  const place = createPlace(1, 2);

  // when
  const isEachNameStated = ["Order service", "Order table", "Order shelf"].map(name => isStatedInTheLines(name, sourceLines, place));

  // then
  assert.deepEqual(isEachNameStated, [true, true, false]);
});

test("should leave out the whole change and report every line when its first line does not stand in its lines", () => {
  // given
  const statements = [createStatedText("removes the slots"), createStatedText("Get delivery slots")];
  const check = createCheckOfAChange(createChange(SLOTS_ID, "removed", undefined, { statements }));

  // when
  const leftOutSpans = check.listLeftOutSpans();
  const keptChanges = check.createAbstractionsFileWithoutTheFailedSpans().changes;

  // then
  assert.deepEqual(leftOutSpans.map(({ field, text }) => [field, text]), [["changes[0].statements", "removes the slots"], ["changes[0].statements", "Get delivery slots"]]);
  assert.deepEqual(keptChanges, []);
});

test("should fail a limit that stands before the declared type in the order of their lines", () => {
  // given
  const abstraction = createAbstraction({ limits: [createStatedText("for 45 minutes", createPlace(57))], declaredTypes: [createStatedText("fee MONEY", createPlace(58))] });

  // when
  const failedSpans = createCheck([abstraction]).listFailedSpans();

  // then
  assert.deepEqual(listFieldsOfTheFailedSpans(failedSpans), ["limits", "declaredTypes"]);
});

for (const [condition, change, field, reason] of [
  ["it has a kind and no line", createChange(SLOTS_ID, "modified"), "changes[0].statements", /holds the "kind" "modified" and no "statements"/],
  ["it has a line and no kind", createChange(SLOTS_ID, undefined, createStatedText("Get delivery slots")), "changes[0].kind", /holds "statements" and no "kind"/],
]) {
  test(`should name the field that a writer has when ${condition}`, () => {
    // when
    const failedSpans = createCheckOfAChange(change).listFailedSpans();

    // then
    assert.equal(failedSpans[0].field, field);
    assert.match(failedSpans[0].reason, reason);
  });
}
