import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { MIGRATION_STAGES, listMigrationSteps } = await import(path.join(scripts, "migration/MigrationSteps.mjs"));
const { findGroupOrderDefects } = await import(path.join(scripts, "migration/GroupOrder.mjs"));

const ORCHARD = "src/main/java/orchard";

const ORCHARD_TESTS = "src/test/java/orchard";

const WATERING_TEST_FILE = `${ORCHARD_TESTS}/WateringJobTest.java`;

const TEST_NAME = "shouldStartThePumpWhenTheJobRuns";

const ENTRY_GROUP = 1;

const LATER_GROUP = 2;

// The watering job of group 1 starts a pump through the unchanged interface Pump, and the pipe pump behind it changes in group 2, with the given fields.
const createPumpModel = ({ pipePumpFields = [], substitutes = [], testClass = null }) => ({
  version: 1,
  folders: [
    { path: ORCHARD, kind: "modified", innerAbstractions: [
      { name: "WateringJob.java", kind: "modified" },
      { name: "Pump.java", kind: "unchanged" },
      { name: "PipePump.java", kind: "modified" },
    ] },
    ...(testClass ? [{ path: ORCHARD_TESTS, kind: "modified", innerAbstractions: [{ name: "WateringJobTest.java", kind: "created" }] }] : []),
  ],
  classes: [
    { file: `${ORCHARD}/WateringJob.java`, kindWord: "class", name: "WateringJob", zone: "domain", exposed: true, group: ENTRY_GROUP,
      methods: [{ visibility: "public", name: "water", parameters: [], returns: "void", calls: ["Pump#start"], body: "pump.start();" }] },
    { file: `${ORCHARD}/Pump.java`, kindWord: "interface", name: "Pump", zone: "spi", exposed: true,
      methods: [{ visibility: "public", name: "start", parameters: [], returns: "void", unchanged: true }] },
    { file: `${ORCHARD}/PipePump.java`, kindWord: "class", name: "PipePump", zone: "out", exposed: false, implements: ["Pump"], group: LATER_GROUP, fields: pipePumpFields,
      methods: [{ visibility: "public", name: "start", parameters: [], returns: "void", body: "valve.open();" }] },
    ...(testClass ? [testClass] : []),
  ],
  decisions: { tests: { unit: [], integration: [{ entry: "WateringJob#water", file: WATERING_TEST_FILE, substitutes, tests: [TEST_NAME] }] } },
});

const createWateringTestClass = group => ({ file: WATERING_TEST_FILE, kindWord: "class", name: "WateringJobTest", zone: "domain", exposed: false, group,
  methods: [{ visibility: "package-private", name: TEST_NAME, parameters: [], returns: "void" }] });

const RENAMED_FLOW_FIELD = { name: "litresPerMinute", type: "int", oldName: "flow" };

const listIntegrationTestSteps = steps => steps
  .filter(step => step.stage === MIGRATION_STAGES.TESTS && step.says.includes("integration tests of"))
  .map(step => [step.group, step.says]);

test("should write an integration test in the later group that renames a field of a modified implementation on its path", () => {
  // given
  const model = createDesignModel(createPumpModel({ pipePumpFields: [RENAMED_FLOW_FIELD] }));

  // when
  const steps = listMigrationSteps(model);

  // then
  assert.deepEqual(listIntegrationTestSteps(steps), [[LATER_GROUP, `writes the integration tests of WateringJob#water: ${TEST_NAME}`]]);
});

test("should keep an integration test in the group of its entry when its substitute ends the path before the renamed implementation", () => {
  // given
  const model = createDesignModel(createPumpModel({ pipePumpFields: [RENAMED_FLOW_FIELD], substitutes: ["Pump#start"] }));

  // when
  const steps = listMigrationSteps(model);

  // then
  assert.deepEqual(listIntegrationTestSteps(steps), [[ENTRY_GROUP, `writes the integration tests of WateringJob#water: ${TEST_NAME}`]]);
});

test("should keep an integration test in the group of its entry when the later implementation changes only a body", () => {
  // given
  const model = createDesignModel(createPumpModel({}));

  // when
  const steps = listMigrationSteps(model);

  // then
  assert.deepEqual(listIntegrationTestSteps(steps)[0], [ENTRY_GROUP, `writes the integration tests of WateringJob#water: ${TEST_NAME}; in this group the tests run against PipePump as Pump`]);
});

test("should write an integration test in the later group of the class of its test file that writes the test", () => {
  // given
  const model = createDesignModel(createPumpModel({ substitutes: ["Pump#start"], testClass: createWateringTestClass(LATER_GROUP) }));

  // when
  const steps = listMigrationSteps(model);

  // then
  assert.deepEqual(listIntegrationTestSteps(steps), [[LATER_GROUP, `writes the integration tests of WateringJob#water: ${TEST_NAME}`]]);
  assert.deepEqual(findGroupOrderDefects(model, steps), []);
});

test("should report a test method that steps of 2 migration groups write", () => {
  // given
  const model = createDesignModel(createPumpModel({ pipePumpFields: [RENAMED_FLOW_FIELD], testClass: createWateringTestClass(ENTRY_GROUP) }));

  // when
  const defects = findGroupOrderDefects(model, listMigrationSteps(model));

  // then
  assert.deepEqual(defects.map(defect => defect.code), ["test-method-in-2-groups"]);
  assert.match(defects[0].sentence, new RegExp(`^step \\d+ of migration group 1 and step \\d+ of the later group 2 both write the test ${TEST_NAME} of ${WATERING_TEST_FILE}, so group 1 runs it before group 2 writes what it reads; give the class of the test file and the class the test runs 1 group, group 2 or later, so 1 group writes the test$`));
});

test("should report no test method in 2 groups when a later group runs the integration tests again", () => {
  // given
  const model = createDesignModel(createPumpModel({}));

  // when
  const defects = findGroupOrderDefects(model, listMigrationSteps(model));

  // then
  assert.deepEqual(defects, []);
});
