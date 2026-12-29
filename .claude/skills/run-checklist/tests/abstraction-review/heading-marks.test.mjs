import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createAbstraction, createAbstractionsFile, REVIEW_DOCUMENT_SCRIPTS_FOLDER } from "./abstractionsFixture.mjs";

const { mustBeOpened, namesTheSubject } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "../abstractions/Abstraction.mjs"));
const { createFileWithTheMarksOfTheHeadings } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "extract/abstractions-file/MarksOfTheHeadings.mjs"));

const SHOP_LINES = ["# Shop", "", "## Order service", "", "It keeps orders."];

const createPlaceOfTheHeading = (heading, line) => ({ source: "design.md", heading, fromLine: line, toLine: line });

const createNamed = (id, name, heading, line, overrides) => createAbstraction({ id, name, namePlace: createPlaceOfTheHeading(heading, line), ...overrides });

const TITLE = createNamed("document:/", "Shop", "Shop", 1);

const HEADING = createNamed("document:/order-service", "Order service", "Order service", 3, { enclosingAbstractionId: "document:/" });

const DESIGN_THING = createNamed("design:/order-service", "Order service", "Order service", 3);

const listMarkedIds = (abstractions, lines = SHOP_LINES) =>
  createFileWithTheMarksOfTheHeadings(createAbstractionsFile(abstractions), new Map([["design.md", lines]])).abstractions
    .filter(abstraction => namesTheSubject(abstraction) && mustBeOpened(abstraction))
    .map(({ id }) => id);

for (const [order, abstractions] of [["before", [TITLE, DESIGN_THING, HEADING]], ["after", [TITLE, HEADING, DESIGN_THING]]]) {
  test(`should mark the abstraction that the heading above encloses when a design thing of its name stands ${order} it`, () => {
    assert.deepEqual(listMarkedIds(abstractions), ["document:/", "document:/order-service"]);
  });
}

test("should mark none of 2 abstractions of a heading line when the heading above encloses neither", () => {
  assert.deepEqual(listMarkedIds([TITLE, DESIGN_THING, { ...DESIGN_THING, id: "design:/order-service~2" }]), ["document:/"]);
});

test("should skip an abstraction with a scale when it is named by the heading of its line", () => {
  assert.deepEqual(listMarkedIds([TITLE, { ...DESIGN_THING, scale: "module" }]), ["document:/"]);
});

test("should mark the only abstraction of a title line, such as a skill named by its title", () => {
  const skill = createNamed("design:/ship-orders", "ship-orders", "ship-orders", 1);

  assert.deepEqual(listMarkedIds([skill], ["# ship-orders", "", "Packs paid orders."]), ["design:/ship-orders"]);
});

test("should leave the name of a skill as a promise when it stands at the name line of its front matter", () => {
  const skill = createNamed("design:/ship-orders", "ship-orders", "", 2);

  assert.deepEqual(listMarkedIds([skill], ["---", "name: ship-orders", "---", "# ship-orders", "", "Packs paid orders."]), []);
});

test("should leave the name of a skill as a promise when a person says that it does not name the subject", () => {
  const skill = createNamed("design:/ship-orders", "ship-orders", "ship-orders", 1, { naming: { namesTheSubject: false } });

  assert.deepEqual(listMarkedIds([skill], ["# ship-orders", "", "Packs paid orders."]), []);
});

test("should mark the untitled root of a text with no title", () => {
  const root = createNamed("document:/", "", "", 1, { places: [] });
  const service = createNamed("design:/order-service", "order service", "", 1);

  assert.deepEqual(listMarkedIds([root, service], ["The order service keeps orders."]), ["document:/"]);
});

const ROOT = createNamed("document:/", "Shop", "Shop", 1);

const DESIGN_SHOP = createNamed("design:/shop", "Shop", "Shop", 1);

for (const [order, atTheTitle] of [["before", [ROOT, DESIGN_SHOP]], ["after", [DESIGN_SHOP, ROOT]]]) {
  test(`should mark the abstraction of a title line that encloses a heading below it when it stands ${order} a design thing of its name`, () => {
    assert.deepEqual(listMarkedIds([...atTheTitle, HEADING]), ["document:/", "document:/order-service"]);
  });
}

test("should mark neither abstraction of a title line when both enclose a heading below it", () => {
  const shopLines = ["# Shop", "", "## Order service", "", "## Courier"];
  const courier = createNamed("design:/shop/courier", "Courier", "Courier", 5, { enclosingAbstractionId: "design:/shop" });

  assert.deepEqual(listMarkedIds([ROOT, DESIGN_SHOP, HEADING, courier], shopLines), ["document:/order-service", "design:/shop/courier"]);
});
