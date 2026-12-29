import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { DOCUMENT_SCRIPTS_FOLDER, createAbstraction, createHeading, createReading, createRelation, createText } from "./joinFixture.mjs";

const { ReadingOrigin, joinThings } = await import(path.join(DOCUMENT_SCRIPTS_FOLDER, "join/ThingJoin.mjs"));
const { joinRelations } = await import(path.join(DOCUMENT_SCRIPTS_FOLDER, "join/RelationJoin.mjs"));

const HEADINGS = [createHeading("document:/", "Cheese shop", 1)];

const CART_AND_ORDER_TABLE = [createAbstraction("c", "Cart service", 5), createAbstraction("o", "Order table", 5)];

const joinTheRelations = readings => {
  const { things } = joinThings(readings, HEADINGS);
  const { relations, unresolvedRelations } = joinRelations(readings, things, HEADINGS);
  const findName = ref => things.find(thing => thing.ref === ref).name;
  return { relations: relations.map(relation => [findName(relation.fromRef), relation.relation, findName(relation.toRef), relation.text]), unresolvedRelations };
};

test("should join the ends by name and keep 1 of 2 equal relations", () => {
  // given
  const readings = [
    createReading(ReadingOrigin.BLOCK, CART_AND_ORDER_TABLE, [createRelation("writes", "c", "o", "saves the order", 5)]),
    createReading(ReadingOrigin.BLOCK, [createAbstraction("a", "cart-service", 8), createAbstraction("b", "order table", 8)], [createRelation("writes", "a", "b", "saves the order", 8)]),
  ];

  // when
  const { relations } = joinTheRelations(readings);

  // then
  assert.deepEqual(relations, [["Cart service", "writes", "Order table", "saves the order"]]);
});

test("should keep 2 writes of 1 writer when their texts differ", () => {
  // given
  const readings = [
    createReading(ReadingOrigin.SENTENCE, CART_AND_ORDER_TABLE, [
      createRelation("writes", "c", "o", "saves the order", 6),
      createRelation("writes", "c", "o", "removes the order", 7),
    ]),
  ];

  // when
  const { relations } = joinTheRelations(readings);

  // then
  assert.equal(relations.length, 2);
});

test("should write on the table too when a relation writes on a column", () => {
  // given
  const readings = [
    createReading(
      ReadingOrigin.BLOCK,
      [
        createAbstraction("c", "Cart service", 4),
        createAbstraction("orders", "orders", 5, { sourceWord: createText("TABLE", 5) }),
        createAbstraction("status", "status", 6, { enclosingKey: "orders" }),
      ],
      [createRelation("writes", "c", "status", "sets the status", 8)],
    ),
  ];

  // when
  const { relations } = joinTheRelations(readings);

  // then
  assert.deepEqual(relations.map(([, , to]) => to), ["status", "orders"]);
});

for (const [condition, ownershipsOfTheField, expectedWrittenNames] of [
  ["the writer is the stated owner of the column", [createRelation("owns", "s", "status", "only Shipping changes the parcel status", 7)], ["parcel status"]],
  ["the column has no stated owner", [], ["parcel status", "orders"]],
]) {
  test(`should write on ${expectedWrittenNames.join(" and ")} when ${condition}`, () => {
    // given
    const abstractions = [
      createAbstraction("o", "Order service", 3),
      createAbstraction("s", "Shipping", 4),
      createAbstraction("orders", "orders", 5, { sourceWord: createText("TABLE", 5) }),
      createAbstraction("status", "parcel status", 6, { enclosingKey: "orders" }),
    ];
    const ownershipOfTheTable = createRelation("owns", "o", "orders", "the orders", 3);
    const write = createRelation("writes", "s", "status", "sets the parcel status", 8);

    // when
    const { relations } = joinTheRelations([createReading(ReadingOrigin.BLOCK, abstractions, [ownershipOfTheTable, ...ownershipsOfTheField, write])]);

    // then
    assert.deepEqual(relations.filter(([, relation]) => relation === "writes").map(([, , to]) => to), expectedWrittenNames);
  });
}

test("should drop the write on the table when the same sentence states it beside the write of the owner of the column", () => {
  // given
  const abstractions = [
    createAbstraction("s", "Shipping", 4),
    createAbstraction("orders", "orders", 5, { sourceWord: createText("TABLE", 5) }),
    createAbstraction("status", "parcel status", 6, { enclosingKey: "orders" }),
  ];
  const statedRelations = [
    createRelation("owns", "s", "status", "only Shipping changes the parcel status", 7),
    createRelation("writes", "s", "status", "sets the parcel status in orders", 8),
    createRelation("writes", "s", "orders", "sets the parcel status in orders", 8),
    createRelation("writes", "s", "orders", "removes old orders", 9),
  ];

  // when
  const { relations } = joinTheRelations([createReading(ReadingOrigin.BLOCK, abstractions, statedRelations)]);

  // then
  assert.deepEqual(relations.filter(([, relation]) => relation === "writes").map(([, , to, text]) => [to, text]), [
    ["parcel status", "sets the parcel status in orders"],
    ["orders", "removes old orders"],
  ]);
});

test("should read an arrow that got no word as depends", () => {
  // given
  const readings = [createReading(ReadingOrigin.BLOCK, CART_AND_ORDER_TABLE, [createRelation(undefined, "c", "o", "for the cart", 6)])];

  // when
  const { relations } = joinTheRelations(readings);

  // then
  assert.deepEqual(relations, [["Cart service", "depends", "Order table", "for the cart"]]);
});

test("should list a relation whose end has no abstraction", () => {
  // given
  const readings = [createReading(ReadingOrigin.BLOCK, CART_AND_ORDER_TABLE, [createRelation("calls", "c", "x", "asks", 9)])];

  // when
  const { relations, unresolvedRelations } = joinTheRelations(readings);

  // then
  assert.deepEqual(relations, []);
  assert.deepEqual(unresolvedRelations.map(unresolved => [unresolved.end, unresolved.name]), [["to", "x"]]);
});

test("should keep an equal relation of a second heading only when it is a write", () => {
  // given
  const headings = [...HEADINGS, createHeading("document:/today", "Today", 4, "document:/"), createHeading("document:/target", "Target", 7, "document:/")];
  const relationsOfEachHeading = [5, 8].flatMap(line => [createRelation("writes", "c", "o", "saves the order", line), createRelation("calls", "c", "o", "asks for the order", line)]);
  const readings = [createReading(ReadingOrigin.SENTENCE, CART_AND_ORDER_TABLE, relationsOfEachHeading)];
  const { things } = joinThings(readings, headings);

  // when
  const { relations } = joinRelations(readings, things, headings);

  // then
  assert.deepEqual(relations.map(({ relation, place }) => [relation, place.fromLine]), [["writes", 5], ["calls", 5], ["writes", 8]]);
});
