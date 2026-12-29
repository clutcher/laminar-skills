import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");
const FIXTURE = path.join(here, "fixtures/design/repair-jobs-design-model.json");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { MIGRATION_STAGES, listMigrationSteps } = await import(path.join(scripts, "migration/MigrationSteps.mjs"));

const STAGE_ORDER = Object.values(MIGRATION_STAGES);

const PARTS_FOLDER = "src/main/java/com/example/workshop/parts";

const readFixture = () => JSON.parse(fs.readFileSync(FIXTURE, "utf8"));

const findStepIndex = (steps, isTheStep) => steps.findIndex(isTheStep);

const createModelWithAMovedCoordinator = () => {
  const given = readFixture();
  const repairFolder = given.folders.find(folder => folder.path.endsWith("/repair"));
  repairFolder.innerAbstractions = repairFolder.innerAbstractions.filter(innerAbstraction => innerAbstraction.name !== "RepairDesk.java");
  given.folders.find(folder => folder.path.endsWith("/completion")).innerAbstractions.push({ name: "RepairDesk.java", kind: "moved", oldPath: "src/main/java/com/example/workshop/repair/RepairDesk.java" });
  const repairDesk = given.classes.find(theClass => theClass.name === "RepairDesk");
  repairDesk.file = "src/main/java/com/example/workshop/completion/RepairDesk.java";
  repairDesk.methods[1].body = "RepairJob job = repairJobRepository.findById(jobId).orElseThrow(() -> new JobNotFound(jobId));\nreturn job.finishOn(LocalDate.now(clock));";
  return given;
};

test("should order the steps by stage when the fixture model is migrated", () => {
  // given
  const model = createDesignModel(readFixture());

  // when
  const steps = listMigrationSteps(model);

  // then
  const stageIndexes = steps.map(step => STAGE_ORDER.indexOf(step.stage));
  assert.deepEqual(stageIndexes, [...stageIndexes].sort((first, second) => first - second));
  assert.deepEqual(steps.map(step => step.number), steps.map((step, at) => at + 1));
});

test("should place a move before the body change of the moved file when a moved class gets a body", () => {
  // given
  const model = createDesignModel(createModelWithAMovedCoordinator());

  // when
  const steps = listMigrationSteps(model);

  // then
  const moveAt = findStepIndex(steps, step => step.stage === MIGRATION_STAGES.MOVES_AND_RENAMES && step.says.startsWith("moves src/main/java/com/example/workshop/repair/RepairDesk.java"));
  const bodyAt = findStepIndex(steps, step => step.stage === MIGRATION_STAGES.BODIES && step.files.includes("src/main/java/com/example/workshop/completion/RepairDesk.java"));
  assert.ok(moveAt >= 0 && bodyAt > moveAt, `move at ${moveAt}, body at ${bodyAt}`);
});

test("should list no file that a later step creates when a rename step is planned with no current tree", () => {
  // given
  const model = createDesignModel(readFixture());

  // when
  const steps = listMigrationSteps(model);

  // then
  const renameStep = steps.find(step => step.says.startsWith("renames PartsCatalogue#findAllByPartNumber to findPartByNumberMap"));
  assert.deepEqual(renameStep.files, [`${PARTS_FOLDER}/PartsCatalogue.java`]);
});

test("should create a called class before its caller when both are created", () => {
  // given
  const model = createDesignModel(readFixture());

  // when
  const steps = listMigrationSteps(model).filter(step => step.stage === MIGRATION_STAGES.CREATED_CLASSES);

  // then
  const pricingAt = findStepIndex(steps, step => step.says.includes("InvoicePricing#priceLines"));
  const invoicingAt = findStepIndex(steps, step => step.says.includes("JobInvoicing#priceWork"));
  const completionAt = findStepIndex(steps, step => step.says.includes("JobCompletion#completeJob"));
  assert.ok(pricingAt < invoicingAt && invoicingAt < completionAt);
});

test("should write no body step for an interface when the model holds interfaces", () => {
  // given
  const model = createDesignModel(readFixture());

  // when
  const steps = listMigrationSteps(model);

  // then
  assert.equal(steps.find(step => step.stage === MIGRATION_STAGES.BODIES && step.says.includes("PartsCatalogue#")), undefined);
});

test("should remove a file after the bodies and before the tests when the model removes a file", () => {
  // given
  const given = readFixture();
  given.folders.find(folder => folder.path === PARTS_FOLDER).innerAbstractions.push({ name: "PartLookup.java", kind: "removed" });

  // when
  const steps = listMigrationSteps(createDesignModel(given));

  // then
  const removalAt = findStepIndex(steps, step => step.says === `removes the file ${PARTS_FOLDER}/PartLookup.java`);
  const lastBodyAt = steps.map(step => step.stage).lastIndexOf(MIGRATION_STAGES.BODIES);
  const firstTestAt = findStepIndex(steps, step => step.stage === MIGRATION_STAGES.TESTS);
  assert.ok(removalAt > lastBodyAt && removalAt < firstTestAt);
});

test("should name the test file of each test step when the model holds tests", () => {
  // given
  const model = createDesignModel(readFixture());

  // when
  const testSteps = listMigrationSteps(model).filter(step => step.stage === MIGRATION_STAGES.TESTS && step.says.startsWith("writes"));

  // then
  assert.deepEqual(testSteps.map(step => step.files), [
    ["src/test/java/com/example/workshop/invoicing/InvoicePricingTest.java"],
    ["src/test/java/com/example/workshop/web/RepairJobControllerFinishJobTest.java"],
    ["src/test/java/com/example/workshop/web/RepairJobControllerOpenJobTest.java"],
  ]);
});

test("should write the path it is given as JSON or Markdown when the command runs", () => {
  // given
  const folder = createTemporaryFolder("design-migration-");
  const markdownPath = path.join(folder, "results", "migration.md");
  const jsonPath = path.join(folder, "migration.json");

  // when
  const markdownRun = spawnSync(process.execPath, [path.join(scripts, "planMigration.mjs"), "--model", FIXTURE, "--out", markdownPath], { encoding: "utf8" });
  const jsonRun = spawnSync(process.execPath, [path.join(scripts, "planMigration.mjs"), "--model", FIXTURE, "--out", jsonPath], { encoding: "utf8" });

  // then
  assert.equal(markdownRun.status, 0);
  assert.match(markdownRun.stdout, /^RESULT \{"migration":".*migration\.md","steps":\d+,"groups":1,"defects":0,"findingSteps":0,"noSteps":0,"workflowFile":".*migration\.workflow\.js"\}/m);
  assert.match(fs.readFileSync(markdownPath, "utf8"), /^1\. \[folders\] creates the folder /m);
  assert.equal(jsonRun.status, 0);
  assert.equal(JSON.parse(fs.readFileSync(jsonPath, "utf8"))[0].stage, MIGRATION_STAGES.FOLDERS);
});

const { readCurrentTree } = await import(path.join(scripts, "migration/CurrentTree.mjs"));

const createRepository = filesByPath => {
  const repositoryRoot = createTemporaryFolder("design-migration-tree-");
  for (const [file, text] of Object.entries(filesByPath)) {
    fs.mkdirSync(path.dirname(path.join(repositoryRoot, file)), { recursive: true });
    fs.writeFileSync(path.join(repositoryRoot, file), text);
  }
  return repositoryRoot;
};

const createShopModel = () => ({
  version: 1,
  folders: [{ path: "src/shop", kind: "modified", innerAbstractions: [
    { name: "RentalDesk.java", kind: "modified" },
    { name: "Pricing.java", kind: "moved", oldPath: "src/old/Pricing.java" },
    { name: "Tariffs.java", kind: "created" },
  ] }],
  classes: [
    { file: "src/shop/RentalDesk.java", kindWord: "class", name: "RentalDesk", zone: "domain", exposed: true, does: "coordinates",
      methods: [
        { visibility: "public", name: "returnBike", parameters: [], returns: "void", calls: ["Pricing#price"], body: "pricing.price();" },
        { visibility: "public", name: "openShift", parameters: [], returns: "void" },
      ] },
    { file: "src/shop/Pricing.java", kindWord: "class", name: "Pricing", zone: "domain", exposed: true, does: "computes",
      methods: [{ visibility: "public", name: "price", oldName: "computePrice", parameters: [], returns: "int" }] },
    { file: "src/shop/Tariffs.java", kindWord: "class", name: "Tariffs", zone: "domain", exposed: false, does: "computes", group: 2,
      methods: [{ visibility: "public", name: "readTariff", parameters: [], returns: "int", calls: ["Pricing#price"] }] },
  ],
  decisions: { tests: { unit: [{ class: "Tariffs", file: "t/TariffsTest.java", tests: ["shouldReadTheSeasonTariffWhenItIsSummer"] }], integration: [] } },
});

test("should list the current callers of an old name from the tree and never a file a later step creates", () => {
  // given
  const repositoryRoot = createRepository({
    "src/old/Pricing.java": "class Pricing { int computePrice() { return 1; } }",
    "src/shop/RentalDesk.java": "class RentalDesk { void returnBike() { pricing.computePrice(); } }",
    "src/report/Summary.java": "class Summary { Pricing pricing; int read() { return pricing.computePrice(); } }",
    "src/meter/Meter.java": "class Meter { int read() { return gauge.computePrice(); } }",
  });

  // when
  const steps = listMigrationSteps(createDesignModel(createShopModel()), readCurrentTree(repositoryRoot));

  // then
  const renameStep = steps.find(step => step.says.startsWith("renames Pricing#computePrice to price"));
  assert.deepEqual(renameStep.files.sort(), ["src/report/Summary.java", "src/shop/Pricing.java", "src/shop/RentalDesk.java"]);
});

test("should list a caller by the qualified name when another module also holds a class of the same simple name", () => {
  // given
  const repositoryRoot = createRepository({
    "src/old/Pricing.java": "package old;\nclass Pricing { int computePrice() { return 1; } }",
    "src/shop/RentalDesk.java": "package shop;\nimport old.Pricing;\nclass RentalDesk { void returnBike() { pricing.computePrice(); } }",
    "src/report/Summary.java": "package report;\nimport old.Pricing;\nclass Summary { Pricing pricing; int read() { return pricing.computePrice(); } }",
    "fleet/src/tolls/Pricing.java": "package tolls;\nclass Pricing { int computePrice() { return 2; } }",
    "fleet/src/tolls/TollGate.java": "package tolls;\nclass TollGate { Pricing pricing; int open() { return pricing.computePrice(); } }",
    "fleet/src/trips/TripCost.java": "package trips;\nimport tolls.Pricing;\nclass TripCost { Pricing pricing; int read() { return pricing.computePrice(); } }",
  });

  // when
  const steps = listMigrationSteps(createDesignModel(createShopModel()), readCurrentTree(repositoryRoot));

  // then
  const renameStep = steps.find(step => step.says.startsWith("renames Pricing#computePrice to price"));
  assert.deepEqual(renameStep.files.sort(), ["src/report/Summary.java", "src/shop/Pricing.java", "src/shop/RentalDesk.java"]);
});

test("should write 1 hand step in the group of its folder for a modified file in no language the scripts read", () => {
  // given
  const given = createShopModel();
  given.folders.push({ path: "src/shop/wiring", kind: "modified", innerAbstractions: [{ name: "beans.xml", kind: "modified" }, { name: "Tolls.java", kind: "created" }] });
  given.classes.push({ file: "src/shop/wiring/Tolls.java", kindWord: "class", name: "Tolls", zone: "domain", exposed: false, does: "computes", group: 2, methods: [] });

  // when
  const steps = listMigrationSteps(createDesignModel(given));

  // then
  const handSteps = steps.filter(step => step.says.startsWith("not modelled:"));
  assert.deepEqual(handSteps.map(step => [step.group, step.says, step.files]), [[2, "not modelled: edit src/shop/wiring/beans.xml by hand (no class of the model)", ["src/shop/wiring/beans.xml"]]]);
});

