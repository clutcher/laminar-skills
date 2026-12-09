import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { readShapeModel } = await import(path.join(scripts, "code/inputs/shape/ShapeModel.mjs"));
const { ShapeAbstractions } = await import(path.join(scripts, "review/prepare/abstractions/shape/ShapeAbstractions.mjs"));
const { selectSectionsReadByTheChecks } = await import(path.join(scripts, "review/prepare/selection/SectionsByCheck.mjs"));

const ORDERS = "src/main/java/org/shop/orders";
const SHIPPING_POLICY = `${ORDERS}/ShippingPolicy.java`;
const RETURN_POLICY = `${ORDERS}/ReturnPolicy.java`;

const SHIPPING_POLICY_IN_THE_TREE = [
  "package org.shop.orders;",
  "",
  "public class ShippingPolicy {",
  "    private static final Set<String> FREE_SHIPPING_COUNTRIES = Set.of(",
  "        \"DE\", \"AT\");",
  "",
  "    public boolean isShippingFree(Order order) {",
  "        return FREE_SHIPPING_COUNTRIES.contains(order.country());",
  "    }",
  "}",
];

const RETURN_POLICY_IN_THE_TREE = [
  "package org.shop.orders;",
  "",
  "public class ReturnPolicy {",
  "    private static final Set<String> FREE_RETURN_COUNTRIES = Set.of(\"DE\", \"AT\");",
  "}",
];

const THE_FREE_COUNTRIES_SHAPE = {
  version: 1,
  folders: [],
  classes: [
    {
      file: SHIPPING_POLICY, name: "ShippingPolicy",
      fields: [{ name: "FREE_SHIPPING_COUNTRIES", type: "Set<String>" }],
      methods: [{ name: "isShippingFree", parameters: [{ name: "order", type: "Order" }], returns: "boolean", uses: ["FREE_SHIPPING_COUNTRIES"], body: "return FREE_SHIPPING_COUNTRIES.contains(order.country());" }],
    },
    {
      file: RETURN_POLICY, name: "ReturnPolicy",
      fields: [{ name: "FREE_RETURN_COUNTRIES", type: "Set<String>" }],
      methods: [
        { name: "isReturnShippingFree", parameters: [{ name: "order", type: "Order" }], returns: "boolean", uses: ["isReturnedInTime", "isPaidInFull", "FREE_RETURN_COUNTRIES"], body: "return isReturnedInTime(order) && isPaidInFull(order) && FREE_RETURN_COUNTRIES.contains(order.country());" },
        { visibility: "private", name: "isReturnedInTime", parameters: [{ name: "order", type: "Order" }], returns: "boolean", uses: [], body: "return order.returnedAfterDays() <= 30;" },
        { visibility: "private", name: "isPaidInFull", parameters: [{ name: "order", type: "Order" }], returns: "boolean", uses: [] },
      ],
    },
  ],
};

const writeTheTree = () => {
  const repository = createTemporaryFolder("shape-free-countries-");
  fs.mkdirSync(path.join(repository, ORDERS), { recursive: true });
  fs.writeFileSync(path.join(repository, SHIPPING_POLICY), SHIPPING_POLICY_IN_THE_TREE.join("\n"));
  fs.writeFileSync(path.join(repository, RETURN_POLICY), RETURN_POLICY_IN_THE_TREE.join("\n"));
  return repository;
};

const listEveryAbstraction = abstractions => abstractions.flatMap(abstraction => [abstraction, ...listEveryAbstraction(abstraction.children)]);

const findTheMethodNamed = displayName => {
  const reviewAbstractions = new ShapeAbstractions(readShapeModel(THE_FREE_COUNTRIES_SHAPE), writeTheTree(), "free-countries.json").buildReviewAbstractions();
  return listEveryAbstraction(reviewAbstractions.abstractions).find(abstraction => abstraction.displayName === displayName);
};

const findTheReturnRule = () => findTheMethodNamed("ReturnPolicy#isReturnShippingFree");

const readTheSectionLines = (abstraction, sectionName) => (abstraction.slice.sections.find(section => section.section === sectionName) || { lines: [] }).lines;

const asTheDecisionJudgeReadsIt = abstraction => selectSectionsReadByTheChecks({ ...abstraction, judgeType: "judge-simplicity-decision", checks: [{ id: "S1" }] });

const asTheMethodJudgeReadsIt = abstraction => selectSectionsReadByTheChecks({ ...abstraction, judgeType: "judge-simplicity-method", checks: [{ id: "S2" }, { id: "S5" }] });

test("should show the value of each constant that the judged body and its places name, read from the current tree", () => {
  const returnRule = findTheReturnRule();

  assert.ok(returnRule.sameDecisionAt.length, "the search lists the other constant of the same countries");
  assert.deepEqual(readTheSectionLines(returnRule, "shapeConstantValues"), [
    `${RETURN_POLICY}:2: FREE_RETURN_COUNTRIES: Set<String> = Set.of("DE", "AT")`,
    `${SHIPPING_POLICY}:2: FREE_SHIPPING_COUNTRIES: Set<String> = Set.of( "DE", "AT")`,
  ]);
});

test("should show the value of a constant that the method of a place names where the place is the head of that method", () => {
  const shippingRule = findTheMethodNamed("ShippingPolicy#isShippingFree");

  assert.deepEqual(readTheSectionLines(shippingRule, "shapeConstantValues"), [
    `${SHIPPING_POLICY}:2: FREE_SHIPPING_COUNTRIES: Set<String> = Set.of( "DE", "AT")`,
    `${RETURN_POLICY}:2: FREE_RETURN_COUNTRIES: Set<String> = Set.of("DE", "AT")`,
  ]);
});

test("should show the body of a method of the same class that the judged body calls", () => {
  const returnRule = findTheReturnRule();

  assert.deepEqual(readTheSectionLines(returnRule, "shapeCalledBodies"), [
    `${RETURN_POLICY}:8: private isReturnedInTime(order: Order): boolean {`,
    `${RETURN_POLICY}:9: return order.returnedAfterDays() <= 30;`,
    `${RETURN_POLICY}:10: }`,
  ]);
});

test("should show no body for a called method that the model gives no body", () => {
  const calledBodyLines = readTheSectionLines(findTheReturnRule(), "shapeCalledBodies");

  assert.equal(calledBodyLines.some(line => line.includes("isPaidInFull")), false);
});

test("should give the constant values and the called bodies to the decision judge only", () => {
  const returnRule = findTheReturnRule();
  const readSectionNames = abstraction => abstraction.slice.sections.map(section => section.section);

  assert.ok(readSectionNames(asTheDecisionJudgeReadsIt(returnRule)).includes("shapeConstantValues"));
  assert.ok(readSectionNames(asTheDecisionJudgeReadsIt(returnRule)).includes("shapeCalledBodies"));
  assert.equal(readSectionNames(asTheMethodJudgeReadsIt(returnRule)).some(name => name === "shapeConstantValues" || name === "shapeCalledBodies"), false);
});
