import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { checkDesignModel } = await import(path.join(scripts, "check/DesignDefects.mjs"));

const CODE = "value-computed-in-a-query-too";

const ORDERS = "src/main/java/org/shop/orders";

const WEIGHT_QUERY = { visibility: "public", name: "findTotalWeightById", parameters: [{ name: "id", type: "OrderId" }], returns: "@Nullable Integer" };

const WEIGHT_IN_CODE = { visibility: "public", name: "calculateWeightInGrams", parameters: [], returns: "int" };

const PACKING_METHOD = { visibility: "public", name: "changePacking", parameters: [{ name: "order", type: "Order" }], returns: "void", calls: ["OrderRepository#findTotalWeightById", "Order#calculateWeightInGrams"] };

const createOrderModel = ({ query = WEIGHT_QUERY, orderMethods = [WEIGHT_IN_CODE], packingMethod = PACKING_METHOD, scriptCases = [] } = {}) => createDesignModel({
  version: 1,
  folders: [{ path: ORDERS, kind: "modified", innerAbstractions: ["Order.java", "OrderRepository.java", "PackingService.java"].map(name => ({ name, kind: "modified" })) }],
  classes: [
    { file: `${ORDERS}/Order.java`, kindWord: "class", name: "Order", methods: orderMethods },
    { file: `${ORDERS}/OrderRepository.java`, kindWord: "interface", name: "OrderRepository", methods: [query] },
    { file: `${ORDERS}/PackingService.java`, kindWord: "class", name: "PackingService", methods: [packingMethod] },
  ],
  decisions: { exits: [{ exit: `OrderRepository#${query.name}`, from: "PackingService#changePacking", does: "reads the weight of the stored order" }], scriptCases },
});

const findCases = model => checkDesignModel(model).defects.filter(defect => defect.code === CODE);

test("should ask which method owns the weight when an added query and a method of the order both give it", () => {
  const cases = findCases(createOrderModel());

  assert.equal(cases.length, 1);
  assert.equal(cases[0].recheck, true);
  assert.match(cases[0].sentence, /so keep the rule in 1 of them and let PackingService#changePacking take each such number from it; .*answer under scriptCases with a reason that names OrderRepository#findTotalWeightById or Order#calculateWeightInGrams and says which of these 2 cases holds and why$/);
  assert.match(cases[0].sentence, /^OrderRepository#findTotalWeightById, a query that the change adds, returns a number, and its caller PackingService#changePacking also calls Order#calculateWeightInGrams, and the names share a word for the value;/);
});

test("should ask when the method in code returns a text but names the same value as the query", () => {
  const describeTotalWeight = { visibility: "public", name: "describeTotalWeight", parameters: [], returns: "String" };
  const packingMethod = { ...PACKING_METHOD, calls: ["OrderRepository#findTotalWeightById", "Order#describeTotalWeight"] };

  assert.equal(findCases(createOrderModel({ orderMethods: [describeTotalWeight], packingMethod })).length, 1);
});

test("should not ask when the method in code gives a different number, also where both names hold the name of the class", () => {
  const countOrderLines = { visibility: "public", name: "countOrderLines", parameters: [], returns: "int" };
  const findOrderWeight = { ...WEIGHT_QUERY, name: "findOrderWeightById" };
  const packingMethod = { ...PACKING_METHOD, calls: ["OrderRepository#findOrderWeightById", "Order#countOrderLines"] };

  assert.deepEqual(findCases(createOrderModel({ query: findOrderWeight, orderMethods: [countOrderLines], packingMethod })), []);
});

test("should not ask when the number is the count of the rows that a write changed", () => {
  const deleteWeights = { ...WEIGHT_QUERY, name: "deleteWeightsByOrder", returns: "int" };
  const packingMethod = { ...PACKING_METHOD, calls: ["OrderRepository#deleteWeightsByOrder", "Order#calculateWeightInGrams"] };

  assert.deepEqual(findCases(createOrderModel({ query: deleteWeights, packingMethod })), []);
});

for (const [name, returns] of [["countLinesById", "Promise<number>"], ["find_line_count_by_id", "Optional[int]"], ["sumLinesById", "Long"]]) {
  test(`should ask when ${name} gives ${returns} and the code counts the same lines`, () => {
    const getLineCount = { visibility: "public", name: "getLineCount", parameters: [], returns: "int" };
    const packingMethod = { ...PACKING_METHOD, calls: [`OrderRepository#${name}`, "Order#getLineCount"] };

    assert.equal(findCases(createOrderModel({ query: { ...WEIGHT_QUERY, name, returns }, orderMethods: [getLineCount], packingMethod })).length, 1);
  });
}

test("should not ask when the caller takes only the result of the query", () => {
  const packingMethod = { ...PACKING_METHOD, calls: ["OrderRepository#findTotalWeightById"] };

  assert.deepEqual(findCases(createOrderModel({ packingMethod })), []);
});

test("should not ask when the query stands unchanged or returns an object", () => {
  assert.deepEqual(findCases(createOrderModel({ query: { ...WEIGHT_QUERY, unchanged: true } })), []);
  assert.deepEqual(findCases(createOrderModel({ query: { ...WEIGHT_QUERY, name: "findById", returns: "Order" }, packingMethod: { ...PACKING_METHOD, calls: ["OrderRepository#findById", "Order#calculateWeightInGrams"] } })), []);
});

test("should take an answer only when its reason names 1 of the methods", () => {
  const [openCase] = findCases(createOrderModel());
  const answerWith = reason => findCases(createOrderModel({ scriptCases: [{ code: CODE, name: openCase.name, text: openCase.sentence, reason }] }))[0].foundWrong;

  assert.equal(answerWith("both are fine"), false);
  assert.equal(answerWith("Order#calculateWeightInGrams gives the weight of the new packing, and OrderRepository#findTotalWeightById the stored weight of the carrier label"), true);
});