test("should write the hand step of a modified file with no class of the model in the group its inner abstraction gives", () => {
  // given
  const given = createShopModel();
  given.folders.push({ path: "src/shop/settings", kind: "modified", innerAbstractions: [{ name: "application.yml", kind: "modified", group: 3 }] });
  given.folders.push({ path: "docs", kind: "modified", innerAbstractions: [{ name: "rentals.md", kind: "modified" }] });

  // when
  const steps = listMigrationSteps(createDesignModel(given));

  // then
  const handSteps = steps.filter(step => step.says.startsWith("not modelled:"));
  assert.deepEqual(handSteps.map(step => [step.group, step.says]), [
    [1, "not modelled: edit docs/rentals.md by hand (no class of the model)"],
    [3, "not modelled: edit src/shop/settings/application.yml by hand (no class of the model)"],
  ]);
});

test("should write no body step for a pure move, a created file or an unchanged method of a modified class", () => {
  // given
  const model = createDesignModel(createShopModel());

  // when
  const bodySteps = listMigrationSteps(model).filter(step => step.stage === MIGRATION_STAGES.BODIES);

  // then
  assert.deepEqual(bodySteps.map(step => step.says.split(",")[0]), ["writes the bodies of Pricing#price", "writes the bodies of RentalDesk#returnBike"]);
});

test("should write a method of a modified class whose parameters differ from the tree as a body step", () => {
  // given
  const repositoryRoot = createRepository({ "src/shop/RentalDesk.java": "class RentalDesk { void returnBike() {} void openShift(int hour) {} }", "src/old/Pricing.java": "class Pricing { int computePrice() { return 1; } }" });

  // when
  const bodySteps = listMigrationSteps(createDesignModel(createShopModel()), readCurrentTree(repositoryRoot)).filter(step => step.stage === MIGRATION_STAGES.BODIES);

  // then
  assert.ok(bodySteps.some(step => step.says.startsWith("writes the bodies of RentalDesk#returnBike, RentalDesk#openShift")));
});

test("should write no body step for a method whose signature the tree holds unchanged", () => {
  // given
  const repositoryRoot = createRepository({ "src/shop/RentalDesk.java": "class RentalDesk { void returnBike() {} void openShift() {} }", "src/old/Pricing.java": "class Pricing { int computePrice() { return 1; } }" });

  // when
  const bodySteps = listMigrationSteps(createDesignModel(createShopModel()), readCurrentTree(repositoryRoot)).filter(step => step.stage === MIGRATION_STAGES.BODIES);

  // then
  assert.ok(bodySteps.some(step => step.says.startsWith("writes the bodies of RentalDesk#returnBike, with")));
  assert.ok(!bodySteps.some(step => step.says.includes("RentalDesk#openShift")));
});

test("should write a new method of a modified class as a body step when the tree does not hold it", () => {
  // given
  const repositoryRoot = createRepository({ "src/shop/RentalDesk.java": "class RentalDesk { void returnBike() {} }", "src/old/Pricing.java": "class Pricing { int computePrice() { return 1; } }" });

  // when
  const bodySteps = listMigrationSteps(createDesignModel(createShopModel()), readCurrentTree(repositoryRoot)).filter(step => step.stage === MIGRATION_STAGES.BODIES);

  // then
  assert.ok(bodySteps.some(step => step.says.startsWith("writes the bodies of RentalDesk#returnBike, RentalDesk#openShift")));
});

test("should order the steps by group and then by stage when classes carry a group", () => {
  // given
  const model = createDesignModel(createShopModel());

  // when
  const steps = listMigrationSteps(model);

  // then
  assert.deepEqual(steps.map(step => [step.group, step.stage]), [
    [1, MIGRATION_STAGES.MOVES_AND_RENAMES],
    [1, MIGRATION_STAGES.MOVES_AND_RENAMES],
    [1, MIGRATION_STAGES.CHANGED_MEMBERS],
    [1, MIGRATION_STAGES.BODIES],
    [1, MIGRATION_STAGES.BODIES],
    [2, MIGRATION_STAGES.CREATED_CLASSES],
    [2, MIGRATION_STAGES.TESTS],
  ]);
});

test("should join a folder path that ends in a slash with 1 slash when the migration is planned", () => {
  // given
  const given = createShopModel();
  given.folders[0].path = "src/shop/";

  // when
  const steps = listMigrationSteps(createDesignModel(given));

  // then
  assert.ok(steps.every(step => step.files.every(file => !file.includes("//"))));
  assert.ok(steps.some(step => step.says === "creates src/shop/Tariffs.java with Tariffs and the bodies of Tariffs#readTariff"));
});

