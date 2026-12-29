import test from "node:test";
import assert from "node:assert/strict";
import { answerTheReview } from "./answered-review-fixture.mjs";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";
import { extractedChange, removeScratchRepositories } from "./scratch-change.mjs";
import { readSliceSection, writeTextForTheChecks } from "./slices-of-the-judges.mjs";

test.after(removeScratchRepositories);

const SECTION = "sameWordTypes";
const SHOP = "shop/src/main/java/com/example/shop";
const SCHEMA = "shop/src/main/resources/graphql/schema.graphqls";
const PAID_ORDER = `${SHOP}/payment/PaidOrder.java`;

const recordOf = (name, components = "String id, int total") => [`package com.example.shop;`, "", `public record ${name}(${components}) {`, "}"];

const serviceOf = name => ["package com.example.shop;", "", `public class ${name} {`, "", "    private final String region;", "", `    public ${name}(String region) {`, "        this.region = region;", "    }", "}"];

const fileOf = (name, folder = "order") => `${SHOP}/${folder}/${name}.java`;

const baseOf = (...names) => Object.fromEntries(names.map(name => [fileOf(name), recordOf(name)]));

const findClass = (tree, name) => tree.listEveryAbstraction().find(given => given.name === name && given.scale === "CLASS");

const sectionOf = (tree, name) => (findClass(tree, name).slice.sections.find(section => section.section === SECTION) || { lines: [] }).lines;

const showBeside = (base, change, name = "PaidOrder") => sectionOf(extractedChange(base, change), name);

const headLineOf = (name, folder) => `${fileOf(name, folder)}:3: ${recordOf(name)[2]}`;

test("should show the unchanged order last in the slice of a paid order that the change adds", () => {
  // given
  const base = baseOf("Order", "Customer");

  // when
  const tree = extractedChange(base, { [PAID_ORDER]: recordOf("PaidOrder") });

  // then
  assert.deepEqual(findClass(tree, "PaidOrder").slice.sections.at(-1), { section: SECTION, lines: [headLineOf("Order")] });
});

test("should show no type beside a class that the change adds with no field, changes or keeps in test code", () => {
  // given
  const order = baseOf("Order");
  const paidOrder = { [PAID_ORDER]: recordOf("PaidOrder") };
  const widerPaidOrder = { [PAID_ORDER]: recordOf("PaidOrder", "String id, int total, int paid") };
  const testOrder = "shop/src/test/java/com/example/shop/PaidOrder.java";

  // when
  const shown = [
    showBeside(order, { [PAID_ORDER]: recordOf("PaidOrder", "") }),
    showBeside({ ...order, ...paidOrder }, widerPaidOrder),
    showBeside(order, { [testOrder]: recordOf("PaidOrder") }),
  ];

  // then
  assert.deepEqual(shown, [[], [], []]);
});

test("should leave out a type that the change edits, adds or keeps with no field, and a type of test code", () => {
  // given
  const base = { ...baseOf("Order"), [fileOf("OrderMark")]: recordOf("OrderMark", ""), "shop/src/test/java/com/example/shop/OrderSample.java": recordOf("OrderSample") };
  const change = { [PAID_ORDER]: recordOf("PaidOrder"), [fileOf("Order")]: recordOf("Order", "String id, int total, int paid"), [fileOf("OrderLine")]: recordOf("OrderLine") };

  // when
  const shown = showBeside(base, change);

  // then
  assert.deepEqual(shown, []);
});

test("should leave out a class that is named for its work and a type that shares only a word of many types", () => {
  // given
  const base = { ...baseOf("OrderItem", "CancelledOrder", "CustomerItem"), [fileOf("OrderService")]: serviceOf("OrderService"), [fileOf("OrderRepositoryUsingMemory")]: serviceOf("OrderRepositoryUsingMemory") };

  // when
  const shown = showBeside(base, { [PAID_ORDER]: recordOf("PaidOrder") });

  // then
  assert.deepEqual(shown, [headLineOf("OrderItem")]);
});

test("should show no type beside a class that the change names for its work", () => {
  // given
  const base = baseOf("Order");

  // when
  const shown = showBeside(base, { [fileOf("OrderService")]: serviceOf("OrderService") }, "OrderService");

  // then
  assert.deepEqual(shown, []);
});

