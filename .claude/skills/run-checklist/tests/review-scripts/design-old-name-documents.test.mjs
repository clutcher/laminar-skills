import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { readCurrentTree } = await import(path.join(scripts, "migration/CurrentTree.mjs"));
const { listCutSteps } = await import(path.join(scripts, "migration/CutSteps.mjs"));
const { listMigrationSteps, MIGRATION_STAGES } = await import(path.join(scripts, "migration/MigrationSteps.mjs"));
const { findStepFileKindDefects } = await import(path.join(scripts, "migration/StepFileKinds.mjs"));

const ORDERS = "src/main/java/shop/orders";

const CONFIG = "src/main/java/shop/config";

const STEP_START = "updates the documents that still hold a name this group renames or removes: ";

const writeFile = (repositoryRoot, file, text) => {
  fs.mkdirSync(path.dirname(path.join(repositoryRoot, file)), { recursive: true });
  fs.writeFileSync(path.join(repositoryRoot, file), text);
};

const createTree = documentTexts => {
  const repositoryRoot = createTemporaryFolder("old-name-documents-");
  writeFile(repositoryRoot, `${ORDERS}/OrderStore.java`, "public class OrderStore {\n  int maxRetries;\n  public int total() { return 1; }\n  void findOpenOrders() { }\n}\n");
  writeFile(repositoryRoot, `${CONFIG}/OrderProperties.java`, "public record OrderProperties(int maxRetries) {\n}\n");
  for (const [file, text] of Object.entries(documentTexts)) writeFile(repositoryRoot, file, text);
  return readCurrentTree(repositoryRoot);
};

const createTheModel = ({ removed = ["findOpenOrders"], oldFieldName = "maxRetries", folders = [] } = {}) => createDesignModel({
  version: 1,
  folders: [{ path: ORDERS, kind: "modified", innerAbstractions: [{ name: "OrderStore.java", kind: "modified" }] }, ...folders],
  classes: [{ file: `${ORDERS}/OrderStore.java`, kindWord: "class", name: "OrderStore", fields: [{ name: "retryLimit", oldName: oldFieldName, type: "int" }], methods: [{ visibility: "public", name: "total", parameters: [], returns: "int", body: "return 1;" }], removed }],
  decisions: {},
});

const createTheConfigModel = () => createDesignModel({
  version: 1,
  folders: [{ path: CONFIG, kind: "modified", innerAbstractions: [{ name: "OrderProperties.java", kind: "modified" }] }],
  classes: [{ file: `${CONFIG}/OrderProperties.java`, kindWord: "record", name: "OrderProperties", zone: "config", fields: [{ name: "retryLimit", oldName: "maxRetries", type: "int" }], methods: [] }],
  decisions: {},
});

const listDocumentSteps = (model, tree) => listMigrationSteps(model, tree).filter(step => step.says.startsWith(STEP_START));

const listDocumentTexts = (model, tree) => listDocumentSteps(model, tree).map(step => step.says.slice(STEP_START.length));

test("should write 1 step with the documents and the lines that still hold an old member of a class they name", () => {
  // given
  const tree = createTree({ "README.md": "# The OrderStore\nThe findOpenOrders call is gone.\nIt tries maxRetries times.\n", "docs/design.md": "Nothing here.\n" });

  // when
  const steps = listDocumentSteps(createTheModel(), tree);

  // then
  assert.deepEqual(steps.map(step => [step.group, step.stage, step.says]), [[1, MIGRATION_STAGES.BODIES, `${STEP_START}README.md lines 2, 3 (findOpenOrders, maxRetries)`]]);
});

test("should write no step for an old member in a document that does not name its class", () => {
  // given
  const tree = createTree({ "docs/release.md": "See https://shop.example/runs?maxRetries=3 and findOpenOrders.\n" });

  // when
  const texts = listDocumentTexts(createTheModel(), tree);

  // then
  assert.deepEqual(texts, []);
});

test("should find the old key of a configuration field in each form that a framework binds", () => {
  // given
  const tree = createTree({ "docs/operations.md": "Set shop.orders.max-retries here.\nOr set SHOP_ORDERS_MAX_RETRIES.\nOr set SHOP_ORDERS_MAXRETRIES.\n", "config/app.yml": "orders:\n  max_retries: 3\n" });

  // when
  const texts = listDocumentTexts(createTheConfigModel(), tree);

  // then
  assert.deepEqual(texts, ["config/app.yml line 2 (max_retries); docs/operations.md lines 1, 2, 3 (max-retries, MAX_RETRIES, MAXRETRIES)"]);
});