test("should print each migration group and the current tree line when the command runs with --repo", () => {
  // given
  const repositoryRoot = createRepository({ "src/old/Pricing.java": "class Pricing { int computePrice() { return 1; } }" });
  const folder = createTemporaryFolder("design-migration-repo-");
  const modelPath = path.join(folder, "design-model.json");
  fs.writeFileSync(modelPath, JSON.stringify(createShopModel()));
  const outPath = path.join(folder, "migration.md");

  // when
  const run = spawnSync(process.execPath, [path.join(scripts, "planMigration.mjs"), "--model", modelPath, "--out", outPath, "--repo", repositoryRoot], { encoding: "utf8" });

  // then
  assert.equal(run.status, 0);
  const migrationText = fs.readFileSync(outPath, "utf8");
  assert.match(migrationText, /^Current tree: read from /m);
  assert.match(migrationText, /^## Migration group 1\n\nSelf-check: judge calls about \d+ · dollars about \$\d+\.\d\d\n\n1\. /m);
  assert.match(migrationText, /^## Migration group 2$/m);
  assert.doesNotMatch(migrationText, /keeps the build/);
});

test("should write no created-class step for a created folder that its enclosing abstraction lists as its inner abstraction", () => {
  // given
  const given = createShopModel();
  given.folders[0].kind = "created";
  given.folders.unshift({ path: "src", kind: "modified", innerAbstractions: [{ name: "shop", kind: "created" }] });

  // when
  const steps = listMigrationSteps(createDesignModel(given));

  // then
  assert.deepEqual(steps.filter(step => step.stage === MIGRATION_STAGES.CREATED_CLASSES).map(step => step.files[0]), ["src/shop/Tariffs.java"]);
  assert.ok(steps.some(step => step.stage === MIGRATION_STAGES.FOLDERS && step.files[0] === "src/shop/"));
});

const listStepsOfTheSeasonsFolder = steps => steps
  .filter(step => step.files.some(file => file.startsWith("src/shop/seasons") || file.startsWith("src/old/seasons")))
  .map(step => [step.stage, step.group, step.says, step.files]);

test("should write a folder step for each kind of an inner abstraction with no extension that no folder of the model lists", () => {
  // given
  const createdInnerAbstractionModel = createShopModel();
  createdInnerAbstractionModel.folders[0].innerAbstractions.push({ name: "seasons", kind: "created" });
  const removedInnerAbstractionModel = createShopModel();
  removedInnerAbstractionModel.folders[0].innerAbstractions.push({ name: "seasons", kind: "removed" });
  const movedInnerAbstractionModel = createShopModel();
  movedInnerAbstractionModel.folders[0].innerAbstractions.push({ name: "seasons", kind: "moved", oldPath: "src/old/seasons" });

  // when
  const createdInnerAbstractionSteps = listMigrationSteps(createDesignModel(createdInnerAbstractionModel));
  const removedInnerAbstractionSteps = listMigrationSteps(createDesignModel(removedInnerAbstractionModel));
  const movedInnerAbstractionSteps = listMigrationSteps(createDesignModel(movedInnerAbstractionModel));

  // then
  assert.deepEqual(listStepsOfTheSeasonsFolder(createdInnerAbstractionSteps), [[MIGRATION_STAGES.FOLDERS, 1, "creates the folder src/shop/seasons/", ["src/shop/seasons/"]]]);
  assert.deepEqual(listStepsOfTheSeasonsFolder(removedInnerAbstractionSteps), [[MIGRATION_STAGES.REMOVALS, 2, "removes the folder src/shop/seasons/", ["src/shop/seasons/"]]]);
  assert.deepEqual(listStepsOfTheSeasonsFolder(movedInnerAbstractionSteps), [[MIGRATION_STAGES.MOVES_AND_RENAMES, 1, "moves the folder src/old/seasons/ to src/shop/seasons/", ["src/old/seasons/", "src/shop/seasons/"]]]);
});

test("should write 1 folder step for a removed inner abstraction that the model also lists as a removed folder", () => {
  // given
  const given = createShopModel();
  given.folders[0].innerAbstractions.push({ name: "seasons", kind: "removed" });
  given.folders.push({ path: "src/shop/seasons", kind: "removed", innerAbstractions: [] });

  // when
  const steps = listMigrationSteps(createDesignModel(given));

  // then
  assert.deepEqual(listStepsOfTheSeasonsFolder(steps), [[MIGRATION_STAGES.REMOVALS, 2, "removes the folder src/shop/seasons/", ["src/shop/seasons/"]]]);
});

test("should write a hand step for a modified dotted inner abstraction that no folder lists and that holds a class file", () => {
  // given
  const dottedFolder = "src/shop/rates.v2";
  const given = createShopModel();
  given.folders[0].innerAbstractions.push({ name: "rates.v2", kind: "modified" });
  given.classes.push({ file: `${dottedFolder}/Rate.java`, kindWord: "class", name: "Rate", zone: "domain", exposed: false, does: "computes", methods: [] });

  // when
  const steps = listMigrationSteps(createDesignModel(given));

  // then
  assert.deepEqual(steps.filter(step => step.files.includes(dottedFolder)).map(step => [step.stage, step.says]), [[MIGRATION_STAGES.BODIES, `not modelled: edit ${dottedFolder} by hand (framework wiring)`]]);
});

test("should write no hand step for a modified dotted inner abstraction that the model lists as a folder", () => {
  // given
  const dottedFolder = "src/shop/rates.v2";
  const given = createShopModel();
  given.folders[0].innerAbstractions.push({ name: "rates.v2", kind: "modified" });
  given.folders.push({ path: dottedFolder, kind: "modified", innerAbstractions: [] });

  // when
  const steps = listMigrationSteps(createDesignModel(given));

  // then
  assert.deepEqual(steps.filter(step => step.files.includes(dottedFolder)), []);
});

test("should remove the old file of a created class in the group of that class, right after its step", () => {
  // given
  const given = createShopModel();
  given.folders.push({ path: "src/old", kind: "modified", innerAbstractions: [{ name: "Rental.java", kind: "removed" }] });
  given.folders[0].innerAbstractions.push({ name: "Rental.java", kind: "created", oldPath: "src/old/Rental.java" });
  given.classes.push({ file: "src/shop/Rental.java", kindWord: "record", name: "Rental", zone: "domain", exposed: true, group: 2, fields: [{ name: "hours", type: "Hours" }], methods: [] });

  // when
  const steps = listMigrationSteps(createDesignModel(given));

  // then
  const createAt = findStepIndex(steps, step => step.says.startsWith("creates src/shop/Rental.java"));
  assert.deepEqual([steps[createAt].group, steps[createAt + 1]], [2, { number: createAt + 2, stage: MIGRATION_STAGES.REMOVALS, group: 2, says: "removes the file src/old/Rental.java, whose code src/shop/Rental.java now holds", files: ["src/old/Rental.java"], existingDefect: false }]);
  assert.equal(steps.filter(step => step.files.includes("src/old/Rental.java") && step.stage === MIGRATION_STAGES.REMOVALS).length, 1);
});

test("should list the files that import a moved class and those beside its old file, and say it updates their imports", () => {
  // given
  const repositoryRoot = createRepository({
    "src/old/Pricing.java": "package old;\nclass Pricing { int computePrice() { return 1; } }",
    "src/old/Audit.java": "package old;\nclass Audit { Pricing pricing; }",
    "src/report/Summary.java": "package report;\nimport old.Pricing;\nclass Summary { Pricing pricing; }",
    "src/report/Notes.java": "package report;\nclass Notes { String text = \"Pricing\"; }",
  });

  // when
  const steps = listMigrationSteps(createDesignModel(createShopModel()), readCurrentTree(repositoryRoot));

  // then
  const moveStep = steps.find(step => step.says.startsWith("moves src/old/Pricing.java to src/shop/Pricing.java"));
  assert.equal(moveStep.says, "moves src/old/Pricing.java to src/shop/Pricing.java, with no change of behavior; updates the imports of src/report/Summary.java, src/old/Audit.java");
  assert.ok(moveStep.files.includes("src/report/Summary.java") && moveStep.files.includes("src/old/Audit.java"));
});

test("should write the bodies of a created class in its created-class step and of a modified class in the bodies stage", () => {
  // given
  const model = createDesignModel(createShopModel());

  // when
  const steps = listMigrationSteps(model);

  // then
  assert.equal(steps.find(step => step.stage === MIGRATION_STAGES.CREATED_CLASSES).says, "creates src/shop/Tariffs.java with Tariffs and the bodies of Tariffs#readTariff");
  assert.ok(!steps.some(step => step.stage === MIGRATION_STAGES.BODIES && step.files.includes("src/shop/Tariffs.java")));
});

test("should say a class created from an old file updates the imports of the files that import it", () => {
  // given
  const repositoryRoot = createRepository({
    "src/old/Rental.java": "package old;\nrecord Rental(Hours hours) {}",
    "src/old/Return.java": "package old;\nclass Return { Rental rental; }",
    "src/report/Summary.java": "package report;\nimport old.Rental;\nclass Summary { Rental rental; }",
    "src/old/Pricing.java": "class Pricing { int computePrice() { return 1; } }",
  });
  const given = createShopModel();
  given.folders.push({ path: "src/old", kind: "modified", innerAbstractions: [{ name: "Rental.java", kind: "removed" }] });
  given.folders[0].innerAbstractions.push({ name: "Rental.java", kind: "created", oldPath: "src/old/Rental.java" });
  given.classes.push({ file: "src/shop/Rental.java", kindWord: "record", name: "Rental", zone: "domain", exposed: true, group: 2, fields: [{ name: "hours", type: "Hours" }], methods: [] });

  // when
  const steps = listMigrationSteps(createDesignModel(given), readCurrentTree(repositoryRoot));

  // then
  const createStep = steps.find(step => step.says.startsWith("creates src/shop/Rental.java"));
  assert.equal(createStep.group, 2);
  assert.equal(createStep.says, "creates src/shop/Rental.java with Rental, taking its code from src/old/Rental.java; updates the imports of src/report/Summary.java, src/old/Return.java");
});

const { findGroupOrderDefects } = await import(path.join(scripts, "migration/GroupOrder.mjs"));
const { writeMigrationText } = await import(path.join(scripts, "migration/MigrationText.mjs"));

test("should write no body step for a method marked unchanged when the tree holds another signature", () => {
  // given
  const repositoryRoot = createRepository({ "src/shop/RentalDesk.java": "class RentalDesk {\n  public void returnBike() { pricing.computePrice(); }\n  public void openShift(String clerkId) {}\n}\n" });
  const given = createShopModel();
  given.classes[0].methods[1].unchanged = true;

  // when
  const steps = listMigrationSteps(createDesignModel(given), readCurrentTree(repositoryRoot));

  // then
  const bodyStep = steps.find(step => step.stage === MIGRATION_STAGES.BODIES && step.files.includes("src/shop/RentalDesk.java"));
  assert.equal(bodyStep.says, "writes the bodies of RentalDesk#returnBike, with the bodies the model gives for RentalDesk#returnBike");
});

test("should report a step that writes a class naming a class a later group creates and reorder nothing", () => {
  // given
  const given = createShopModel();
  given.classes[0].fields = [{ name: "tariffs", type: "Tariffs" }];
  const model = createDesignModel(given);
  const steps = listMigrationSteps(model);

  // when
  const defects = findGroupOrderDefects(model, steps);

  // then
  assert.deepEqual(defects.map(defect => [defect.code, defect.path]), [["group-order-broken", "classes[0]"]]);
  assert.match(defects[0].sentence, /^step \d+ of migration group 1 writes RentalDesk, which names Tariffs, and step \d+ creates Tariffs in the later group 2$/);
  assert.deepEqual(listMigrationSteps(model), steps);
});

test("should write each existing defect as its own step in its labeled group and leave its member out of the other steps", () => {
  // given
  const given = createShopModel();
  given.decisions.existingDefects = [{ class: "RentalDesk", member: "openShift", defect: "takes the opening hour as a bare number", fix: "takes OpeningHour", group: 3 }];
  given.classes[0].methods[1].body = "shiftLog.open();";

  // when
  const steps = listMigrationSteps(createDesignModel(given));
  const migrationText = writeMigrationText(steps, "Current tree: not read");

  // then
  const fixStep = steps.find(step => step.group === 3);
  assert.deepEqual([fixStep.stage, fixStep.says, fixStep.files, fixStep.existingDefect], [MIGRATION_STAGES.CHANGED_MEMBERS, "fixes openShift of RentalDesk: takes OpeningHour", ["src/shop/RentalDesk.java"], true]);
  assert.ok(!steps.some(step => step.group !== 3 && step.stage === MIGRATION_STAGES.BODIES && step.says.includes("openShift")));
  assert.match(steps.find(step => step.group === 1 && step.stage === MIGRATION_STAGES.CHANGED_MEMBERS).says, /, except RentalDesk#openShift, which group 3 fixes$/);
  assert.match(migrationText, /## Migration group 3: existing defect of the modified class\n/);
});

test("should write a field rename once in the group of its existing defect when the defect names the old name", () => {
  // given
  const given = createShopModel();
  given.classes[0].fields = [{ name: "shiftLog", type: "ShiftLog", oldName: "log" }];
  given.decisions.existingDefects = [{ class: "RentalDesk", member: "log", defect: "the clipped name hides what the log records", fix: "rename the field to shiftLog", group: 3 }];

  // when
  const steps = listMigrationSteps(createDesignModel(given));

  // then
  const fieldSteps = steps.filter(step => step.says.startsWith("renames RentalDesk#log") || step.says.startsWith("fixes log"));
  assert.deepEqual(fieldSteps.map(step => [step.group, step.stage, step.says, step.existingDefect]), [[3, MIGRATION_STAGES.MOVES_AND_RENAMES, "renames RentalDesk#log to shiftLog, with no change of behavior", true]]);
  assert.match(steps.find(step => step.group === 1 && step.stage === MIGRATION_STAGES.CHANGED_MEMBERS).says, /, except RentalDesk#log, which group 3 fixes$/);
});

test("should write a method rename once in the group of its existing defect when the defect names the new name", () => {
  // given
  const given = createShopModel();
  given.decisions.existingDefects = [{ class: "Pricing", member: "price", defect: "the old name predicts a computation the method does not run", fix: "rename the method to price", group: 3 }];

  // when
  const steps = listMigrationSteps(createDesignModel(given));

  // then
  const priceSteps = steps.filter(step => step.says.includes("Pricing#computePrice") || step.says.startsWith("fixes price"));
  assert.deepEqual(priceSteps.map(step => [step.group, step.says]), [[3, "renames Pricing#computePrice to price, with no change of behavior"]]);
});

test("should keep a rename in the group of its class and the existing defect step when the defect names another member", () => {
  // given
  const given = createShopModel();
  given.decisions.existingDefects = [{ class: "RentalDesk", member: "openShift", defect: "takes the opening hour as a bare number", fix: "takes OpeningHour", group: 3 }];

  // when
  const steps = listMigrationSteps(createDesignModel(given));

  // then
  assert.equal(steps.find(step => step.says.startsWith("renames Pricing#computePrice to price")).group, 1);
  assert.equal(steps.find(step => step.group === 3).says, "fixes openShift of RentalDesk: takes OpeningHour");
});

test("should put an integration test into the highest group of the classes its entry's path names", () => {
  // given
  const given = createShopModel();
  given.classes.find(theClass => theClass.name === "Pricing").group = 3;
  given.decisions.tests.integration = [{ entry: "RentalDesk#returnBike", file: "t/RentalDeskIT.java", substitutes: [], tests: ["shouldChargeTheTariffWhenTheBikeIsReturned"] }];

  // when
  const steps = listMigrationSteps(createDesignModel(given));

  // then
  assert.equal(steps.find(step => step.says.startsWith("writes the integration tests of RentalDesk#returnBike")).group, 3);
});

test("should list the tests to update in the group of a modified class whose public signature changes", () => {
  // given
  const repositoryRoot = createRepository({
    "src/old/Pricing.java": "class Pricing { int computePrice() { return 1; } }",
    "src/shop/RentalDesk.java": "class RentalDesk { void returnBike() {} void openShift(String day) {} }",
    "src/test/shop/RentalDeskTest.kt": "class RentalDeskTest { val desk = RentalDesk() }",
    "src/test/shop/TariffsTest.kt": "class TariffsTest { val tariffs = Tariffs() }",
  });

  // when
  const steps = listMigrationSteps(createDesignModel(createShopModel()), readCurrentTree(repositoryRoot));

  // then
  const updateSteps = steps.filter(step => step.says.startsWith("updates or removes"));
  assert.deepEqual(updateSteps.map(step => [step.stage, step.group, step.says, step.files]), [
    [MIGRATION_STAGES.TESTS, 1, "updates or removes the tests that construct or call RentalDesk: src/test/shop/RentalDeskTest.kt", ["src/test/shop/RentalDeskTest.kt"]],
  ]);
});

const NURSERY = "src/main/java/nursery";

const POSTAL_SUPPLIER_FILE = `${NURSERY}/PostalSeedSupplier.java`;

const SEED_ORDER_PARAMETERS = [{ name: "seedType", type: "String" }, { name: "deliveryDay", type: "LocalDate" }];

// A seed nursery whose supplier interface now takes a delivery day; a parcel supplier replaces the postal supplier, whose file the model removes in the given group.
const createNurseryModel = groupOfThePostalSupplier => ({
  version: 1,
  folders: [{ path: NURSERY, kind: "modified", innerAbstractions: [
    { name: "SeedSupplier.java", kind: "modified" },
    { name: "PostalSeedSupplier.java", kind: "removed" },
    { name: "ParcelSeedSupplier.java", kind: "created" },
  ] }],
  classes: [
    { file: `${NURSERY}/SeedSupplier.java`, kindWord: "interface", name: "SeedSupplier", zone: "spi", exposed: true, group: 1,
      methods: [{ visibility: "public", name: "orderSeeds", parameters: SEED_ORDER_PARAMETERS, returns: "void" }] },
    { file: POSTAL_SUPPLIER_FILE, kindWord: "class", name: "PostalSeedSupplier", zone: "out", exposed: false, implements: ["SeedSupplier"], group: groupOfThePostalSupplier,
      methods: [{ visibility: "public", name: "orderSeeds", unchanged: true, parameters: [{ name: "seedType", type: "String" }], returns: "void" }] },
    { file: `${NURSERY}/ParcelSeedSupplier.java`, kindWord: "class", name: "ParcelSeedSupplier", zone: "out", exposed: false, implements: ["SeedSupplier"], group: 2,
      methods: [{ visibility: "public", name: "orderSeeds", parameters: SEED_ORDER_PARAMETERS, returns: "void", body: "parcels.send(seedType, deliveryDay);" }] },
  ],
  decisions: { tests: { unit: [], integration: [] } },
});

const NURSERY_TREE = {
  [`${NURSERY}/SeedSupplier.java`]: "interface SeedSupplier { void orderSeeds(String seedType); }",
  [POSTAL_SUPPLIER_FILE]: "class PostalSeedSupplier implements SeedSupplier { public void orderSeeds(String seedType) { post.send(seedType); } }",
};

const findChangedMemberStep = (steps, group) => steps.find(step => step.stage === MIGRATION_STAGES.CHANGED_MEMBERS && step.group === group);

test("should update an implementer that a later group removes in the group of the changed interface", () => {
  // given
  const model = createDesignModel(createNurseryModel(2));

  // when
  const steps = listMigrationSteps(model, readCurrentTree(createRepository(NURSERY_TREE)));

  // then
  const changedMemberStep = findChangedMemberStep(steps, 1);
  assert.ok(changedMemberStep.files.includes(POSTAL_SUPPLIER_FILE));
  assert.match(changedMemberStep.says, /; updates the callers of the changed signatures in src\/main\/java\/nursery\/PostalSeedSupplier\.java, which group 2 removes$/);
  assert.deepEqual(findGroupOrderDefects(model, steps), []);
});

test("should keep out a removed implementer whose removal stands in the group of the change", () => {
  // given
  const model = createDesignModel(createNurseryModel(1));

  // when
  const steps = listMigrationSteps(model, readCurrentTree(createRepository(NURSERY_TREE)));

  // then
  const stepsThatUpdateThePostalSupplier = steps.filter(step => step.group === 1 && step.stage !== MIGRATION_STAGES.REMOVALS && step.files.includes(POSTAL_SUPPLIER_FILE));
  assert.deepEqual(stepsThatUpdateThePostalSupplier, []);
  const removalStep = steps.find(step => step.stage === MIGRATION_STAGES.REMOVALS && step.files.includes(POSTAL_SUPPLIER_FILE));
  assert.deepEqual([removalStep.group, removalStep.says], [1, `removes the file ${POSTAL_SUPPLIER_FILE}`]);
});

const RENTAL = "src/main/rental";

const FIXED_TARIFF_SOURCE_FILE = "src/test/rental/FixedTariffSource.java";

// A bike rental whose tariff source of the zone spi now returns Money in place of Tariff, with the same parameters.
const createRentalModel = () => ({
  version: 1,
  folders: [{ path: RENTAL, kind: "modified", innerAbstractions: [
    { name: "TariffSource.java", kind: "modified" },
    { name: "RentalDesk.java", kind: "modified" },
    { name: "StoredTariffSource.java", kind: "modified" },
  ] }],
  classes: [
    { file: `${RENTAL}/TariffSource.java`, kindWord: "interface", name: "TariffSource", zone: "spi", exposed: true, group: 1,
      methods: [{ visibility: "public", name: "readTariff", parameters: [{ name: "bikeType", type: "String" }], returns: "Money" }] },
    { file: `${RENTAL}/RentalDesk.java`, kindWord: "class", name: "RentalDesk", zone: "domain", exposed: true, does: "coordinates", group: 2,
      methods: [{ visibility: "public", name: "rentBike", parameters: [{ name: "bikeType", type: "String" }], returns: "Money", calls: ["TariffSource#readTariff"], body: "return tariffs.readTariff(bikeType);" }] },
    { file: `${RENTAL}/StoredTariffSource.java`, kindWord: "class", name: "StoredTariffSource", zone: "out", exposed: false, implements: ["TariffSource"], group: 2,
      methods: [{ visibility: "public", name: "readTariff", parameters: [{ name: "bikeType", type: "String" }], returns: "Money", body: "return table.findPrice(bikeType);" }] },
  ],
  decisions: { tests: { unit: [], integration: [] } },
});

test("should update the caller, the implementer and the test substitute in the group of a changed return type", () => {
  // given
  const repositoryRoot = createRepository({
    [`${RENTAL}/TariffSource.java`]: "interface TariffSource {\n  Tariff readTariff(String bikeType);\n}\n",
    [`${RENTAL}/RentalDesk.java`]: "class RentalDesk {\n  public Tariff rentBike(String bikeType) { return null; }\n}\n",
    [`${RENTAL}/StoredTariffSource.java`]: "class StoredTariffSource implements TariffSource {\n  public Tariff readTariff(String bikeType) { return table.find(bikeType); }\n}\n",
    [FIXED_TARIFF_SOURCE_FILE]: "class FixedTariffSource implements TariffSource {\n  public Tariff readTariff(String bikeType) { return Tariff.FLAT; }\n}\n",
  });

  // when
  const steps = listMigrationSteps(createDesignModel(createRentalModel()), readCurrentTree(repositoryRoot));

  // then
  const changedMemberStep = findChangedMemberStep(steps, 1);
  assert.ok(changedMemberStep.files.includes(`${RENTAL}/RentalDesk.java`));
  assert.ok(changedMemberStep.files.includes(`${RENTAL}/StoredTariffSource.java`));
  assert.ok(steps.some(step => step.stage === MIGRATION_STAGES.TESTS && step.group === 1 && step.files.includes(FIXED_TARIFF_SOURCE_FILE)));
});

const createTariffMethod = returns => ({ name: "readTariff", parameters: [{ name: "bikeType" }], ...(returns ? { returns } : {}) });

test("should read a method whose return type changed as a changed signature", () => {
  // given
  const currentTree = readCurrentTree(createRepository({
    "src/rental/TariffSource.java": "interface TariffSource {\n  Tariff readTariff(String bikeType);\n}\n",
    "src/rental/tariffSource.ts": "export interface TariffSource {\n  readTariff(bikeType: string): Promise<Tariff>;\n}\n",
    "src/rental/TariffSource.kt": "interface TariffSource {\n  fun readTariff(bikeType: String): Tariff\n}\n",
  }));
  const files = ["src/rental/TariffSource.java", "src/rental/tariffSource.ts", "src/rental/TariffSource.kt"];

  // when
  const newReturnType = files.map(file => currentTree.holdsTheSignature(file, createTariffMethod("Money")));
  const oldReturnType = files.map(file => currentTree.holdsTheSignature(file, createTariffMethod("Tariff")));
  const noReturnType = files.map(file => currentTree.holdsTheSignature(file, createTariffMethod(null)));

  // then
  assert.deepEqual(newReturnType, [false, false, false]);
  assert.deepEqual(oldReturnType, [true, true, true]);
  assert.deepEqual(noReturnType, [true, true, true]);
});

test("should compare only the parameters when the declaration in the file states no return type", () => {
  // given
  const currentTree = readCurrentTree(createRepository({
    "src/rental/FixedTariffSource.kt": "class FixedTariffSource : TariffSource {\n  override fun readTariff(bikeType: String) = Tariff.FLAT\n}\n",
    "src/rental/fixedTariffSource.ts": "export class FixedTariffSource {\n  readTariff(bikeType: string) {\n    return flatTariff;\n  }\n}\n",
    "src/rental/RentalDesk.java": "class RentalDesk {\n  public void rentBike(String bikeType) {\n    Tariff tariff = tariffs.readTariff(bikeType);\n  }\n}\n",
  }));
  const files = ["src/rental/FixedTariffSource.kt", "src/rental/fixedTariffSource.ts", "src/rental/RentalDesk.java"];

  // when
  const heldSignatures = files.map(file => currentTree.holdsTheSignature(file, createTariffMethod("Money")));

  // then
  assert.deepEqual(heldSignatures, [true, true, true]);
});

const LATER_GROUP_LINE = "(change only the lines that the new signature breaks; the rest of this class is group 2)";

// The bike rental where the tariff source also renames fetchTariff to readTariff; the desk and the stored source are changed classes of group 2.
const createRenamedTariffModel = () => {
  const given = createRentalModel();
  for (const theClass of given.classes.filter(theClass => theClass.name.endsWith("TariffSource"))) theClass.methods[0].oldName = "fetchTariff";
  return given;
};

const createRenamedTariffTree = currentReturnType => ({
  [`${RENTAL}/TariffSource.java`]: `interface TariffSource {\n  ${currentReturnType} fetchTariff(String bikeType);\n}\n`,
  [`${RENTAL}/RentalDesk.java`]: `class RentalDesk {\n  TariffSource tariffs;\n  public ${currentReturnType} rentBike(String bikeType) { return tariffs.fetchTariff(bikeType); }\n}\n`,
  [`${RENTAL}/StoredTariffSource.java`]: `class StoredTariffSource implements TariffSource {\n  public ${currentReturnType} fetchTariff(String bikeType) { return table.find(bikeType); }\n}\n`,
  [FIXED_TARIFF_SOURCE_FILE]: `class FixedTariffSource implements TariffSource {\n  public ${currentReturnType} fetchTariff(String bikeType) { return null; }\n}\n`,
});

const findRenameStep = (steps, className) => steps.find(step => step.stage === MIGRATION_STAGES.MOVES_AND_RENAMES && step.says.startsWith(`renames ${className}#fetchTariff`));

test("should carry the new signature to the caller, the implementer and the test substitute in the group of a rename that changes the return type", () => {
  // given
  const repositoryRoot = createRepository(createRenamedTariffTree("Tariff"));

  // when
  const steps = listMigrationSteps(createDesignModel(createRenamedTariffModel()), readCurrentTree(repositoryRoot));

  // then
  const renameStep = findRenameStep(steps, "TariffSource");
  assert.equal(renameStep.group, 1);
  assert.match(renameStep.says, /^renames TariffSource#fetchTariff to readTariff and changes its signature to that of the model; updates the files that read it: /);
  assert.deepEqual([...renameStep.files].sort(), [`${RENTAL}/RentalDesk.java`, `${RENTAL}/StoredTariffSource.java`, `${RENTAL}/TariffSource.java`, FIXED_TARIFF_SOURCE_FILE]);
  assert.ok(renameStep.says.includes(`${RENTAL}/RentalDesk.java ${LATER_GROUP_LINE}`));
  assert.ok(renameStep.says.includes(`${RENTAL}/StoredTariffSource.java ${LATER_GROUP_LINE}`));
  assert.match(renameStep.says, /src\/test\/rental\/FixedTariffSource\.java(, |$)/);
});

test("should tell the later group that the group of the rename already changed the lines its new signature breaks", () => {
  // given
  const repositoryRoot = createRepository(createRenamedTariffTree("Tariff"));

  // when
  const steps = listMigrationSteps(createDesignModel(createRenamedTariffModel()), readCurrentTree(repositoryRoot));

  // then
  const laterRenameStep = findRenameStep(steps, "StoredTariffSource");
  assert.equal(laterRenameStep.group, 2);
  assert.match(laterRenameStep.says, /^renames StoredTariffSource#fetchTariff to readTariff and changes its signature to that of the model; group 1 already changed the lines that the new signature breaks/);
});

test("should keep the plain rename text when the current file holds the signature under the old name", () => {
  // given
  const repositoryRoot = createRepository(createRenamedTariffTree("Money"));

  // when
  const steps = listMigrationSteps(createDesignModel(createRenamedTariffModel()), readCurrentTree(repositoryRoot));

  // then
  assert.equal(findRenameStep(steps, "TariffSource").says, "renames TariffSource#fetchTariff to readTariff, with no change of behavior");
  assert.equal(findRenameStep(steps, "StoredTariffSource").says, "renames StoredTariffSource#fetchTariff to readTariff, with no change of behavior");
});

const createRenamedTariffModelWith = (parameterName, returns) => {
  const given = createRenamedTariffModel();
  const readTariff = given.classes.find(theClass => theClass.name === "TariffSource").methods[0];
  readTariff.parameters = [{ name: parameterName, type: "String" }];
  readTariff.returns = returns;
  return given;
};

test("should keep the plain rename text when only a parameter name differs from the current file", () => {
  // given
  const repositoryRoot = createRepository(createRenamedTariffTree("Tariff"));

  // when
  const steps = listMigrationSteps(createDesignModel(createRenamedTariffModelWith("kindOfBike", "Tariff")), readCurrentTree(repositoryRoot));

  // then
  assert.equal(findRenameStep(steps, "TariffSource").says, "renames TariffSource#fetchTariff to readTariff, with no change of behavior");
});

test("should keep the plain rename text when the model names the return type with its package", () => {
  // given
  const repositoryRoot = createRepository(createRenamedTariffTree("Tariff"));

  // when
  const steps = listMigrationSteps(createDesignModel(createRenamedTariffModelWith("bikeType", "com.example.rental.Tariff")), readCurrentTree(repositoryRoot));

  // then
  assert.equal(findRenameStep(steps, "TariffSource").says, "renames TariffSource#fetchTariff to readTariff, with no change of behavior");
});

test("should name a reader file that is no changed class of a later group without the line of the later group", () => {
  // given
  const repositoryRoot = createRepository(createRenamedTariffTree("Tariff"));

  // when
  const steps = listMigrationSteps(createDesignModel(createRenamedTariffModel()), readCurrentTree(repositoryRoot));

  // then
  const testStep = steps.find(step => step.stage === MIGRATION_STAGES.TESTS && step.says.startsWith("updates or removes the tests that construct or call TariffSource"));
  assert.equal(testStep.says, `updates or removes the tests that construct or call TariffSource: ${FIXED_TARIFF_SOURCE_FILE}`);
});

// The seed nursery where the code of the postal supplier moves into the created parcel supplier of group 2, and a seed catalog of group 3 is the last group.
const createNurseryModelWithMovedCode = () => ({
  version: 1,
  folders: [{ path: NURSERY, kind: "modified", innerAbstractions: [
    { name: "SeedSupplier.java", kind: "modified" },
    { name: "PostalSeedSupplier.java", kind: "removed" },
    { name: "ParcelSeedSupplier.java", kind: "created", oldPath: POSTAL_SUPPLIER_FILE },
    { name: "SeedCatalog.java", kind: "created" },
  ] }],
  classes: [
    { file: `${NURSERY}/SeedSupplier.java`, kindWord: "interface", name: "SeedSupplier", zone: "spi", exposed: true, group: 1,
      methods: [{ visibility: "public", name: "orderSeeds", parameters: SEED_ORDER_PARAMETERS, returns: "void" }] },
    { file: `${NURSERY}/ParcelSeedSupplier.java`, kindWord: "class", name: "ParcelSeedSupplier", zone: "out", exposed: false, implements: ["SeedSupplier"], group: 2,
      methods: [{ visibility: "public", name: "orderSeeds", parameters: SEED_ORDER_PARAMETERS, returns: "void", body: "parcels.send(seedType, deliveryDay);" }] },
    { file: `${NURSERY}/SeedCatalog.java`, kindWord: "class", name: "SeedCatalog", zone: "domain", exposed: true, does: "computes", group: 3,
      methods: [{ visibility: "public", name: "listSeeds", parameters: [], returns: "List<String>", body: "return List.of();" }] },
  ],
  decisions: { tests: { unit: [], integration: [] } },
});

test("should read the group of the removal from the created file when the code of a removed reader file moves into it", () => {
  // given
  const model = createDesignModel(createNurseryModelWithMovedCode());

  // when
  const steps = listMigrationSteps(model, readCurrentTree(createRepository(NURSERY_TREE)));

  // then
  const changedMemberStep = findChangedMemberStep(steps, 1);
  assert.match(changedMemberStep.says, /; updates the callers of the changed signatures in src\/main\/java\/nursery\/PostalSeedSupplier\.java, which group 2 removes$/);
});

const GREENHOUSE = "src/main/java/greenhouse";

// A greenhouse whose watering use case now asks a new weather service before it opens the valves; the controller and the valve store stand as they are.
const createGreenhouseModel = () => ({
  version: 1,
  folders: [{ path: GREENHOUSE, kind: "modified", innerAbstractions: [
    { name: "WateringController.java", kind: "unchanged" },
    { name: "WateringService.java", kind: "modified" },
    { name: "ValveStore.java", kind: "unchanged" },
    { name: "WeatherForecasts.java", kind: "created" },
  ] }],
  classes: [
    { file: `${GREENHOUSE}/WateringController.java`, kindWord: "class", name: "WateringController", zone: "in", exposed: true, does: "coordinates",
      methods: [{ visibility: "public", name: "water", unchanged: true, parameters: [{ name: "bedId", type: "String" }], returns: "void", calls: ["WateringService#waterBed"] }] },
    { file: `${GREENHOUSE}/WateringService.java`, kindWord: "class", name: "WateringService", zone: "domain", exposed: true, does: "coordinates", group: 2,
      methods: [{ visibility: "public", name: "waterBed", parameters: [{ name: "bedId", type: "String" }], returns: "void", calls: ["WeatherForecasts#findRainToday", "ValveStore#open"], body: "if (!forecasts.findRainToday()) valves.open(bedId);" }] },
    { file: `${GREENHOUSE}/ValveStore.java`, kindWord: "interface", name: "ValveStore", zone: "spi", exposed: true,
      methods: [{ visibility: "public", name: "open", unchanged: true, parameters: [{ name: "bedId", type: "String" }], returns: "void" }] },
    { file: `${GREENHOUSE}/WeatherForecasts.java`, kindWord: "interface", name: "WeatherForecasts", zone: "spi", exposed: true,
      methods: [{ visibility: "public", name: "findRainToday", parameters: [], returns: "boolean" }] },
  ],
  decisions: {
    entries: [{ entry: "WateringController#water", changed: false }],
    exits: [
      { exit: "ValveStore#open", from: "WateringService#waterBed", does: "opens the valves of the bed", failure: { failed: "ValveStuckException", handledAt: "framework" } },
      { exit: "WeatherForecasts#findRainToday", from: "WateringService#waterBed", does: "reads the forecast", failure: { failed: "ForecastUnavailableException", handledAt: "framework" } },
    ],
    tests: { unit: [], integration: [] },
  },
});

const GREENHOUSE_TREE = {
  [`${GREENHOUSE}/WateringController.java`]: "class WateringController { void water(String bedId) { service.waterBed(bedId); } }",
  [`${GREENHOUSE}/WateringService.java`]: "class WateringService { void waterBed(String bedId) { valves.open(bedId); } }",
  [`${GREENHOUSE}/ValveStore.java`]: "interface ValveStore { void open(String bedId); }",
};

const listOutsideCallSteps = steps => steps.filter(step => step.says.startsWith("updates the tests that reach")).map(step => [step.stage, step.group, step.says, step.files]);

test("should list the tests that call a changed use case or its controller when the use case reaches a new outside call", () => {
  // given
  const repositoryRoot = createRepository({
    ...GREENHOUSE_TREE,
    "src/test/java/greenhouse/WateringServiceTest.java": "class WateringServiceTest { WateringService service = new WateringService(); }",
    "src/test/java/greenhouse/WateringControllerTest.java": "class WateringControllerTest { WateringController controller; }",
    "src/test/java/greenhouse/ValveStoreTest.java": "class ValveStoreTest { ValveStore store; }",
  });

  // when
  const steps = listMigrationSteps(createDesignModel(createGreenhouseModel()), readCurrentTree(repositoryRoot));

  // then
  const testFiles = ["src/test/java/greenhouse/WateringServiceTest.java", "src/test/java/greenhouse/WateringControllerTest.java"];
  assert.deepEqual(listOutsideCallSteps(steps), [[MIGRATION_STAGES.TESTS, 2, `updates the tests that reach WeatherForecasts through WateringService: ${testFiles.join(", ")}`, testFiles]]);
});

test("should name the entries whose tests the writer finds by hand when no test file names the use case or a caller", () => {
  // given
  const repositoryRoot = createRepository({ ...GREENHOUSE_TREE, "src/test/java/greenhouse/WateringRouteTest.java": "class WateringRouteTest { void post() { http.post(\"/beds/1/water\"); } }" });

  // when
  const steps = listMigrationSteps(createDesignModel(createGreenhouseModel()), readCurrentTree(repositoryRoot));

  // then
  assert.deepEqual(listOutsideCallSteps(steps), [[MIGRATION_STAGES.TESTS, 2, "updates the tests that reach WeatherForecasts through WateringService: no test file names it or a caller of it; find the tests of WateringController#water by hand", []]]);
});

test("should write no outside-call test step when the use case reaches only exits the current tree already calls", () => {
  // given
  const given = createGreenhouseModel();
  given.folders[0].innerAbstractions = given.folders[0].innerAbstractions.filter(innerAbstraction => innerAbstraction.name !== "WeatherForecasts.java");
  given.classes = given.classes.filter(theClass => theClass.name !== "WeatherForecasts");
  given.classes[1].methods[0].calls = ["ValveStore#open"];
  given.decisions.exits = given.decisions.exits.slice(0, 1);

  // when
  const steps = listMigrationSteps(createDesignModel(given), readCurrentTree(createRepository(GREENHOUSE_TREE)));

  // then
  assert.deepEqual(listOutsideCallSteps(steps), []);
});

test("should write no migration step for an existing defect that is not fixed", () => {
  // given
  const given = createShopModel();
  given.decisions.existingDefects = [{ class: "RentalDesk", member: "openShift", defect: "takes the opening hour as a bare number", notFixed: "the shift plan changes in the next release" }];

  // when
  const steps = listMigrationSteps(createDesignModel(given));

  // then
  assert.ok(!steps.some(step => step.existingDefect || step.says.includes("fixes openShift")));
});

const PLAN_MIGRATION = path.join(scripts, "planMigration.mjs");

// A results folder with the fixture model, its RepairDesk in group 1 and its JobInvoicing in group 2, and findings.json with the given entries.
const createCutResults = entries => {
  const resultsFolder = createTemporaryFolder("design-migration-cut-");
  const given = readFixture();
  for (const theClass of given.classes) theClass.group = theClass.name === "JobInvoicing" ? 2 : 1;
  fs.writeFileSync(path.join(resultsFolder, "design-model.json"), JSON.stringify(given));
  fs.writeFileSync(path.join(resultsFolder, "findings.json"), JSON.stringify(entries));
  return resultsFolder;
};

const planTheCut = (resultsFolder, words) => {
  const outPath = path.join(resultsFolder, "migration.json");
  const result = spawnSync(process.execPath, [PLAN_MIGRATION, "--model", path.join(resultsFolder, "design-model.json"), "--out", outPath, "--findings", path.join(resultsFolder, "findings.json"), ...words], { encoding: "utf8" });
  return { status: result.status, stdout: result.stdout, steps: fs.existsSync(outPath) ? JSON.parse(fs.readFileSync(outPath, "utf8")) : [] };
};

const createEntry = fields => ({ check: "S5", scale: "method", file: "", testCode: false, group: null, ...fields });

test("should plan only the groups of the changed classes and of the finding steps when --classes and --findings are given", () => {
  // given
  const jobInvoicingFile = readFixture().classes.find(theClass => theClass.name === "JobInvoicing").file;
  const resultsFolder = createCutResults([createEntry({ number: 3, displayName: "JobInvoicing#invoiceTheJob", file: jobInvoicingFile, group: 2 })]);

  // when
  const planned = planTheCut(resultsFolder, ["--classes", "RepairDesk"]);

  // then
  assert.equal(planned.status, 0, planned.stdout);
  const repairDeskFile = readFixture().classes.find(theClass => theClass.name === "RepairDesk").file;
  assert.deepEqual([...new Set(planned.steps.map(step => step.group))], [1, 2]);
  assert.ok(planned.steps.filter(step => step.group === 1).every(step => step.files.includes(repairDeskFile)));
  const findingStep = planned.steps.find(step => step.group === 2);
  assert.deepEqual([findingStep.stage, findingStep.says], [MIGRATION_STAGES.BODIES, "fixes finding 3: S5 on JobInvoicing#invoiceTheJob"]);
  assert.deepEqual(planned.steps.map(step => step.number), planned.steps.map((step, at) => at + 1));
});

test("should put a finding on test code into the tests stage and name the planned groups in the head line of a cut plan", () => {
  // given
  const resultsFolder = createCutResults([createEntry({ number: 4, check: "CD6", displayName: "JobInvoicing", scale: "method", testCode: true, group: 2 })]);
  const outPath = path.join(resultsFolder, "migration.md");

  // when
  const planned = planTheCut(resultsFolder, ["--classes", ""]);
  spawnSync(process.execPath, [PLAN_MIGRATION, "--model", path.join(resultsFolder, "design-model.json"), "--out", outPath, "--findings", path.join(resultsFolder, "findings.json"), "--classes", ""], { encoding: "utf8" });

  // then
  assert.deepEqual(planned.steps.map(step => [step.group, step.stage, step.says]), [[2, MIGRATION_STAGES.TESTS, "fixes finding 4: CD6 on JobInvoicing"]]);
  assert.match(fs.readFileSync(outPath, "utf8"), /^# Migration\n\nPlanned groups: 2; every other group is left out\n/);
});

test("should plan every group and add the finding steps when --findings is given with no --classes", () => {
  // given
  const resultsFolder = createCutResults([createEntry({ number: 1, displayName: "RepairDesk#finishJob", group: 1 })]);

  // when
  const planned = planTheCut(resultsFolder, []);
  const whole = planTheCut(createCutResults([]), []);

  // then
  assert.equal(planned.status, whole.status, planned.stdout);
  assert.equal(planned.steps.length, whole.steps.length + 1);
  assert.match(planned.stdout, /"findingSteps":1,"noSteps":0/);
});

test("should print changed-class-not-in-model and exit 1 when --classes names a class the model does not hold", () => {
  // given
  const resultsFolder = createCutResults([]);

  // when
  const planned = planTheCut(resultsFolder, ["--classes", "RepairDesk,ToolCabinet"]);

  // then
  assert.equal(planned.status, 1);
  assert.match(planned.stdout, /^defect\tchanged-class-not-in-model\t--classes names ToolCabinet, and the model holds no such class$/m);
});

const FINISH_JOB_TEST_FILE = "src/test/java/com/example/workshop/web/RepairJobControllerFinishJobTest.java";

const INVOICE_PRICING_TEST_FILE = "src/test/java/com/example/workshop/invoicing/InvoicePricingTest.java";

// The model of the plan before, where the first unit test of InvoicePricing still has its old name.
const writeTheModelBefore = (resultsFolder, oldTestName) => {
  const given = JSON.parse(fs.readFileSync(path.join(resultsFolder, "design-model.json"), "utf8"));
  given.decisions.tests.unit[0].tests[0] = oldTestName;
  const beforePath = path.join(resultsFolder, "model-before.json");
  fs.writeFileSync(beforePath, JSON.stringify(given));
  return beforePath;
};

// The model of the results folder with the folder of InvoicePricingTest, which lists that test file as modified.
const listTheInvoicePricingTestFile = resultsFolder => {
  const modelPath = path.join(resultsFolder, "design-model.json");
  const given = JSON.parse(fs.readFileSync(modelPath, "utf8"));
  given.folders.push({ path: path.posix.dirname(INVOICE_PRICING_TEST_FILE), kind: "modified", innerAbstractions: [{ name: path.posix.basename(INVOICE_PRICING_TEST_FILE), kind: "modified" }] });
  fs.writeFileSync(modelPath, JSON.stringify(given));
};

test("should write 1 test step in the group of the tests when the designer renamed a test of decisions.tests since the plan before", () => {
  // given
  const resultsFolder = createCutResults([]);
  listTheInvoicePricingTestFile(resultsFolder);
  const beforePath = writeTheModelBefore(resultsFolder, "shouldBillAQuarterHourWhenLabourIsShort");

  // when
  const planned = planTheCut(resultsFolder, ["--classes", "", "--before", beforePath]);

  // then
  assert.equal(planned.status, 0, planned.stdout);
  assert.deepEqual(planned.steps.map(step => [step.group, step.stage, step.says, step.files]), [
    [1, MIGRATION_STAGES.TESTS, "changes the unit tests of InvoicePricing: adds shouldBillOneQuarterHourWhenLabourIsOneMinute; removes shouldBillAQuarterHourWhenLabourIsShort", [INVOICE_PRICING_TEST_FILE]],
  ]);
});

test("should give a finding on a test double the file of the finding and the group of the tests of that file when the model does not hold its class", () => {
  // given
  const resultsFolder = createCutResults([createEntry({ number: 5, check: "S2", displayName: "RepairJobControllerFinishJobTest.KeepingInvoiceRepository#save", testCode: true, file: FINISH_JOB_TEST_FILE })]);

  // when
  const planned = planTheCut(resultsFolder, ["--classes", ""]);

  // then
  assert.equal(planned.status, 0, planned.stdout);
  assert.deepEqual(planned.steps.map(step => [step.group, step.stage, step.files]), [[2, MIGRATION_STAGES.TESTS, [FINISH_JOB_TEST_FILE]]]);
});

test("should give a finding on a variable the group of its entry and the file of the class of the model that encloses it", () => {
  // given
  const jobInvoicingFile = readFixture().classes.find(theClass => theClass.name === "JobInvoicing").file;
  const resultsFolder = createCutResults([createEntry({ number: 2, check: "S2", displayName: "lineTotal in JobInvoicing#invoiceTheJob", scale: "variable", file: jobInvoicingFile, group: 2 })]);

  // when
  const planned = planTheCut(resultsFolder, ["--classes", ""]);

  // then
  assert.deepEqual(planned.steps.map(step => [step.group, step.stage, step.files, step.says]), [[2, MIGRATION_STAGES.BODIES, [jobInvoicingFile], "fixes finding 2: S2 on lineTotal in JobInvoicing#invoiceTheJob"]]);
});

test("should write a no-step line for a decided finding and a removed method, and a defect for a finding with no group or on an unchanged method", () => {
  // given
  const given = readFixture();
  const repairDesk = given.classes.find(theClass => theClass.name === "RepairDesk");
  repairDesk.removed = ["closeJob"];
  repairDesk.methods.push({ name: "listOpenJobs", unchanged: true, parameters: [] });
  const resultsFolder = createCutResults([
    createEntry({ number: 1, displayName: "RepairDesk#finishJob", file: repairDesk.file, group: 1, reason: "outside the change", says: "base code", decidedBy: "user" }),
    createEntry({ number: 2, displayName: "RepairDesk#closeJob", file: repairDesk.file, group: 1 }),
    createEntry({ number: 3, displayName: "Ledger#post", file: "src/main/java/com/example/workshop/Ledger.java" }),
    createEntry({ number: 4, displayName: "RepairDesk#listOpenJobs", file: repairDesk.file, group: 1 }),
  ]);
  fs.writeFileSync(path.join(resultsFolder, "design-model.json"), JSON.stringify(given));
  const outPath = path.join(resultsFolder, "migration.md");

  // when
  const run = spawnSync(process.execPath, [PLAN_MIGRATION, "--model", path.join(resultsFolder, "design-model.json"), "--out", outPath, "--findings", path.join(resultsFolder, "findings.json"), "--classes", ""], { encoding: "utf8" });

  // then
  assert.equal(run.status, 1, run.stdout);
  assert.match(run.stdout, /^no step\t1\tS5\tRepairDesk#finishJob\tdecided by user: outside the change$/m);
  assert.match(run.stdout, /^no step\t2\tS5\tRepairDesk#closeJob\tthe model removes RepairDesk#closeJob$/m);
  assert.match(run.stdout, /^defect\tfinding-without-group\tfinding 3: S5 on Ledger#post /m);
  assert.match(run.stdout, /^defect\tfinding-on-unchanged-method\tfinding 4: S5 on RepairDesk#listOpenJobs /m);
  assert.match(fs.readFileSync(outPath, "utf8"), /\n## Findings with no step\n\n- finding 1: S5 on RepairDesk#finishJob: decided by user: outside the change\n- finding 2: S5 on RepairDesk#closeJob: the model removes RepairDesk#closeJob\n$/);
});

const REPAIR_DESK_REVIEW_TEXT = [
  "## Simplicity",
  "1. Method `finishJob` in `RepairDesk`",
  "   - Unnamed Part Failure: Closing the invoice is a detail of finishing the job with no name of its own.",
  "   - Open Construct Overload: At the save the reader holds a loop over the parts and 2 checks of the warranty.",
  "## Performance",
  "2. Method `finishJob` in `RepairDesk`",
  "   - Excess Retrieval: Every job of the customer is read to use the 1 job whose id matches.",
  "",
].join("\n");

test("should refuse a finding step whose number names an item of review.md that does not hold its check", () => {
  // given
  const repairDeskFile = readFixture().classes.find(theClass => theClass.name === "RepairDesk").file;
  const resultsFolder = createCutResults([
    createEntry({ number: 1, check: "S6", displayName: "RepairDesk#finishJob", file: repairDeskFile, group: 1 }),
    createEntry({ number: 2, check: "S5", displayName: "RepairDesk#finishJob", file: repairDeskFile, group: 1 }),
    createEntry({ number: 9, check: "P3", displayName: "RepairDesk#finishJob", file: repairDeskFile, group: 1 }),
  ]);
  const reviewPath = path.join(resultsFolder, "review.md");
  fs.writeFileSync(reviewPath, REPAIR_DESK_REVIEW_TEXT);

  // when
  const planned = planTheCut(resultsFolder, ["--review", reviewPath, "--classes", ""]);

  // then
  assert.equal(planned.status, 1, planned.stdout);
  assert.match(planned.stdout, /^defect\tfinding-on-another-item\tfinding 2: S5 on RepairDesk#finishJob names item 2 of review\.md, which does not hold S5 \(Unnamed Part Failure\), /m);
  assert.match(planned.stdout, /^defect\tfinding-on-another-item\tfinding 9: P3 on RepairDesk#finishJob names no item of review\.md, /m);
  assert.doesNotMatch(planned.stdout, /finding 1: S6/);
});

test("should name the new name of a method the model renames by oldName in the finding step", () => {
  // given
  const given = readFixture();
  const repairDesk = given.classes.find(theClass => theClass.name === "RepairDesk");
  const renamed = repairDesk.methods.find(method => method.visibility !== "private") || repairDesk.methods[0];
  const oldName = `${renamed.name}Old`;
  renamed.oldName = oldName;
  const resultsFolder = createCutResults([createEntry({ number: 6, displayName: `RepairDesk#${oldName}`, file: repairDesk.file, group: 1 })]);
  fs.writeFileSync(path.join(resultsFolder, "design-model.json"), JSON.stringify(given));

  // when
  const planned = planTheCut(resultsFolder, ["--classes", ""]);

  // then
  assert.deepEqual(planned.steps.map(step => step.says), [`fixes finding 6: S5 on RepairDesk#${renamed.name}`]);
});

const CLIMATE = "src/main/climate";

const WIRED_SENSOR_FILE = `${CLIMATE}/WiredClimateSensor.java`;

const READ_TEMPERATURE_PARAMETERS = [{ name: "bedName", type: "String" }];

// A climate room whose climate sensor port now returns Temperature in place of double: the control reads only the port, the calibration holds the wired sensor itself, and the bench constructs it.
const createClimateModel = () => ({
  version: 1,
  folders: [{ path: CLIMATE, kind: "modified", innerAbstractions: [
    { name: "ClimateSensor.java", kind: "modified" },
    { name: "WiredClimateSensor.java", kind: "modified" },
    { name: "GreenhouseControl.java", kind: "modified" },
    { name: "SensorCalibration.java", kind: "modified" },
    { name: "SensorBench.java", kind: "modified" },
  ] }],
  classes: [
    { file: `${CLIMATE}/ClimateSensor.java`, kindWord: "interface", name: "ClimateSensor", zone: "spi", exposed: true, group: 1,
      methods: [{ visibility: "public", name: "readTemperature", parameters: READ_TEMPERATURE_PARAMETERS, returns: "Temperature" }] },
    { file: WIRED_SENSOR_FILE, kindWord: "class", name: "WiredClimateSensor", zone: "out", exposed: false, implements: ["ClimateSensor"], group: 2,
      methods: [{ visibility: "public", name: "readTemperature", parameters: READ_TEMPERATURE_PARAMETERS, returns: "Temperature", body: "return Temperature.ofCelsius(wire.read(bedName));" }] },
    { file: `${CLIMATE}/GreenhouseControl.java`, kindWord: "class", name: "GreenhouseControl", zone: "domain", exposed: true, does: "coordinates", group: 2,
      fields: [{ name: "climateSensor", type: "ClimateSensor" }],
      methods: [{ visibility: "public", name: "openVents", parameters: READ_TEMPERATURE_PARAMETERS, returns: "void", calls: ["ClimateSensor#readTemperature"], body: "vents.openFor(climateSensor.readTemperature(bedName));" }] },
    { file: `${CLIMATE}/SensorCalibration.java`, kindWord: "class", name: "SensorCalibration", zone: "out", exposed: false, group: 2,
      fields: [{ name: "wiredSensor", type: "WiredClimateSensor" }],
      methods: [{ visibility: "public", name: "calibrate", parameters: READ_TEMPERATURE_PARAMETERS, returns: "void", body: "offsets.record(wiredSensor.readTemperature(bedName));" }] },
    { file: `${CLIMATE}/SensorBench.java`, kindWord: "class", name: "SensorBench", zone: "out", exposed: false, group: 2,
      methods: [{ visibility: "public", name: "testWire", parameters: READ_TEMPERATURE_PARAMETERS, returns: "void", calls: ["WiredClimateSensor"], body: "results.add(new WiredClimateSensor(port).readTemperature(bedName));" }] },
  ],
  decisions: { tests: { unit: [], integration: [] } },
});

const CLIMATE_TREE = {
  [`${CLIMATE}/ClimateSensor.java`]: "interface ClimateSensor {\n  double readTemperature(String bedName);\n}\n",
  [WIRED_SENSOR_FILE]: "class WiredClimateSensor implements ClimateSensor {\n  public double readTemperature(String bedName) { return wire.read(bedName); }\n}\n",
};

const findChangedMemberStepOf = (steps, file) => steps.find(step => step.stage === MIGRATION_STAGES.CHANGED_MEMBERS && step.files[0] === file);

test("should list no file that reads only the interface member in the step of an implementer whose signature changes", () => {
  // given
  const model = createDesignModel(createClimateModel());

  // when
  const steps = listMigrationSteps(model, readCurrentTree(createRepository(CLIMATE_TREE)));

  // then
  const implementerStep = findChangedMemberStepOf(steps, WIRED_SENSOR_FILE);
  assert.ok(!implementerStep.files.includes(`${CLIMATE}/GreenhouseControl.java`));
  assert.ok(!implementerStep.says.includes("GreenhouseControl"));
  assert.ok(findChangedMemberStep(steps, 1).files.includes(`${CLIMATE}/GreenhouseControl.java`));
});

test("should still list a file that holds or constructs the implementer in the step of an implementer whose signature changes", () => {
  // given
  const model = createDesignModel(createClimateModel());

  // when
  const steps = listMigrationSteps(model, readCurrentTree(createRepository(CLIMATE_TREE)));

  // then
  const implementerStep = findChangedMemberStepOf(steps, WIRED_SENSOR_FILE);
  assert.deepEqual([...implementerStep.files].sort(), [`${CLIMATE}/SensorBench.java`, `${CLIMATE}/SensorCalibration.java`, WIRED_SENSOR_FILE]);
});

const ORCHARD = "src/main/java/orchard";

const SCHEDULE_TEST_FILE = "src/test/java/orchard/WateringScheduleTest.java";

// An orchard drops its timer library: group 1 removes the timer wrapper and changes the watering job, and group 2 changes the valve that the job opens.
const createOrchardModel = () => ({
  version: 1,
  folders: [{ path: ORCHARD, kind: "modified", innerAbstractions: [
    { name: "WateringTimer.java", kind: "removed" },
    { name: "WateringJob.java", kind: "modified" },
    { name: "Valve.java", kind: "modified" },
  ] }],
  classes: [
    { file: `${ORCHARD}/WateringTimer.java`, kindWord: "class", name: "WateringTimer", zone: "out", exposed: false, group: 1,
      methods: [{ visibility: "public", name: "startTimer", unchanged: true, parameters: [], returns: "void" }] },
    { file: `${ORCHARD}/WateringJob.java`, kindWord: "class", name: "WateringJob", zone: "in", exposed: true, group: 1,
      methods: [{ visibility: "public", name: "water", parameters: [], returns: "void", calls: ["Valve#open"], body: "valve.open();" }] },
    { file: `${ORCHARD}/Valve.java`, kindWord: "class", name: "Valve", zone: "out", exposed: true, group: 2,
      methods: [{ visibility: "public", name: "open", parameters: [], returns: "void", body: "pipe.release();" }] },
  ],
  decisions: { tests: { unit: [], integration: [{ entry: "WateringJob#water", file: SCHEDULE_TEST_FILE, substitutes: [], tests: ["shouldOpenTheValveWhenTheJobRuns"] }] } },
});

const ORCHARD_TREE = {
  [`${ORCHARD}/WateringTimer.java`]: "class WateringTimer { public void startTimer() {} }",
  [`${ORCHARD}/WateringJob.java`]: "class WateringJob { public void water() { timer.startTimer(); } }",
  [`${ORCHARD}/Valve.java`]: "class Valve { public void open() {} }",
  [SCHEDULE_TEST_FILE]: "class WateringScheduleTest { WateringTimer timer = new WateringTimer(); }",
};

const listTestSteps = steps => steps.filter(step => step.stage === MIGRATION_STAGES.TESTS).map(step => [step.group, step.says]);

test("should update the existing tests that read a removed class in the group of the removal when a later group writes the tests of the same file", () => {
  // given
  const model = createDesignModel(createOrchardModel());

  // when
  const steps = listMigrationSteps(model, readCurrentTree(createRepository(ORCHARD_TREE)));

  // then
  assert.deepEqual(listTestSteps(steps), [
    [1, `updates or removes the tests that read WateringTimer, which this group removes: ${SCHEDULE_TEST_FILE} (remove or change only the tests that read it; group 2 writes the tests of this file)`],
    [2, "writes the integration tests of WateringJob#water: shouldOpenTheValveWhenTheJobRuns"],
  ]);
});

const OLD_HOSE_TEST_FILE = "src/test/java/orchard/GardenHoseTest.java";

const NEW_HOSE_TEST_FILE = "src/test/java/orchard/hose/GardenHoseTest.java";

// Group 1 adds a field to the sprinkler record, and group 2 moves the hose test, which builds a sprinkler, into a new folder.
const createSprinklerModel = () => ({
  version: 1,
  folders: [
    { path: ORCHARD, kind: "modified", innerAbstractions: [{ name: "Sprinkler.java", kind: "modified" }] },
    { path: "src/test/java/orchard", kind: "modified", innerAbstractions: [{ name: "GardenHoseTest.java", kind: "removed" }] },
    { path: "src/test/java/orchard/hose", kind: "created", innerAbstractions: [{ name: "GardenHoseTest.java", kind: "created", oldPath: OLD_HOSE_TEST_FILE }] },
  ],
  classes: [
    { file: `${ORCHARD}/Sprinkler.java`, kindWord: "record", name: "Sprinkler", zone: "domain", exposed: true, group: 1, fields: [{ name: "row", type: "int" }, { name: "litres", type: "int" }], methods: [] },
    { file: NEW_HOSE_TEST_FILE, kindWord: "class", name: "GardenHoseTest", zone: "domain", exposed: false, group: 2, methods: [] },
  ],
  decisions: { tests: { unit: [], integration: [] } },
});

test("should update in the group of a changed constructor an existing test file that a later group removes", () => {
  // given
  const model = createDesignModel(createSprinklerModel());
  const tree = { [`${ORCHARD}/Sprinkler.java`]: "record Sprinkler(int row) {}", [OLD_HOSE_TEST_FILE]: "class GardenHoseTest { Sprinkler sprinkler = new Sprinkler(3); }" };

  // when
  const steps = listMigrationSteps(model, readCurrentTree(createRepository(tree)));

  // then
  const updateStep = steps.find(step => step.says.startsWith("updates or removes the tests that construct or call Sprinkler"));
  assert.deepEqual([updateStep.group, updateStep.files], [1, [OLD_HOSE_TEST_FILE]]);
  assert.match(updateStep.says, /: src\/test\/java\/orchard\/GardenHoseTest\.java, which group 2 removes$/);
});

const PUMP_TEST_FILE = "src/test/java/orchard/WateringJobTest.java";

// The watering job of group 1 starts a pump through the interface Pump; each pump is given as its name, its kind and its group.
const createPumpModel = ({ pumpKind = "unchanged", pumpGroup, pumps, substitutes = [] }) => ({
  version: 1,
  folders: [{ path: ORCHARD, kind: "modified", innerAbstractions: [
    { name: "WateringJob.java", kind: "modified" },
    { name: "Pump.java", kind: pumpKind },
    ...pumps.map(pump => ({ name: `${pump.name}.java`, kind: pump.kind, ...(pump.oldPath ? { oldPath: pump.oldPath } : {}) })),
    ...pumps.filter(pump => pump.oldPath).map(pump => ({ name: path.posix.basename(pump.oldPath), kind: "removed" })),
  ] }],
  classes: [
    { file: `${ORCHARD}/WateringJob.java`, kindWord: "class", name: "WateringJob", zone: "domain", exposed: true, group: 1,
      methods: [{ visibility: "public", name: "water", parameters: [], returns: "void", calls: ["Pump#start"], body: "pump.start();" }] },
    { file: `${ORCHARD}/Pump.java`, kindWord: "interface", name: "Pump", zone: "spi", exposed: true, ...(pumpGroup ? { group: pumpGroup } : {}),
      methods: [{ visibility: "public", name: "start", parameters: [], returns: "void", ...(pumpKind === "unchanged" ? { unchanged: true } : {}) }] },
    ...pumps.map(pump => ({ file: `${ORCHARD}/${pump.name}.java`, kindWord: "class", name: pump.name, zone: "out", exposed: false, implements: ["Pump"], group: pump.group,
      methods: [{ visibility: "public", name: "start", parameters: [], returns: "void", body: "valve.open();" }] })),
  ],
  decisions: { tests: { unit: [], integration: [{ entry: "WateringJob#water", file: PUMP_TEST_FILE, substitutes, tests: ["shouldStartThePumpWhenTheJobRuns"] }] } },
});

test("should write an integration test in the group of its entry and run it again unchanged in the later group that changes the implementation behind an unchanged interface", () => {
  // given
  const model = createDesignModel(createPumpModel({ pumps: [{ name: "PipePump", kind: "modified", group: 2 }] }));

  // when
  const steps = listMigrationSteps(model);

  // then
  assert.deepEqual(listTestSteps(steps), [
    [1, "writes the integration tests of WateringJob#water: shouldStartThePumpWhenTheJobRuns; in this group the tests run against PipePump as Pump"],
    [2, "runs again the integration tests of WateringJob#water, written in group 1, against PipePump; they must pass unchanged: shouldStartThePumpWhenTheJobRuns"],
  ]);
});

test("should run the integration tests again and change only the lines that name the removed implementation when no tree tells whether the test file names it", () => {
  // given
  const model = createDesignModel(createPumpModel({ pumps: [{ name: "ElectricPump", kind: "removed", group: 2 }, { name: "SolarPump", kind: "created", group: 2 }] }));

  // when
  const steps = listMigrationSteps(model);

  // then
  assert.deepEqual(listTestSteps(steps), [
    [1, "writes the integration tests of WateringJob#water: shouldStartThePumpWhenTheJobRuns; in this group the tests run against ElectricPump as Pump"],
    [2, "runs again the integration tests of WateringJob#water, written in group 1, against SolarPump in place of ElectricPump; change only the lines that name the removed implementation: shouldStartThePumpWhenTheJobRuns"],
  ]);
});

test("should keep an integration test in the group of the only implementation when the interface and its implementation are both new", () => {
  // given
  const model = createDesignModel(createPumpModel({ pumpKind: "created", pumpGroup: 1, pumps: [{ name: "SolarPump", kind: "created", group: 2 }] }));

  // when
  const steps = listMigrationSteps(model);

  // then
  assert.deepEqual(listTestSteps(steps), [[2, "writes the integration tests of WateringJob#water: shouldStartThePumpWhenTheJobRuns"]]);
});

test("should end the path of an integration test at an exit that its substitute replaces and write no step in the group of the implementation", () => {
  // given
  const model = createDesignModel(createPumpModel({ pumpKind: "created", pumpGroup: 1, pumps: [{ name: "SolarPump", kind: "created", group: 2 }], substitutes: ["Pump#start"] }));

  // when
  const steps = listMigrationSteps(model);

  // then
  assert.deepEqual(listTestSteps(steps), [[1, "writes the integration tests of WateringJob#water: shouldStartThePumpWhenTheJobRuns"]]);
});

test("should run an integration test in the early group against the old file whose code a later group moves into a new implementation", () => {
  // given
  const model = createDesignModel(createPumpModel({ pumps: [{ name: "SolarPump", kind: "created", group: 2, oldPath: `${ORCHARD}/ElectricPump.java` }] }));

  // when
  const steps = listMigrationSteps(model);

  // then
  assert.deepEqual(listTestSteps(steps), [
    [1, `writes the integration tests of WateringJob#water: shouldStartThePumpWhenTheJobRuns; in this group the tests run against the code of ${ORCHARD}/ElectricPump.java as Pump`],
    [2, `runs again the integration tests of WateringJob#water, written in group 1, against SolarPump in place of the code of ${ORCHARD}/ElectricPump.java; change only the lines that name the removed implementation: shouldStartThePumpWhenTheJobRuns`],
  ]);
});

const REPLACED_PUMP_MODEL = { pumps: [{ name: "ElectricPump", kind: "removed", group: 2 }, { name: "SolarPump", kind: "created", group: 2 }] };

const createPumpTree = testText => ({
  [`${ORCHARD}/WateringJob.java`]: "class WateringJob { public void water() { pump.start(); } }",
  [`${ORCHARD}/Pump.java`]: "interface Pump { void start(); }",
  [`${ORCHARD}/ElectricPump.java`]: "class ElectricPump implements Pump { public void start() {} }",
  [PUMP_TEST_FILE]: testText,
});

const findTheLaterIntegrationStep = steps => listTestSteps(steps).find(([group, says]) => group === 2 && says.includes("the integration tests of WateringJob#water, written in group 1"));

test("should change the integration tests in the later group that removes the implementation they ran against when the test file names it", () => {
  // given
  const model = createDesignModel(createPumpModel(REPLACED_PUMP_MODEL));
  const tree = createPumpTree("class WateringJobTest { Pump pump = new ElectricPump(); }");

  // when
  const steps = listMigrationSteps(model, readCurrentTree(createRepository(tree)));

  // then
  assert.deepEqual(findTheLaterIntegrationStep(steps), [2, "changes the integration tests of WateringJob#water, written in group 1, to run against SolarPump in place of ElectricPump: shouldStartThePumpWhenTheJobRuns"]);
});

test("should run the integration tests again unchanged in the later group that removes the implementation they ran against when the test file names none of it", () => {
  // given
  const model = createDesignModel(createPumpModel(REPLACED_PUMP_MODEL));
  const tree = createPumpTree("class WateringJobTest { WateringJob job = startTheApplication().wateringJob(); }");

  // when
  const steps = listMigrationSteps(model, readCurrentTree(createRepository(tree)));

  // then
  assert.deepEqual(findTheLaterIntegrationStep(steps), [2, "runs again the integration tests of WateringJob#water, written in group 1, against SolarPump; they must pass unchanged: shouldStartThePumpWhenTheJobRuns"]);
});

const createModelThatRemovesALabourCheck = () => {
  const given = readFixture();
  given.classes.find(theClass => theClass.name === "InvoicePricing").group = 2;
  given.decisions.tests.removed = [{ class: "InvoicePricing", file: INVOICE_PRICING_TEST_FILE, test: "shouldRejectALabourLineWhenItsMinutesAreNegative", why: "the check of the minutes moves to FinishJobRequest, whose integration tests cover it" }];
  return given;
};

test("should write a removed test as a step in the tests stage of the group of its class, before the tests that group writes", () => {
  // given
  const model = createDesignModel(createModelThatRemovesALabourCheck());

  // when
  const steps = listMigrationSteps(model);

  // then
  const groupTwoTestSteps = steps.filter(step => step.group === 2 && step.stage === MIGRATION_STAGES.TESTS);
  assert.deepEqual(groupTwoTestSteps.slice(0, 2).map(step => [step.says, step.files]), [
    ["removes the test shouldRejectALabourLineWhenItsMinutesAreNegative of src/test/java/com/example/workshop/invoicing/InvoicePricingTest.java: the check of the minutes moves to FinishJobRequest, whose integration tests cover it", [INVOICE_PRICING_TEST_FILE]],
    [`writes the unit tests of InvoicePricing: ${readFixture().decisions.tests.unit[0].tests.join(", ")}`, [INVOICE_PRICING_TEST_FILE]],
  ]);
});

test("should keep a removed test in a cut plan that changes its class", async () => {
  // given
  const { listCutSteps } = await import(path.join(scripts, "migration/CutSteps.mjs"));
  const model = createDesignModel(createModelThatRemovesALabourCheck());

  // when
  const { steps } = listCutSteps(model, listMigrationSteps(model), { classNames: ["InvoicePricing"], findingSteps: [], stoppedGroups: [] });

  // then
  assert.ok(steps.some(step => step.says.startsWith("removes the test shouldRejectALabourLineWhenItsMinutesAreNegative of ")), steps.map(step => step.says).join("\n"));
});

const INVOICING_FOLDER = "src/main/java/com/example/workshop/invoicing";

const LABOUR_RATES_FILE = `${INVOICING_FOLDER}/LabourRates.java`;

const findTheRemovedLabourTestStep = given => listMigrationSteps(createDesignModel(given)).find(step => step.says.startsWith("removes the test shouldRejectALabourLineWhenItsMinutesAreNegative of "));

const findInvoicingInnerAbstractions = given => given.folders.find(folder => folder.path === INVOICING_FOLDER).innerAbstractions;

test("should write a removed test in the group that removes its class, by removedClasses or by a removed file whose code a created file takes", () => {
  // given
  const removedClassesGiven = createModelThatRemovesALabourCheck();
  findInvoicingInnerAbstractions(removedClassesGiven).find(innerAbstraction => innerAbstraction.name === "InvoicePricing.java").removedClasses = ["LabourRule"];
  removedClassesGiven.decisions.tests.removed[0].class = "LabourRule";
  const movedGiven = createModelThatRemovesALabourCheck();
  findInvoicingInnerAbstractions(movedGiven).push({ name: "LabourRates.java", kind: "removed" }, { name: "LabourTable.java", kind: "created", oldPath: LABOUR_RATES_FILE });
  movedGiven.classes.push({ file: LABOUR_RATES_FILE, kindWord: "class", name: "LabourRates" }, { file: `${INVOICING_FOLDER}/LabourTable.java`, kindWord: "class", name: "LabourTable", group: 3 });
  movedGiven.decisions.tests.removed[0].class = "LabourRates";

  // when
  const removedClassesStep = findTheRemovedLabourTestStep(removedClassesGiven);
  const movedStep = findTheRemovedLabourTestStep(movedGiven);

  // then
  assert.equal(removedClassesStep.group, 2);
  assert.equal(movedStep.group, 3);
});

const APIARY = "src/main/java/apiary";

const HIVE_READING_FILE = `${APIARY}/HiveReading.java`;

const SWARM_ALERT_FILE = `${APIARY}/SwarmAlert.java`;

const HONEY_LEDGER_FILE = `${APIARY}/HoneyLedger.java`;

const APIARY_REPORT_FILE = `${APIARY}/ApiaryReport.java`;

const APIARY_TEST_FILES = ["src/test/java/apiary/ApiaryReportTest.java", "src/test/java/apiary/HoneyLedgerTest.java", "src/test/java/apiary/SwarmAlertTest.java"];

// The hive reading record of group 1 keeps its field weight and takes the given type for it; the swarm alert of group 2 builds a reading in its current file, the honey ledger outside the model builds one too, and the apiary report only reads the hive id.
const createApiaryModel = weightType => ({
  version: 1,
  folders: [{ path: APIARY, kind: "modified", innerAbstractions: [{ name: "HiveReading.java", kind: "modified" }, { name: "SwarmAlert.java", kind: "modified" }] }],
  classes: [
    { file: HIVE_READING_FILE, kindWord: "record", name: "HiveReading", zone: "domain", exposed: true, group: 1, fields: [{ name: "hiveId", type: "String" }, { name: "weight", type: weightType }], methods: [] },
    { file: SWARM_ALERT_FILE, kindWord: "class", name: "SwarmAlert", zone: "domain", exposed: true, group: 2,
      methods: [{ visibility: "public", name: "raiseAlert", parameters: [{ name: "hiveId", type: "String" }], returns: "void", body: "sender.send(new HiveReading(hiveId, Grams.ZERO));" }] },
  ],
  decisions: { tests: { unit: [], integration: [] } },
});

const APIARY_TREE = {
  [HIVE_READING_FILE]: "package apiary;\n\npublic record HiveReading(String hiveId, Pounds weight) {}\n",
  [SWARM_ALERT_FILE]: "package apiary;\n\nclass SwarmAlert {\n  public void raiseAlert(String hiveId) { sender.send(new HiveReading(hiveId, Pounds.ZERO)); }\n}\n",
  [HONEY_LEDGER_FILE]: "package apiary;\n\nclass HoneyLedger {\n  HiveReading readLastReading() { return new HiveReading(\"H-1\", scale.read()); }\n}\n",
  [APIARY_REPORT_FILE]: "package apiary;\n\nclass ApiaryReport {\n  String describeReading(HiveReading reading) { return reading.hiveId(); }\n}\n",
  ...Object.fromEntries(APIARY_TEST_FILES.map(testFile => [testFile, `class ${path.posix.basename(testFile, ".java")} { HiveReading reading = new HiveReading("H-1", Pounds.of(2)); }`])),
};

const findApiarySteps = weightType => listMigrationSteps(createDesignModel(createApiaryModel(weightType)), readCurrentTree(createRepository(APIARY_TREE)));

const findHiveReadingMemberStep = steps => steps.find(step => step.stage === MIGRATION_STAGES.CHANGED_MEMBERS && step.files[0] === HIVE_READING_FILE);

test("should update in the group of the record every test that constructs it when the model retypes a field of the record", () => {
  // given
  const retypedWeight = "Grams";

  // when
  const steps = findApiarySteps(retypedWeight);

  // then
  const updateStep = steps.find(step => step.says.startsWith("updates or removes the tests that construct or call HiveReading"));
  assert.deepEqual([updateStep.stage, updateStep.group, [...updateStep.files].sort()], [MIGRATION_STAGES.TESTS, 1, APIARY_TEST_FILES]);
});

test("should update in the group of the record a production file of a later group that constructs it when the model retypes a field", () => {
  // given
  const model = createDesignModel(createApiaryModel("Grams"));

  // when
  const steps = listMigrationSteps(model, readCurrentTree(createRepository(APIARY_TREE)));

  // then
  const memberStep = findHiveReadingMemberStep(steps);
  assert.equal(memberStep.group, 1);
  assert.deepEqual([...memberStep.files].sort(), [HIVE_READING_FILE, HONEY_LEDGER_FILE, SWARM_ALERT_FILE].sort());
  assert.ok(memberStep.says.includes(`${SWARM_ALERT_FILE} (change only the lines that the new signature breaks; the rest of this class is group 2)`), memberStep.says);
  assert.ok(memberStep.says.includes("; updates the production files that construct the class or read a retyped field in "), memberStep.says);
  assert.deepEqual(findGroupOrderDefects(model, steps), []);
});

test("should say that the tests of a renamed record were not found when the plan has no current tree to search", () => {
  // given
  const model = createApiaryModel("Grams");
  model.classes[0].oldName = "HiveWeight";

  // when
  const steps = listMigrationSteps(createDesignModel(model));

  // then
  const updateStep = steps.find(step => step.says.startsWith("updates or removes the tests that construct or call HiveReading"));
  assert.equal(updateStep.says, "updates or removes the tests that construct or call HiveReading: tests not found, language not read");
});

test("should write no test step and update no other file when a field of the record keeps its name and its type", () => {
  // given
  const keptWeight = "Pounds";

  // when
  const steps = findApiarySteps(keptWeight);

  // then
  assert.equal(steps.find(step => step.says.startsWith("updates or removes the tests that construct or call HiveReading")), undefined);
  const memberStep = findHiveReadingMemberStep(steps);
  assert.deepEqual([memberStep.says, memberStep.files], ["changes the fields and method signatures of HiveReading to those of the model", [HIVE_READING_FILE]]);
});

test("should hold the type beside the name only where a line of the file holds both, for a generic type and an array", () => {
  // given
  const hiveFile = `${APIARY}/Hive.java`;
  const currentTree = readCurrentTree(createRepository({ [hiveFile]: "class Hive {\n  private final List<Grams> weights;\n  private final Frame[] frames;\n}\n" }));
  const fields = [
    { name: "weights", type: "List<Grams>" },
    { name: "weights", type: "List<Pounds>" },
    { name: "frames", type: "Frame[]" },
    { name: "frames", type: "Comb[]" },
  ];

  // when
  const holdsTheTypes = fields.map(field => currentTree.holdsTheTypeBesideTheName(hiveFile, field));

  // then
  assert.deepEqual(holdsTheTypes, [true, false, true, false]);
});
