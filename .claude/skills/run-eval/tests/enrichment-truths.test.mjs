import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { EnrichmentUntruth, findUntruthsOfTheEnrichments } from "../scripts/enrichment-truths.mjs";

const SERVICE_FILE = "shop/OrderService.java";

const SERVICE_LINES = ["class OrderService {", "  Order placeOrder(Cart cart) {", "    return orders.save(cart.toOrder());", "  }", "}"];

const SERVICE_METHOD = { id: "A1", scale: "method", name: "placeOrder", places: [{ source: SERVICE_FILE, fromLine: 2, toLine: 4 }] };

const createLine = (line, text) => ({ role: "line", place: { source: SERVICE_FILE, fromLine: line }, text });

const createSlice = (...lines) => ({ name: "slice", target: { ids: ["A1"] }, items: [{ role: "section", name: "ownLines", items: lines }] });

const listUntruthKinds = (enrichments, mode = "REPOSITORY") => findUntruthsOfTheEnrichments({ abstractions: [SERVICE_METHOD] }, { enrichments }, { mode, readSourceLines: () => SERVICE_LINES })
  .untruths.map(({ kind }) => kind);

describe("enrichment truth check", () => {
  it("should find nothing when each text stands in its source at its line", () => {
    const kinds = listUntruthKinds([createSlice(createLine(2, "  Order placeOrder(Cart cart) {"), createLine(3, "return orders.save(…"))]);

    assert.deepEqual(kinds, []);
  });

  it("should compare no text with a line that the copy of a patch leaves empty", () => {
    const { untruths } = findUntruthsOfTheEnrichments({ abstractions: [SERVICE_METHOD] }, { enrichments: [createSlice(createLine(2, "  Order placeOrder(Cart cart) {"))] }, { mode: "PATCH", readSourceLines: () => ["", ""] });

    assert.equal(untruths.some(({ kind }) => kind === EnrichmentUntruth.TEXT_IS_NOT_IN_ITS_SOURCE), false);
  });

  it("should tell of a text when its line is 1 too low", () => {
    const kinds = listUntruthKinds([createSlice(createLine(3, "  Order placeOrder(Cart cart) {"))]);

    assert.deepEqual(kinds, [EnrichmentUntruth.TEXT_IS_NOT_IN_ITS_SOURCE]);
  });

  it("should tell of a target when no abstraction has its id", () => {
    const slice = createSlice(createLine(3, "return orders.save(cart.toOrder());"));

    const kinds = listUntruthKinds([slice, { name: "openConstructs", target: { ids: ["A9"] }, items: [] }]);

    assert.deepEqual(kinds, [EnrichmentUntruth.TARGET_IS_NO_ABSTRACTION]);
  });

  it("should tell of a judged abstraction when it has no slice", () => {
    const kinds = listUntruthKinds([]);

    assert.deepEqual(kinds, [EnrichmentUntruth.MISSING_ENRICHMENT]);
  });

  it("should tell of a search when it does not say that it looked at a patch only", () => {
    const kinds = listUntruthKinds([createSlice(createLine(3, "return orders.save(cart.toOrder());"))], "PATCH");

    assert.deepEqual(kinds, [EnrichmentUntruth.PATCH_SEARCH_NOT_SAID]);
  });
});