test("should write no step for a key form of a field outside the configuration or for a longer key", () => {
  // given
  const treeOfTheOrderStore = createTree({ "ops/pipeline.yml": "max-retries: 3\nMAX_RETRIES: 3\n" });
  const treeOfALongerKey = createTree({ "docs/operations.md": "Set max-retries-per-day or MAX_RETRIES_PER_DAY, or see MAXRETRIES.\n" });

  // when
  const texts = [...listDocumentTexts(createTheModel(), treeOfTheOrderStore), ...listDocumentTexts(createTheConfigModel(), treeOfALongerKey)];

  // then
  assert.deepEqual(texts, []);
});

test("should keep the names and the lines of a document that the model lists as modified", () => {
  // given
  const tree = createTree({ "docs/orders.md": "# Orders\nThe OrderStore has findOpenOrders.\n" });
  const model = createTheModel({ folders: [{ path: "docs", kind: "modified", innerAbstractions: [{ name: "orders.md", kind: "modified" }] }] });

  // when
  const texts = listDocumentTexts(model, tree);

  // then
  assert.deepEqual(texts, ["docs/orders.md line 2 (findOpenOrders)"]);
});

test("should report no unlisted file for a document step and still report another unlisted file", () => {
  // given
  const tree = createTree({ "docs/orders.md": "The OrderStore has findOpenOrders.\n", "config/app.yml": "max-retries: 3\n" });
  const model = createTheModel();
  const otherStep = { number: 9, group: 1, stage: MIGRATION_STAGES.BODIES, says: "changes the basket", files: [`${ORDERS}/Basket.java`] };

  // when
  const codesOfTheDocumentSteps = [model, createTheConfigModel()].flatMap(changedModel => findStepFileKindDefects(changedModel, listDocumentSteps(changedModel, tree))).map(defect => defect.code);
  const codesOfTheOtherStep = findStepFileKindDefects(model, [otherStep]).map(defect => defect.code);

  // then
  assert.deepEqual([codesOfTheDocumentSteps, codesOfTheOtherStep], [[], ["step-on-unlisted-file"]]);
});

test("should keep the document step in a cut plan that changes the class of the old name", () => {
  // given
  const tree = createTree({ "docs/orders.md": "The OrderStore has findOpenOrders.\n" });
  const model = createTheModel();

  // when
  const { steps } = listCutSteps(model, listMigrationSteps(model, tree), { classNames: ["OrderStore"], findingSteps: [], stoppedGroups: [] });

  // then
  assert.equal(steps.filter(step => step.says.startsWith(STEP_START)).length, 1);
});

test("should write no step for a plain word, a part of a longer name or a document in a nested worktree", () => {
  // given
  const tree = createTree({ "README.md": "The total of the OrderStore, the findOpenOrdersLater call and the maxRetriesLimit key.\n" });
  writeFile(tree.source.repositoryRoot, "nested/.git", "gitdir: elsewhere\n");
  writeFile(tree.source.repositoryRoot, "nested/NOTES.md", "The findOpenOrders call of the OrderStore is old.\n");
  const treeWithTheNestedWorktree = readCurrentTree(tree.source.repositoryRoot);

  // when
  const texts = listDocumentTexts(createTheModel(), treeWithTheNestedWorktree);

  // then
  assert.deepEqual(texts, []);
});

test("should write no step when the group removes a plain word that a document holds", () => {
  // given
  const tree = createTree({ "README.md": "Remember to total the orders of the OrderStore before you save.\n" });

  // when
  const texts = listDocumentTexts(createTheModel({ removed: ["save"], oldFieldName: "limit" }), tree);

  // then
  assert.deepEqual(texts, []);
});

const createTheModelOfARemovedClass = ({ innerAbstractionKind, removedClasses }) => createDesignModel({
  version: 1,
  folders: [{ path: ORDERS, kind: "modified", innerAbstractions: [{ name: "OrderStore.java", kind: innerAbstractionKind, removedClasses }] }],
  classes: [{ file: `${ORDERS}/OrderStore.java`, kindWord: "class", name: "OrderStore", fields: [], methods: [] }],
  decisions: {},
});

test("should write the step for a removed class that the model still holds as an entry", () => {
  // given
  const tree = createTree({ "docs/orders.md": "# Orders\nThe OrderStore holds the orders.\n" });
  const models = [createTheModelOfARemovedClass({ innerAbstractionKind: "removed" }), createTheModelOfARemovedClass({ innerAbstractionKind: "modified", removedClasses: ["OrderStore"] })];

  // when
  const texts = models.map(model => listDocumentTexts(model, tree));

  // then
  assert.deepEqual(texts, [["docs/orders.md line 2 (OrderStore)"], ["docs/orders.md line 2 (OrderStore)"]]);
});
