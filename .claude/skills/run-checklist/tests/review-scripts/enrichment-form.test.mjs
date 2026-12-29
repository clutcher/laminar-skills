import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";

const scripts = path.resolve(import.meta.dirname, "../../../../../plugins/laminar/skills/review/scripts");

const { TargetAbstractionIds } = await import(path.join(scripts, "abstractions/TargetAbstractionIds.mjs"));
const { EnrichmentDeclaration } = await import(path.join(scripts, "enrichments/EnrichmentDeclaration.mjs"));
const { ANY_NUMBER_OF_TIMES } = await import(path.join(scripts, "enrichments/EnrichmentItems.mjs"));
const { EnrichmentStop } = await import(path.join(scripts, "enrichments/EnrichmentStop.mjs"));
const { EnrichmentsFile } = await import(path.join(scripts, "enrichments/file/EnrichmentsFile.mjs"));
const { POSSIBLY_THE_SAME } = await import(path.join(scripts, "enrichments/declarations/PossiblyTheSame.mjs"));

const SHIPMENTS_OF_AN_ORDER = new EnrichmentDeclaration("shipmentsOfAnOrder", {
  shipment: {
    times: ANY_NUMBER_OF_TIMES,
    has: ["name"],
    mayHave: ["value"],
    items: { parcel: { has: ["text"] }, note: { mayBeMissing: true, has: ["text"] } },
  },
  searchedCarriers: { mayBeMissing: true, has: ["value"] },
});

const createShipment = (items = [{ role: "parcel", text: "a box" }]) => ({ role: "shipment", name: "Shipment", items });

const createContent = (items, overrides) => ({ enrichments: [{ name: "shipmentsOfAnOrder", target: { ids: ["A1", "A2"] }, items, ...overrides }] });

const readFile = content => EnrichmentsFile.createFromJson(content, [SHIPMENTS_OF_AN_ORDER]);

for (const [fault, content, namedFault] of [
  ["an item has a role that is not declared", createContent([{ role: "shipmnet", name: "Shipment" }]), 'the role "shipmnet"'],
  ["a role stands under the wrong item", createContent([createShipment([{ role: "parcel", text: "a box" }, { role: "searchedCarriers", value: 1 }])]), 'the role "searchedCarriers"'],
  ["the enrichment lacks a role that may not be missing", createContent([{ role: "searchedCarriers", value: 2 }]), 'lacks the role "shipment"'],
  ["an item lacks a role that may not be missing", createContent([createShipment([{ role: "note", text: "fragile" }])]), 'lacks the role "parcel"'],
  ["an item lacks a field of its role", createContent([createShipment([{ role: "parcel" }])]), 'lacks the field "text"'],
  ["an item holds a field that its declaration does not name", createContent([{ ...createShipment(), kind: "express" }]), 'the field "kind"'],
  ["a text is no text", createContent([createShipment([{ role: "parcel", text: 4 }])]), 'the field "text"'],
  ["no declaration has the name", createContent([], { name: "shipmentsOfACart" }), '"shipmentsOfACart"'],
  ["the target holds 1 id 2 times", createContent([], { target: { ids: ["A1", "A1"] } }), "different ids"],
]) {
  test(`should stop and name the enrichment and the fault when ${fault}`, () => {
    // when
    const read = () => readFile(content);

    // then
    assert.throws(read, error => error instanceof EnrichmentStop && error.message.includes(namedFault) && /enrichment|enrichments\[0\]/.test(error.message));
  });
}

test("should name the target when an item has a role that is not declared", () => {
  // when
  const read = () => readFile(createContent([{ role: "cart" }]));

  // then
  assert.throws(read, /the enrichment "shipmentsOfAnOrder" about \["A1","A2"\]/);
});

test("should pass an enrichment with no items when its declaration has a role that may not be missing", () => {
  // when
  const enrichments = readFile(createContent([]));

  // then
  assert.equal(enrichments.findEnrichment(SHIPMENTS_OF_AN_ORDER, new TargetAbstractionIds(["A1", "A2"])).items.isEmpty(), true);
});

test("should leave out an empty list of items when the enrichment is written", () => {
  // given
  const declaration = new EnrichmentDeclaration("cartsOfAShop", { cart: {} });

  // when
  const enrichments = EnrichmentsFile.createFromJson({ enrichments: [{ name: "cartsOfAShop", items: [{ role: "cart", items: [] }] }] }, [declaration]);

  // then
  assert.deepEqual(enrichments.convertToJson().enrichments[0], { name: "cartsOfAShop", items: [{ role: "cart" }] });
});

test("should find the enrichment about 2 abstractions when the 2 ids are asked in the other order", () => {
  // given
  const enrichments = readFile(createContent([createShipment()]));

  // when
  const found = enrichments.findEnrichment(SHIPMENTS_OF_AN_ORDER, new TargetAbstractionIds(["A2", "A1"]));

  // then
  assert.equal(found.items.findByRole("shipment").name, "Shipment");
});

