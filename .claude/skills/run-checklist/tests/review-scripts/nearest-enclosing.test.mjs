import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { scripts } from "./scratch-change.mjs";

const { encloseByTheNearest } = await import(path.join(scripts, "review/prepare/abstractions/NearestEnclosing.mjs"));
const { putInTheOrderOfTheTree } = await import(path.join(scripts, "review/prepare/abstractions/OrderOfTheTree.mjs"));

const placeOf = fromLine => ({ source: "src/order.ts", fromLine, toLine: fromLine });

const FOLDER = Object.freeze({ id: "A1", scale: "module", name: "src/order", namePlace: placeOf(1), places: [placeOf(1)] });
const FILE = Object.freeze({ id: "context:order.ts", scale: "class", name: "order.ts", enclosingAbstractionId: "A1", reviewScope: "context only" });
const ORDER = Object.freeze({ id: "A2", scale: "class", name: "Order", namePlace: placeOf(5), places: [placeOf(5)], enclosingAbstractionId: "A1" });
const PRICE = Object.freeze({ id: "A3", scale: "method", name: "price", namePlace: placeOf(6), places: [placeOf(6)], enclosingAbstractionId: "A2" });

test("should enclose a type by its file, keep the shown names and list the type under its folder", () => {
  // when
  const { abstractions, listedUnderByIdMap } = encloseByTheNearest({ abstractions: [FOLDER, FILE, ORDER, PRICE], listedUnderByIdMap: new Map([["A2", {}]]) }, new Map([["A2", FILE.id]]));

  // then
  assert.deepEqual(abstractions, [FOLDER, FILE, { ...ORDER, enclosingAbstractionId: FILE.id, shownName: "Order" }, PRICE]);
  assert.deepEqual(listedUnderByIdMap.get("A2"), { listedUnderAbstractionId: "A1" });
});

test("should leave a link as it is when the nearer one does not stand inside the enclosing abstraction", () => {
  // given
  const elsewhere = { ...FILE, enclosingAbstractionId: undefined };

  // when
  const { abstractions } = encloseByTheNearest({ abstractions: [FOLDER, elsewhere, ORDER], listedUnderByIdMap: new Map([["A2", {}]]) }, new Map([["A2", FILE.id]]));

  // then
  assert.equal(abstractions.find(({ id }) => id === "A2").enclosingAbstractionId, "A1");
});

test("should put each abstraction right behind what encloses it", () => {
  // given
  const cart = { id: "A4", scale: "class", name: "Cart", namePlace: placeOf(9), places: [placeOf(9)], enclosingAbstractionId: "A1" };

  // when
  const ordered = putInTheOrderOfTheTree([FOLDER, ORDER, cart, PRICE]);

  // then
  assert.deepEqual(ordered.map(({ id }) => id), ["A1", "A2", "A3", "A4"]);
});
