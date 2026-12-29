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
const { listMigrationSteps } = await import(path.join(scripts, "migration/MigrationSteps.mjs"));
const { findStepFileKindDefects } = await import(path.join(scripts, "migration/StepFileKinds.mjs"));

const BAKERY = "src/main/java/bakery";

const BAKERY_TESTS = "src/test/java/bakery";

const OVEN_SCHEDULE_FILE = `${BAKERY}/OvenSchedule.java`;

const BAKERY_DESK_FILE = `${BAKERY}/BakeryDesk.java`;

const OVEN_SCHEDULE_TEST_FILE = `${BAKERY_TESTS}/OvenScheduleTest.java`;

const REMOVED_TEST = { class: "OvenSchedule", file: OVEN_SCHEDULE_TEST_FILE, test: "shouldRefuseABookingWhenTheTrayIdIsBlank", why: "the request type now checks the tray id at the entry" };

// A bakery whose oven schedule now books an oven for a day; the bakery desk calls it, and the test folder lists the given inner abstractions.
const createBakeryModel = testInnerAbstractions => ({
  version: 1,
  folders: [
    { path: BAKERY, kind: "modified", innerAbstractions: [{ name: "OvenSchedule.java", kind: "modified" }, { name: "BakeryDesk.java", kind: "unchanged" }] },
    ...(testInnerAbstractions.length ? [{ path: BAKERY_TESTS, kind: "modified", innerAbstractions: testInnerAbstractions }] : []),
  ],
  classes: [
    { file: OVEN_SCHEDULE_FILE, kindWord: "class", name: "OvenSchedule", zone: "domain", exposed: true, does: "computes",
      methods: [{ visibility: "public", name: "bookOven", parameters: [{ name: "trayId", type: "String" }, { name: "bakingDay", type: "LocalDate" }], returns: "void" }] },
  ],
  decisions: { tests: { unit: [], integration: [], removed: [REMOVED_TEST] } },
});

const createModelWithoutRemovedTests = () => {
  const given = createBakeryModel([]);
  given.decisions.tests.removed = [];
  return given;
};

const createRepository = filesByPath => {
  const repositoryRoot = createTemporaryFolder("design-step-file-kinds-");
  for (const [file, text] of Object.entries(filesByPath)) {
    fs.mkdirSync(path.dirname(path.join(repositoryRoot, file)), { recursive: true });
    fs.writeFileSync(path.join(repositoryRoot, file), text);
  }
  return repositoryRoot;
};

const OVEN_SCHEDULE_TEXT = "class OvenSchedule { public void bookOven(String trayId) { ovens.book(trayId); } }";

const BAKERY_DESK_TEXT = "class BakeryDesk { OvenSchedule ovenSchedule; void openTheDay() { ovenSchedule.bookOven(\"tray-1\"); } }";

const listDefectsOfThePlan = (given, currentTree = null) => {
  const model = createDesignModel(given);
  return findStepFileKindDefects(model, listMigrationSteps(model, currentTree));
};

test("should report a removed test when the model marks its file unchanged", () => {
  // given
  const given = createBakeryModel([{ name: "OvenScheduleTest.java", kind: "unchanged" }]);

  // when
  const defects = listDefectsOfThePlan(given);

  // then
  assert.deepEqual(defects.map(defect => [defect.code, defect.path]), [["step-on-unchanged-file", "decisions.tests.removed[0]"]]);
  assert.equal(defects[0].sentence, `the removed test shouldRefuseABookingWhenTheTrayIdIsBlank is in ${OVEN_SCHEDULE_TEST_FILE}, which the model marks unchanged; list the file as modified`);
});

test("should report a removed test when the model does not list its file", () => {
  // given
  const given = createBakeryModel([]);

  // when
  const defects = listDefectsOfThePlan(given);

  // then
  assert.deepEqual(defects.map(defect => [defect.code, defect.path]), [["removed-test-file-unlisted", "decisions.tests.removed[0]"]]);
  assert.equal(defects[0].sentence, `the removed test shouldRefuseABookingWhenTheTrayIdIsBlank is in ${OVEN_SCHEDULE_TEST_FILE}, which the model does not list; list the file as modified`);
});

