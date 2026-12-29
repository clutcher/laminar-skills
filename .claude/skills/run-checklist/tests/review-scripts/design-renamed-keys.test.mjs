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
const { checkDesignModel } = await import(path.join(scripts, "check/DesignDefects.mjs"));
const { findNameFindingOnKeptNameDefects } = await import(path.join(scripts, "check/NameFindingsOnKeptNames.mjs"));
const { findOldKeyNotInTreeDefects } = await import(path.join(scripts, "check/RenamedKeysInTheTree.mjs"));

const APP_FILE = "src/main/resources/application.yml";

const TEST_APP_FILE = "src/test/resources/application.yml";

const PROPERTIES_FILE = "src/main/java/shop/config/OrderProperties.java";

const READER_FILE = "src/main/java/shop/config/OrderConfiguration.java";

const RETRY_TEST_FILE = "src/test/java/shop/OrderRetryTest.java";

const DESIGN_FILE = "docs/design.md";

const TEXT_BY_FILE = {
  [APP_FILE]: "shop:\n  orders:\n    max-retries: 3\n    check-delay: 5s\n",
  [TEST_APP_FILE]: "shop:\n  orders:\n    max-retries: 1\n",
  [PROPERTIES_FILE]: "@ConfigurationProperties(\"shop.orders\")\npublic record OrderProperties(\n    int maxRetries,\n    Duration checkDelay) {\n}\n",
  [READER_FILE]: "class OrderConfiguration {\n  int readLimit(OrderProperties properties) {\n    return properties.maxRetries();\n  }\n}\n",
  [RETRY_TEST_FILE]: "@SpringBootTest(properties = \"shop.orders.max-retries=0\")\nclass OrderRetryTest {\n}\n",
  [DESIGN_FILE]: "The key `max-retries` sets the count.\nSet SHOP_ORDERS_MAX_RETRIES in production.\nThe key `max-retries-per-day` is another one.\n",
};

const createTree = (textByFile = TEXT_BY_FILE) => {
  const repositoryRoot = createTemporaryFolder("renamed-keys-");
  for (const [file, text] of Object.entries(textByFile)) {
    fs.mkdirSync(path.dirname(path.join(repositoryRoot, file)), { recursive: true });
    fs.writeFileSync(path.join(repositoryRoot, file), text);
  }
  return readCurrentTree(repositoryRoot);
};

const MAX_RETRIES = { oldKey: "shop.orders.max-retries", newKey: "shop.orders.retry-limit" };

const CHECK_DELAY = { oldKey: "shop.orders.check-delay", newKey: "shop.orders.check-interval" };

const createTheModel = (renamedKeys, folders = []) => createDesignModel({
  version: 1,
  folders: [{ path: "src/main/resources", kind: "modified", innerAbstractions: [{ name: "application.yml", kind: "modified", group: 2 }] }, ...folders],
  classes: [],
  decisions: { renamedKeys },
});

const listKeySteps = (model, tree) => listMigrationSteps(model, tree).filter(step => step.says.startsWith("renames the configuration key"));

test("should name the configuration, the class that binds the key, its readers, the tests and the documents with their lines", () => {
  // given
  const model = createTheModel([MAX_RETRIES]);

  // when
  const steps = listKeySteps(model, createTree());

  // then
  assert.deepEqual(steps.map(step => [step.group, step.stage]), [[2, MIGRATION_STAGES.MOVES_AND_RENAMES]]);
  assert.match(steps[0].says, /^renames the configuration key shop\.orders\.max-retries to shop\.orders\.retry-limit, in the configuration, the class that binds it, the scripts, the tests and the documents: /);
  const places = steps[0].says.split("the documents: ")[1].split("; ").sort();
  assert.deepEqual(places, [`${APP_FILE} line 3`, `${DESIGN_FILE} lines 1, 2`, `${PROPERTIES_FILE} line 3`, `${READER_FILE} line 3`, `${RETRY_TEST_FILE} line 1`, `${TEST_APP_FILE} line 3`].sort());
});

