import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ContextAbstractions } from "../../../../../plugins/laminar/skills/review/scripts/review/prepare/abstractions/ContextAbstractions.mjs";
import { createEnrichmentsOfTheRun } from "../../../../../plugins/laminar/skills/review/scripts/review/prepare/abstractions/EnrichmentsOfTheRun.mjs";
import { cutTheSlice } from "../../../../../plugins/laminar/skills/review/scripts/review/prepare/abstractions/slices/CodeSlice.mjs";
import { limitPlaces } from "../../../../../plugins/laminar/skills/review/scripts/review/prepare/abstractions/walks/decisions/SameDecisionWalk.mjs";
import { MAX_FRICTION_LINES, selectMethodFriction } from "../../../../../plugins/laminar/skills/review/scripts/review/prepare/abstractions/walks/testing/TestFrictionWalk.mjs";

const SERVICE_FILE = "shop/OrderService.java";

const PLACE_ORDER = { id: "A1", scale: "method", path: SERVICE_FILE, name: "placeOrder", innerAbstractions: [] };

const listEnrichments = (walkedFields, abstractionFields = {}) => createEnrichmentsOfTheRun({
  walked: { mode: "REPOSITORY", abstractions: [{ ...PLACE_ORDER, ...abstractionFields }], ...walkedFields },
  contextAbstractions: new ContextAbstractions(),
}).convertToJson().enrichments;

describe("enrichments of a run", () => {
  it("should give no enrichment when nothing was looked at", () => {
    assert.deepEqual(listEnrichments({}), []);
  });

  it("should give an empty enrichment when a search found nothing", () => {
    const [enrichment] = listEnrichments({}, { testFriction: [] });

    assert.deepEqual({ name: enrichment.name, items: enrichment.items }, { name: "testFriction", items: [] });
  });

  it("should say that a search looked at the patch only when the run reads a patch", () => {
    const [enrichment] = listEnrichments({ mode: "PATCH" }, { testFriction: [] });

    assert.deepEqual(enrichment.items, [{ role: "searchedOnlyThePatch" }]);
  });

  it("should name a method that the run holds nowhere as a context abstraction when a list is about it", () => {
    const contextAbstractions = new ContextAbstractions();
    const operation = { path: SERVICE_FILE, displayName: "OrderService#saveOrder", name: "saveOrder", from: 7, to: 9, side: "OUT", shape: "save(order)", lines: [{ line: 8, text: "orders.save(order);" }], decisionLines: [] };

    const file = createEnrichmentsOfTheRun({ walked: { mode: "REPOSITORY", abstractions: [], inOutOperations: [operation] }, contextAbstractions });

    const [enrichment] = file.convertToJson().enrichments;
    assert.deepEqual(enrichment.target.ids, contextAbstractions.list().map(({ abstraction }) => abstraction.id));
  });

  it("should name the sections that the slice has no room for", () => {
    const longLines = Array.from({ length: 200 }, (_, index) => `${index + 1}: ${"x".repeat(80)}`);

    const slice = cutTheSlice({ scale: "method", path: SERVICE_FILE }, { ownLines: longLines, typeHeads: longLines, fieldTypeHeads: longLines, callerLines: longLines, references: longLines });

    assert.ok(slice.leftOutSections.length > 0);
  });

  it("should count the places that no occurrence has room for", () => {
    const occurrence = (key, line) => ({ key, kind: "LITERAL", places: [{ path: SERVICE_FILE, line }] });

    const [kept] = limitPlaces(1, [occurrence("first", 1), occurrence("second", 2)]);

    assert.equal(kept.cutFromTheSearchCount, 1);
  });

  it("should keep the cut friction lines of the method kinds when the friction of a class was cut", () => {
    const leftOut = [{ kind: "PARTIAL_SUBSTITUTE" }, { kind: "SETUP_GREW" }];
    const classFriction = Object.assign(Array.from({ length: MAX_FRICTION_LINES }, () => ({ kind: "SETUP_GREW" })), { leftOut });

    assert.deepEqual(selectMethodFriction(classFriction).leftOut, [{ kind: "PARTIAL_SUBSTITUTE" }]);
  });
});