test("should report nothing when a removed test is in a file the model marks modified", () => {
  // given
  const given = createBakeryModel([{ name: "OvenScheduleTest.java", kind: "modified" }]);

  // when
  const defects = listDefectsOfThePlan(given);

  // then
  assert.deepEqual(defects, []);
});

test("should report the caller update when a changed signature reaches a file the model marks unchanged", () => {
  // given
  const currentTree = readCurrentTree(createRepository({
    [OVEN_SCHEDULE_FILE]: OVEN_SCHEDULE_TEXT,
    [BAKERY_DESK_FILE]: BAKERY_DESK_TEXT,
  }));

  // when
  const defects = listDefectsOfThePlan(createModelWithoutRemovedTests(), currentTree);

  // then
  assert.deepEqual(defects.map(defect => [defect.code, defect.path]), [["step-on-unchanged-file", "migration"]]);
  assert.match(defects[0].sentence, new RegExp(`^step \\d+ of migration group 1 changes ${BAKERY_DESK_FILE}, which the model marks unchanged; list each such file as modified$`));
});

const createModelWithTheBakeryDeskAs = bakeryDeskKind => {
  const given = createModelWithoutRemovedTests();
  const bakeryInnerAbstractions = given.folders[0].innerAbstractions.filter(innerAbstraction => innerAbstraction.name !== "BakeryDesk.java");
  given.folders[0].innerAbstractions = bakeryDeskKind ? [...bakeryInnerAbstractions, { name: "BakeryDesk.java", kind: bakeryDeskKind }] : bakeryInnerAbstractions;
  return given;
};

test("should report the caller update when a changed signature reaches a production file the model does not list", () => {
  // given
  const currentTree = readCurrentTree(createRepository({ [OVEN_SCHEDULE_FILE]: OVEN_SCHEDULE_TEXT, [BAKERY_DESK_FILE]: BAKERY_DESK_TEXT }));

  // when
  const defects = listDefectsOfThePlan(createModelWithTheBakeryDeskAs(null), currentTree);

  // then
  assert.deepEqual(defects.map(defect => [defect.code, defect.path]), [["step-on-unlisted-file", "migration"]]);
  assert.match(defects[0].sentence, new RegExp(`^step \\d+ of migration group 1 changes ${BAKERY_DESK_FILE}, which the model does not list; list each such file as modified$`));
});

test("should report nothing when a changed signature reaches a production file the model marks modified", () => {
  // given
  const currentTree = readCurrentTree(createRepository({ [OVEN_SCHEDULE_FILE]: OVEN_SCHEDULE_TEXT, [BAKERY_DESK_FILE]: BAKERY_DESK_TEXT }));

  // when
  const defects = listDefectsOfThePlan(createModelWithTheBakeryDeskAs("modified"), currentTree);

  // then
  assert.deepEqual(defects, []);
});

const BAKERY_DOCUMENT_FILES = ["AGENTS.md", "docs/manual.adoc", "docs/plans/oven-booking.md"];

test("should report nothing when a changed signature is named only in documents the model does not list", () => {
  // given
  const documentTexts = Object.fromEntries(BAKERY_DOCUMENT_FILES.map(file => [file, "The bakery desk opens the day with OvenSchedule.bookOven(trayId).\n"]));
  const currentTree = readCurrentTree(createRepository({ [OVEN_SCHEDULE_FILE]: OVEN_SCHEDULE_TEXT, [BAKERY_DESK_FILE]: BAKERY_DESK_TEXT, ...documentTexts }));
  const model = createDesignModel(createModelWithTheBakeryDeskAs("modified"));

  // when
  const steps = listMigrationSteps(model, currentTree);
  const defects = findStepFileKindDefects(model, steps);

  // then
  assert.ok(steps.some(step => step.files.includes(BAKERY_DESK_FILE)));
  assert.deepEqual(steps.flatMap(step => step.files).filter(file => BAKERY_DOCUMENT_FILES.includes(file)), []);
  assert.deepEqual(defects, []);
});

const BAKERY_MODEL = `${BAKERY}/model`;

const OVEN_SCHEDULE_MOVED_FILE = `${BAKERY_MODEL}/OvenSchedule.java`;