test("should write 1 step for 2 keys of 1 group", () => {
  // given
  const model = createTheModel([MAX_RETRIES, CHECK_DELAY]);

  // when
  const steps = listKeySteps(model, createTree());

  // then
  assert.equal(steps.length, 1);
  assert.match(steps[0].says, /^renames the configuration keys shop\.orders\.max-retries to shop\.orders\.retry-limit and shop\.orders\.check-delay to shop\.orders\.check-interval,/);
  assert.match(steps[0].says, /OrderProperties\.java lines 3, 4/);
});

test("should read only the whole key where another key ends in the same words", () => {
  // given
  const tree = createTree({ [APP_FILE]: "shop:\n  orders:\n    max-retries: 3\n  mails:\n    max-retries: 9\n", [DESIGN_FILE]: "The key `max-retries` of the mails.\nThe key shop.orders.max-retries of the orders.\n" });

  // when
  const steps = listKeySteps(createTheModel([MAX_RETRIES]), tree);

  // then
  assert.deepEqual(steps.map(step => step.says.split("the documents: ")[1]), [`${DESIGN_FILE} line 2; ${APP_FILE} line 3`]);
});

test("should report the class that binds the key and no document when the model lists neither", () => {
  // given
  const model = createTheModel([MAX_RETRIES]);
  const steps = listMigrationSteps(model, createTree());

  // when
  const defects = findStepFileKindDefects(model, steps);

  // then
  assert.deepEqual([...new Set(defects.map(defect => defect.code))], ["step-on-unlisted-file"]);
  assert.match(defects[0].sentence, /OrderProperties\.java/);
  assert.doesNotMatch(defects[0].sentence, /docs\/design\.md/);
});

test("should keep the step of a renamed key in a cut plan", () => {
  // given
  const model = createTheModel([MAX_RETRIES]);
  const findingSteps = [{ group: 2, stage: MIGRATION_STAGES.BODIES, says: "fixes finding 7", files: [APP_FILE] }];

  // when
  const { steps } = listCutSteps(model, listMigrationSteps(model, createTree()), { classNames: [], findingSteps, stoppedGroups: [] });

  // then
  assert.equal(steps.filter(step => step.says.startsWith("renames the configuration key")).length, 1);
});

test("should report an old key that no configuration file holds and accept a key that is already renamed", () => {
  // given
  const model = createTheModel([{ oldKey: "shop.orders.maximum", newKey: "shop.orders.limit" }, MAX_RETRIES, { oldKey: "shop.orders.delay", newKey: "shop.orders.check-delay" }]);

  // when
  const defects = findOldKeyNotInTreeDefects(model, createTree());

  // then
  assert.deepEqual(defects.map(({ code, recheck, path: place }) => [code, recheck, place]), [["old-key-not-in-tree", false, "decisions.renamedKeys[0].oldKey"]]);
});

test("should report a renamed key that gives no reason", () => {
  // given
  const model = createTheModel([MAX_RETRIES, { ...CHECK_DELAY, reason: "the delay repeats" }]);

  // when
  const defects = checkDesignModel(model).defects.filter(defect => defect.path.startsWith("decisions.renamedKeys"));

  // then
  assert.deepEqual(defects.map(defect => defect.path), ["decisions.renamedKeys[0].reason"]);
});

const KEY_FINDING = { number: 7, check: "S2", displayName: "shop.orders#max-retries", scale: "variable", file: APP_FILE, testCode: false, group: 2 };

test("should ask for the new key when a prediction failure names a configuration key that the model keeps", () => {
  // given
  const keptModel = createTheModel([]);
  const renamedModel = createTheModel([MAX_RETRIES]);

  // when
  const defectsOfTheKeptKey = findNameFindingOnKeptNameDefects(keptModel, [KEY_FINDING]);
  const defectsOfTheRenamedKey = findNameFindingOnKeptNameDefects(renamedModel, [KEY_FINDING]);

  // then
  assert.deepEqual(defectsOfTheKeptKey.map(({ code, recheck }) => [code, recheck]), [["name-finding-on-kept-name", true]]);
  assert.match(defectsOfTheKeptKey[0].sentence, /with oldKey shop\.orders\.max-retries, newKey and reason/);
  assert.deepEqual(defectsOfTheRenamedKey, []);
});

