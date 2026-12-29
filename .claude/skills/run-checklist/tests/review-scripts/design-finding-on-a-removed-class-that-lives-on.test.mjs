import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { checkDesignModel } = await import(path.join(scripts, "check/DesignDefects.mjs"));
const { listFindingEntries } = await import(path.join(scripts, "plan/FindingList.mjs"));
const { carryTheFixedFindings } = await import(path.join(scripts, "plan/FixedFindings.mjs"));
const { listFindingSteps } = await import(path.join(scripts, "migration/FindingSteps.mjs"));

const ORDERS = "src/main/java/shop/orders";

const ORDER_STORE_FILE = `${ORDERS}/OrderStore.java`;

const createMethod = name => ({ visibility: "public", name, returns: "Order", parameters: [{ name: "orderId", type: "String" }], body: "return orders.get(orderId);" });

const createTheModel = storeMethods => createDesignModel({
  version: 1,
  folders: [{ path: ORDERS, kind: "modified", innerAbstractions: [{ name: "OrderStore.java", kind: "created" }, { name: "OpenOrderRepository.java", kind: "removed" }, { name: "ArchivedOrderRepository.java", kind: "removed" }] }],
  classes: [{ file: ORDER_STORE_FILE, kindWord: "class", name: "OrderStore", group: 2, methods: storeMethods }],
  decisions: {},
});

const createEntry = (displayName, file) => ({ number: 2, check: "S5", displayName, scale: "method", file, testCode: false, group: 1 });

const listStepSays = result => result.findingSteps.map(step => `${step.group} ${step.says} ${step.files}`);

test("should move a finding on a method of a removed class into the group of the created class that holds the method", () => {
  // given
  const model = createTheModel([createMethod("findOrder")]);
  const entries = [createEntry("OpenOrderRepository#findOrder", `${ORDERS}/OpenOrderRepository.java`)];

  // when
  const result = listFindingSteps(model, [], entries);

  // then
  assert.deepEqual(listStepSays(result), [`2 fixes finding 2: S5 on OrderStore#findOrder ${ORDER_STORE_FILE}`]);
  assert.deepEqual([result.noStepLines, result.defects], [[], []]);
});

test("should write no step for a finding on a method of a removed class that no created class holds", () => {
  // given
  const model = createTheModel([createMethod("saveOrder")]);
  const entries = [createEntry("OpenOrderRepository#findOrder", `${ORDERS}/OpenOrderRepository.java`)];

  // when
  const result = listFindingSteps(model, [], entries);

  // then
  assert.deepEqual(result.findingSteps, []);
  assert.deepEqual(result.noStepLines.map(line => line.why), [`the model removes ${ORDERS}/OpenOrderRepository.java`]);
});

const createTheModelOfTwoClasses = (replacedBy, otherName = "OrderArchive", otherKindWord = "class", otherFile = `${ORDERS}/${otherName}.java`) => createDesignModel({
  version: 1,
  folders: [
    { path: ORDERS, kind: "modified", innerAbstractions: [{ name: "OrderStore.java", kind: "created" }, { name: "OpenOrderRepository.java", kind: "removed" }] },
    { path: path.posix.dirname(otherFile), kind: "modified", innerAbstractions: [{ name: `${otherName}.java`, kind: "created" }] },
  ],
  classes: [
    { file: ORDER_STORE_FILE, kindWord: "class", name: "OrderStore", group: 2, methods: [createMethod("findOrder")], ...(replacedBy ? { replacedBy } : {}) },
    { file: otherFile, kindWord: otherKindWord, name: otherName, group: 1, methods: [createMethod("findOrder")] },
  ],
  decisions: {},
});

const ENTRY_OF_THE_OPEN_ORDERS = createEntry("OpenOrderRepository#findOrder", `${ORDERS}/OpenOrderRepository.java`);

const ANSWER = [{ removed: "OpenOrderRepository#findOrder", by: "OrderStore#findOrder" }];

const createCurrentTree = () => {
  const repositoryRoot = createTemporaryFolder("finding-on-a-removed-class-");
  fs.mkdirSync(path.join(repositoryRoot, ORDERS), { recursive: true });
  fs.writeFileSync(path.join(repositoryRoot, ORDERS, "OpenOrderRepository.java"), "public class OpenOrderRepository {\n  public Order findOrder(String orderId) { return orders.get(orderId); }\n}\n");
  return repositoryRoot;
};

const listDefectKeys = (model, repositoryRoot) => checkDesignModel(model, repositoryRoot).defects.map(defect => `${defect.code} ${defect.path}`);