test("should show at most 4 types with 8 lines each, the type that shares most words first and then by path", () => {
  // given
  const manyComponents = Array.from({ length: 10 }, (_, at) => `    int part${at}${at < 9 ? "," : ""}`);
  const longOrder = ["package com.example.shop;", "", "public record Order(", ...manyComponents, ") {", "}"];
  const base = { ...baseOf("OrderRow", "OrderView", "OrderInput"), [fileOf("PaidOrderView", "view")]: recordOf("PaidOrderView"), [fileOf("Order")]: longOrder };

  // when
  const shown = showBeside(base, { [PAID_ORDER]: recordOf("PaidOrder") });

  // then
  assert.equal(shown[0], headLineOf("PaidOrderView", "view"));
  assert.deepEqual(shown.slice(1, 9), longOrder.slice(2, 10).map((line, at) => `${fileOf("Order")}:${at + 3}: ${line.trim()}`));
  assert.deepEqual(shown.slice(9), [headLineOf("OrderInput"), headLineOf("OrderRow")]);
});

const SCHEMA_OF_THE_BASE = ["type Order {", "  id: ID!", "  total: Int!", "}"];

const PAID_ORDER_OF_THE_SCHEMA = ["", "type PaidOrder {", "  id: ID!", "  total: Int!", "}"];

const SCHEMA_OF_THE_CHANGE = [...SCHEMA_OF_THE_BASE, ...PAID_ORDER_OF_THE_SCHEMA];

const ORDER_LINES_OF_THE_SCHEMA = [`${SCHEMA}:1: type Order {`, `${SCHEMA}:2: id: ID!`, `${SCHEMA}:3: total: Int!`];

test("should show an unchanged type of the same schema file and no type of another language", () => {
  // given
  const base = { ...baseOf("Order"), [SCHEMA]: SCHEMA_OF_THE_BASE };

  // when
  const shown = showBeside(base, { [SCHEMA]: SCHEMA_OF_THE_CHANGE });

  // then
  assert.deepEqual(shown, ORDER_LINES_OF_THE_SCHEMA);
});

test("should give the section to both questions of the class judge and to no other judge and no screen", () => {
  // given
  const planned = planTheReviewOfAChange(baseOf("Order"), { [PAID_ORDER]: recordOf("PaidOrder") });
  const readBy = (judgeType, checkId) => readSliceSection(writeTextForTheChecks(planned, "PaidOrder", judgeType, [checkId]), SECTION).length > 0;

  // when
  const readByTheJudges = [readBy("judge-simplicity-class", "S2"), readBy("judge-simplicity-class", "S5"), readBy("judge-performance-abstraction", "P2"), readBy("judge-correctness-prevention", "CP3")];
  const batches = planned.listTextsOfTheScreenBatches().join("\n");

  // then
  assert.deepEqual(readByTheJudges, [true, true, false, false]);
  assert.ok(batches.includes("PaidOrder"));
  assert.equal(batches.includes(SECTION), false);
});

test("should place a finding on the added type and show the unchanged type to the refuter and the verifier", async () => {
  // given
  const planned = planTheReviewOfAChange({ [SCHEMA]: SCHEMA_OF_THE_BASE }, { [SCHEMA]: SCHEMA_OF_THE_CHANGE });
  const classCalls = planned.listJudgeCalls("judge-simplicity-class");
  const finding = { judgeCallId: classCalls[0].id, check: "S2", summary: "PaidOrder names the order that Order already is.", confidence: "high", evidence: [{ file: SCHEMA, lines: [1, 6] }] };

  // when
  const merged = await answerTheReview(planned, { findings: [finding], refutes: () => true });

  // then
  assert.deepEqual(classCalls.map(({ name }) => name), ["PaidOrder"]);
  assert.deepEqual(merged.groupsOfTheJudges.map(({ file, line }) => ({ file, line })), [{ file: SCHEMA, line: 6 }]);
  for (const role of ["refuter", "verifier"]) {
    const [text] = merged.listFilesOf(role);
    assert.ok(text.includes(["--- sameWordTypes", ...ORDER_LINES_OF_THE_SCHEMA].join("\n")));
  }
});