test("should read a key that stands nested in a JSON file or in a section of a TOML file", () => {
  // given
  const jsonTree = createTree({ "config/app.json": "{\n  \"shop\": {\n    \"names\": [{ \"first\": \"a\" }],\n    \"orders\": {\n      \"timeout\": 3\n    }\n  }\n}\n" });
  const tomlTree = createTree({ "config/app.toml": "title = \"shop\"\n\n[shop.orders]\ntimeout = 3\n" });
  const model = createTheModel([{ oldKey: "shop.orders.timeout", newKey: "shop.orders.time-limit" }]);

  // when
  const defects = [jsonTree, tomlTree].flatMap(tree => findOldKeyNotInTreeDefects(model, tree));
  const places = [jsonTree, tomlTree].flatMap(tree => listKeySteps(model, tree)).map(step => step.says.split("the documents: ")[1]);

  // then
  assert.deepEqual(defects, []);
  assert.deepEqual(places, ["config/app.json line 5", "config/app.toml line 4"]);
});

test("should ask when the tree holds only the last part of the old key and accept a key that only the code declares", () => {
  // given
  const partialTree = createTree({ "config/app.xml": "<shop>\n  <orders>\n    <max-retries>3</max-retries>\n  </orders>\n</shop>\n" });
  const codeTree = createTree({ "src/main/java/shop/Orders.java": "class Orders {\n  @Value(\"${shop.orders.max-retries:3}\")\n  int limit;\n}\n" });
  const model = createTheModel([MAX_RETRIES]);

  // when
  const marks = [partialTree, codeTree].map(tree => findOldKeyNotInTreeDefects(model, tree).map(defect => defect.recheck));

  // then
  assert.deepEqual(marks, [[true], []]);
});

test("should name the shell scripts, the Dockerfile, the environment file and the pipeline that set the key", () => {
  // given
  const tree = createTree({
    [APP_FILE]: TEXT_BY_FILE[APP_FILE],
    "bin/start.sh": "#!/bin/sh\njava -Dshop.orders.max-retries=5 -jar shop.jar\njava -jar shop.jar --shop.orders.max-retries=5\n",
    Dockerfile: "FROM eclipse-temurin\nENV SHOP_ORDERS_MAX_RETRIES=5\n",
    ".env": "SHOP_ORDERS_MAXRETRIES=5\n",
    ".github/workflows/deploy.yml": "env:\n  SHOP_ORDERS_MAX_RETRIES: 5\n",
  });

  // when
  const [step] = listKeySteps(createTheModel([MAX_RETRIES]), tree);

  // then
  assert.deepEqual(step.says.split("the documents: ")[1].split("; ").sort(), [".env line 1", ".github/workflows/deploy.yml line 2", "Dockerfile line 2", "bin/start.sh lines 2, 3", `${APP_FILE} line 3`].sort());
});

test("should keep the step of a renamed key in a cut plan whose group has no finding and no changed class", () => {
  // given
  const model = createTheModel([MAX_RETRIES]);

  // when
  const { steps, plannedGroups } = listCutSteps(model, listMigrationSteps(model, createTree()), { classNames: [], findingSteps: [], stoppedGroups: [] });

  // then
  assert.deepEqual(plannedGroups, [2]);
  assert.equal(steps.filter(step => step.says.startsWith("renames the configuration key")).length, 1);
});

test("should write no step for a key that the writers of an earlier plan already renamed", () => {
  // given
  const tree = createTree({ [APP_FILE]: "shop:\n  orders:\n    retry-limit: 3\n", [DESIGN_FILE]: "The key was shop.orders.max-retries before.\n" });

  // when
  const steps = listKeySteps(createTheModel([MAX_RETRIES]), tree);

  // then
  assert.deepEqual(steps, []);
});