test("should ask the designer for replacedBy when 2 created classes hold a method of the removed class", () => {
  // given
  const model = createTheModelOfTwoClasses();

  // when
  const result = listFindingSteps(model, [], [ENTRY_OF_THE_OPEN_ORDERS]);

  // then
  assert.deepEqual(result.findingSteps, []);
  assert.deepEqual(result.defects.map(defect => defect.code), ["finding-on-a-method-of-several-classes"]);
  assert.match(result.defects[0].sentence, /OrderStore#findOrder and OrderArchive#findOrder can each hold its statements now.*"replacedBy": \[\{"removed": "OpenOrderRepository#findOrder", "by": "OrderStore#findOrder"\}\]$/);
});

test("should follow the answer replacedBy, which adds no defect of the design check", () => {
  // given
  const repositoryRoot = createCurrentTree();
  const unanswered = createTheModelOfTwoClasses();
  const answered = createTheModelOfTwoClasses(ANSWER);

  // when
  const result = listFindingSteps(answered, [], [ENTRY_OF_THE_OPEN_ORDERS]);

  // then
  assert.deepEqual([listStepSays(result), result.defects], [[`2 fixes finding 2: S5 on OrderStore#findOrder ${ORDER_STORE_FILE}`], []]);
  assert.deepEqual(listDefectKeys(answered, repositoryRoot), listDefectKeys(unanswered, repositoryRoot));
});

test("should follow the finding into the class when the other holder is its interface or a test file", () => {
  // given
  const models = [createTheModelOfTwoClasses(undefined, "OrderSource", "interface"), createTheModelOfTwoClasses(undefined, "InMemoryOrderStore", "class", "src/test/java/shop/orders/InMemoryOrderStore.java")];

  // when
  const results = models.map(model => listFindingSteps(model, [], [ENTRY_OF_THE_OPEN_ORDERS]));

  // then
  const step = `2 fixes finding 2: S5 on OrderStore#findOrder ${ORDER_STORE_FILE}`;
  assert.deepEqual(results.map(result => [listStepSays(result), result.defects]), [[[step], []], [[step], []]]);
});

const createRunWithAFindingOnTheOpenOrders = () => {
  const finding = { index: 0, check: "S5", checks: ["S5"], displayName: "OpenOrderRepository#findOrder", scale: "method", places: [{ file: `${ORDERS}/OpenOrderRepository.java`, line: 4 }], testCode: false };
  return { findings: [finding], items: [{ number: 2, findings: [finding] }] };
};

const createTheModelOfTheNextPlan = () => createDesignModel({
  version: 1,
  folders: [{ path: ORDERS, kind: "modified", innerAbstractions: [{ name: "OrderStore.java", kind: "modified" }] }],
  classes: [{ file: ORDER_STORE_FILE, kindWord: "class", name: "OrderStore", group: 2, methods: [createMethod("findOrder")] }],
  decisions: { stops: [{ reason: "behavior-the-design-did-not-decide", at: "migration group 3", says: "no rule orders the lines", plan: 1, group: 3 }] },
});

const writeTheFirstPlan = entries => {
  const resultsFolder = createTemporaryFolder("finding-on-a-removed-class-results-");
  const planFolder = path.join(resultsFolder, "plans/1");
  fs.mkdirSync(planFolder, { recursive: true });
  fs.writeFileSync(path.join(planFolder, "findings.json"), JSON.stringify(entries));
  fs.writeFileSync(path.join(planFolder, "migration.workflow.js"), `return ${JSON.stringify({ groups: [{ group: 2, dependsOn: [] }, { group: 3, dependsOn: [] }] })}\n`);
  return resultsFolder;
};

test("should give the entry of a finding on a removed class the group of the created class that holds the method", () => {
  // given
  const model = createTheModel([createMethod("findOrder")]);

  // when
  const entries = listFindingEntries(model, createRunWithAFindingOnTheOpenOrders(), new Map());

  // then
  assert.deepEqual(entries.map(entry => [entry.displayName, entry.group]), [["OpenOrderRepository#findOrder", 2]]);
});

test("should keep a followed finding fixed in the next plan when its group finished", () => {
  // given
  const run = createRunWithAFindingOnTheOpenOrders();
  const resultsFolder = writeTheFirstPlan(listFindingEntries(createTheModel([createMethod("findOrder")]), run, new Map()));
  const nextModel = createTheModelOfTheNextPlan();

  // when
  const entries = carryTheFixedFindings(nextModel, resultsFolder, 2, listFindingEntries(nextModel, run, new Map()));

  // then
  assert.deepEqual(entries.map(entry => entry.fixedBy), [{ plan: 1, group: 2 }]);
});

test("should give the entry no group when 2 created classes can hold the method", () => {
  // given
  const model = createTheModelOfTwoClasses();

  // when
  const entries = listFindingEntries(model, createRunWithAFindingOnTheOpenOrders(), new Map());

  // then
  assert.deepEqual(entries.map(entry => entry.group), [null]);
});