test("should give no enrichment when nobody looked about that target", () => {
  // given
  const enrichments = readFile(createContent([]));

  // when
  const found = enrichments.findEnrichment(SHIPMENTS_OF_AN_ORDER, new TargetAbstractionIds(["A1"]));

  // then
  assert.equal(found, undefined);
});

for (const [method, role] of [["findByRole", "parcle"], ["listByRole", "shipment"]]) {
  test(`should stop and name the role when ${method} asks for "${role}" under a shipment`, () => {
    // given
    const enrichments = readFile(createContent([createShipment()]));
    const shipment = enrichments.findEnrichment(SHIPMENTS_OF_AN_ORDER, new TargetAbstractionIds(["A1", "A2"])).items.findByRole("shipment");

    // when
    const read = () => shipment.items[method](role);

    // then
    assert.throws(read, error => error instanceof EnrichmentStop && error.message.includes(`"${role}"`));
  });
}

test("should stop on a second enrichment with the same name about the same ids", () => {
  // given
  const enrichment = createContent([]).enrichments[0];

  // when
  const read = () => readFile({ enrichments: [enrichment, { ...enrichment, target: { ids: ["A2", "A1"] } }] });

  // then
  assert.throws(read, /stands 2 times about the same target/);
});

test("should stop when an enrichment about the whole run holds a target", () => {
  // given
  const declaration = new EnrichmentDeclaration("cartsOfAShop", { cart: {} }, { targetIdCount: 0 });

  // when
  const create = () => declaration.createEnrichment([], new TargetAbstractionIds(["A1"]));

  // then
  assert.throws(create, /takes no target/);
});

test("should list the placed texts of all items in the order of the items", () => {
  // given
  const place = { source: "order.md", heading: "Order", fromLine: 2, toLine: 2 };
  const enrichments = readFile(createContent([createShipment([{ role: "parcel", text: "a box" }]), createShipment([{ role: "parcel", text: "a bag" }])]));
  const declaration = new EnrichmentDeclaration("linesOfAnOrder", { line: { times: ANY_NUMBER_OF_TIMES, has: ["place", "text"], items: { cell: { has: ["text", "place"] } } } });

  // when
  const texts = declaration.createEnrichment([{ role: "line", place, text: "first", items: [{ role: "cell", place, text: "inner" }] }, { role: "line", place, text: "second", items: [{ role: "cell", place, text: "last" }] }]).items.listPlacedTexts();

  // then
  assert.deepEqual(texts.map(({ text }) => text), ["first", "inner", "second", "last"]);
  assert.deepEqual(enrichments.listEnrichments(SHIPMENTS_OF_AN_ORDER)[0].items.listPlacedTexts(), []);
});

for (const [fault, content, namedPlace] of [
  ["the second item of an item", createContent([createShipment(), createShipment([{ role: "parcel", text: "a box" }, { role: "note" }])]), "at items[1].items[1]"],
  ["an item that lacks a role", createContent([createShipment([])]), "at items[0]"],
]) {
  test(`should name the place of the item when the fault stands in ${fault}`, () => {
    // when
    const read = () => readFile(content);

    // then
    assert.throws(read, error => error instanceof EnrichmentStop && error.message.includes(namedPlace));
  });
}

const createPair = memberIds => ({ role: "pair", items: [...memberIds.map(recordId => ({ role: "member", recordId })), { role: "reason", value: "the plural of 1 word" }] });

const REASON = { role: "reason", value: "another reason" };

for (const [fault, content, namedFault] of [
  ["a role that stands once stands 2 times", createContent([createShipment([{ role: "parcel", text: "a box" }, { role: "note", text: "fragile" }, { role: "note", text: "heavy" }])]), 'must hold 1 item of the role "note" and holds 2'],
  ["a role that may not be missing stands 2 times", createContent([createShipment([{ role: "parcel", text: "a box" }, { role: "parcel", text: "a bag" }])]), 'must hold 1 item of the role "parcel" and holds 2'],
]) {
  test(`should stop when ${fault}`, () => {
    // when
    const read = () => readFile(content);

    // then
    assert.throws(read, error => error instanceof EnrichmentStop && error.message.includes(namedFault));
  });
}

for (const [fault, pair, namedFault] of [
  ["a pair holds 1 member", createPair(["A1"]), 'must hold 2 items of the role "member" and holds 1'],
  ["a pair holds 3 members", createPair(["A1", "A2", "A3"]), 'must hold 2 items of the role "member" and holds 3'],
  ["a pair holds 2 reasons", { role: "pair", items: [...createPair(["A1", "A2"]).items, REASON] }, 'must hold 1 item of the role "reason" and holds 2'],
]) {
  test(`should stop when ${fault}`, () => {
    // when
    const read = () => EnrichmentsFile.createFromJson({ enrichments: [{ name: "possiblyTheSame", items: [pair] }] }, [POSSIBLY_THE_SAME]);

    // then
    assert.throws(read, error => error instanceof EnrichmentStop && error.message.includes(namedFault));
  });
}