test("should report nothing when a move lists the old path of the file it moves", () => {
  // given
  const given = createModelWithTheBakeryDeskAs("modified");
  given.folders[0].innerAbstractions = given.folders[0].innerAbstractions.filter(innerAbstraction => innerAbstraction.name !== "OvenSchedule.java");
  given.folders.push({ path: BAKERY_MODEL, kind: "created", innerAbstractions: [{ name: "OvenSchedule.java", kind: "moved", oldPath: OVEN_SCHEDULE_FILE }] });
  given.classes[0].file = OVEN_SCHEDULE_MOVED_FILE;
  const currentTree = readCurrentTree(createRepository({ [OVEN_SCHEDULE_FILE]: `package bakery; ${OVEN_SCHEDULE_TEXT}`, [BAKERY_DESK_FILE]: `package bakery; ${BAKERY_DESK_TEXT}` }));
  const model = createDesignModel(given);

  // when
  const steps = listMigrationSteps(model, currentTree);
  const defects = findStepFileKindDefects(model, steps);

  // then
  assert.ok(steps.some(step => step.files.includes(OVEN_SCHEDULE_FILE) && step.files.includes(OVEN_SCHEDULE_MOVED_FILE)));
  assert.deepEqual(defects, []);
});

test("should report nothing when the step that updates the tests of a changed signature reaches a test file the model does not list", () => {
  // given
  const currentTree = readCurrentTree(createRepository({
    [OVEN_SCHEDULE_FILE]: OVEN_SCHEDULE_TEXT,
    [OVEN_SCHEDULE_TEST_FILE]: "class OvenScheduleTest { void shouldBookTheOvenWhenTheTrayIsReady() { new OvenSchedule().bookOven(\"tray-1\"); } }",
  }));
  const model = createDesignModel(createModelWithoutRemovedTests());

  // when
  const steps = listMigrationSteps(model, currentTree);
  const defects = findStepFileKindDefects(model, steps);

  // then
  assert.ok(steps.some(step => step.says === `updates or removes the tests that construct or call OvenSchedule: ${OVEN_SCHEDULE_TEST_FILE}`));
  assert.deepEqual(defects, []);
});

const BOOKING_TESTS = ["shouldBookTheOvenWhenTheTrayIsReady", "shouldRefuseABookingWhenTheOvenIsFull"];

// The model of the plan before, which lists the unit tests of OvenSchedule in its test file, and the model now, rebuilt from the tree with no test object of that file.
const createModelsWithTestsDroppedSinceThePlanBefore = testInnerAbstractions => {
  const given = createBakeryModel(testInnerAbstractions);
  given.decisions.tests.removed = [];
  const givenBefore = createBakeryModel(testInnerAbstractions);
  givenBefore.decisions.tests = { unit: [{ class: "OvenSchedule", file: OVEN_SCHEDULE_TEST_FILE, tests: BOOKING_TESTS }], integration: [], removed: [] };
  return { model: createDesignModel(given), modelBefore: createDesignModel(givenBefore) };
};

test("should report the removal against the plan before when the model does not list the test file", () => {
  // given
  const { model, modelBefore } = createModelsWithTestsDroppedSinceThePlanBefore([]);

  // when
  const defects = findStepFileKindDefects(model, listMigrationSteps(model, null), modelBefore);

  // then
  assert.deepEqual(defects.map(defect => [defect.code, defect.path]), [["removed-test-file-unlisted", "migration"]]);
  assert.equal(defects[0].sentence, `the test step of OvenSchedule removes ${BOOKING_TESTS.join(", ")} from ${OVEN_SCHEDULE_TEST_FILE} against the model of the plan before, and the model does not list that file; list the file as modified, or put the tests back in decisions.tests.unit where the change keeps them`);
});

test("should report nothing when the removal against the plan before is in a file the model marks modified", () => {
  // given
  const { model, modelBefore } = createModelsWithTestsDroppedSinceThePlanBefore([{ name: "OvenScheduleTest.java", kind: "modified" }]);

  // when
  const defects = findStepFileKindDefects(model, listMigrationSteps(model, null), modelBefore);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when the test step against the plan before only adds tests to a file the model does not list", () => {
  // given
  const { model: modelWithoutTests, modelBefore: modelWithTests } = createModelsWithTestsDroppedSinceThePlanBefore([]);

  // when
  const defects = findStepFileKindDefects(modelWithTests, listMigrationSteps(modelWithTests, null), modelWithoutTests);

  // then
  assert.deepEqual(defects, []);
});
