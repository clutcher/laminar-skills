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
const MIGRATION_SCRIPT = path.join(scripts, "planMigration.mjs");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { listMigrationSteps } = await import(path.join(scripts, "migration/MigrationSteps.mjs"));
const { listMigrationGroups } = await import(path.join(scripts, "migration/MigrationGroups.mjs"));
const { readCurrentTree } = await import(path.join(scripts, "migration/CurrentTree.mjs"));

const REPAIR_GROUP = 1;
const INVOICE_GROUP = 2;
const INVOICING_GROUP = 3;
const COMPLETION_GROUP = 4;
const WEB_GROUP = 5;

const GROUP_OF_CLASS_MAP = new Map([
  ["Invoice", INVOICE_GROUP], ["InvoiceLine", INVOICE_GROUP], ["InvoiceRepository", INVOICE_GROUP], ["UnknownPartNumber", INVOICE_GROUP],
  ["JobInvoicing", INVOICING_GROUP], ["InvoicePricing", INVOICING_GROUP],
  ["JobCompletion", COMPLETION_GROUP], ["CompletedJob", COMPLETION_GROUP], ["ApiForCompletingJobs", COMPLETION_GROUP],
  ...["RepairJobController", "OpenJobRequest", "FinishJobRequest", "PartUsedRequest", "FinishedJobResponse", "RepairJobErrorHandler", "FailureResponse", "InvalidFinishRequest"]
    .map(className => [className, WEB_GROUP]),
]);

const ALL_GROUPS = [REPAIR_GROUP, INVOICE_GROUP, INVOICING_GROUP, COMPLETION_GROUP, WEB_GROUP];

const readFixtureInFiveGroups = () => {
  const given = JSON.parse(fs.readFileSync(FIXTURE, "utf8"));
  for (const theClass of given.classes) {
    if (GROUP_OF_CLASS_MAP.has(theClass.name)) theClass.group = GROUP_OF_CLASS_MAP.get(theClass.name);
  }
  return given;
};

const findGroup = (groups, number) => groups.find(group => group.group === number);

const loadWorkflowReturn = filePath => {
  const body = fs.readFileSync(filePath, "utf8").replace(/^export const meta = \{[\s\S]*?\n\}\n/, "");
  return new Function(body)();
};

test("should let a group wait only for the earlier groups it touches when the model is split in 5 groups", () => {
  // given
  const model = createDesignModel(readFixtureInFiveGroups());

  // when
  const groups = listMigrationGroups(model, listMigrationSteps(model));

  // then
  assert.deepEqual(groups.map(group => group.group), ALL_GROUPS);
  assert.deepEqual(findGroup(groups, INVOICE_GROUP).dependsOn, []);
  assert.deepEqual(findGroup(groups, INVOICING_GROUP).dependsOn, [REPAIR_GROUP, INVOICE_GROUP]);
  assert.deepEqual(findGroup(groups, WEB_GROUP).dependsOn, [REPAIR_GROUP, INVOICE_GROUP, COMPLETION_GROUP]);
});

test("should let a group wait for an earlier group when a step of each lists a file under the same created folder", () => {
  // given
  const model = createDesignModel(readFixtureInFiveGroups());
  const folderStep = { number: 1, stage: "folders", group: REPAIR_GROUP, says: "creates the folder src/billing/", files: ["src/billing/"] };
  const fileStep = { number: 2, stage: "created classes", group: INVOICE_GROUP, says: "creates src/billing/Bill.java", files: ["src/billing/Bill.java"] };

  // when
  const groups = listMigrationGroups(model, [folderStep, fileStep]);

  // then
  assert.deepEqual(findGroup(groups, INVOICE_GROUP).dependsOn, [REPAIR_GROUP]);
});

test("should list only the steps of the stage tests as test steps when a group holds a test step and another group holds none", () => {
  // given
  const model = createDesignModel(readFixtureInFiveGroups());
  const classStep = { number: 1, stage: "created classes", group: REPAIR_GROUP, says: "creates src/billing/Bill.java", files: ["src/billing/Bill.java"] };
  const testStep = { number: 2, stage: "tests", group: REPAIR_GROUP, says: "writes src/billing/BillTest.java", files: ["src/billing/BillTest.java"] };
  const otherClassStep = { number: 3, stage: "created classes", group: INVOICE_GROUP, says: "creates src/invoice/Note.java", files: ["src/invoice/Note.java"] };

  // when
  const groups = listMigrationGroups(model, [classStep, testStep, otherClassStep]);

  // then
  assert.deepEqual(findGroup(groups, REPAIR_GROUP).testSteps, [2]);
  assert.deepEqual(findGroup(groups, INVOICE_GROUP).testSteps, []);
});

test("should list the files of each group and the test file of a test step under its own group only", () => {
  // given
  const model = createDesignModel(readFixtureInFiveGroups());
  const classStep = { number: 1, stage: "created classes", group: REPAIR_GROUP, says: "creates src/billing/Bill.java", files: ["src/billing/Bill.java"] };
  const testStep = { number: 2, stage: "tests", group: INVOICE_GROUP, says: "writes src/billing/BillTest.java", files: ["src/billing/BillTest.java"] };
  const otherClassStep = { number: 3, stage: "created classes", group: INVOICE_GROUP, says: "creates src/invoice/Note.java", files: ["src/invoice/Note.java"] };

  // when
  const groups = listMigrationGroups(model, [classStep, testStep, otherClassStep]);

  // then
  assert.deepEqual(findGroup(groups, REPAIR_GROUP).files, ["src/billing/Bill.java"]);
  assert.deepEqual(findGroup(groups, REPAIR_GROUP).testFiles, []);
  assert.deepEqual(findGroup(groups, INVOICE_GROUP).files, ["src/billing/BillTest.java", "src/invoice/Note.java"]);
  assert.deepEqual(findGroup(groups, INVOICE_GROUP).testFiles, ["src/billing/BillTest.java"]);
});

test("should write the migration workflow file beside the migration when the migration script runs", () => {
  // given
  const resultsFolder = createTemporaryFolder("design-migration-groups-");
  const modelPath = path.join(resultsFolder, "design-model.json");
  const given = readFixtureInFiveGroups();
  const questionOutsideTheWrittenCode = {
    id: "retry-in-infrastructure",
    fact: "Whether the infrastructure module, which is not in this repository, retries a failed save.",
    options: [{ name: "retry", shape: "the infrastructure module retries a failed save once" }, { name: "no retry", shape: "a failed save fails the request" }],
    recommendation: "no retry",
    autonomous: "open",
  };
  given.decisions.questions.push(questionOutsideTheWrittenCode);
  fs.writeFileSync(modelPath, JSON.stringify(given));
  const migrationPath = path.join(resultsFolder, "migration.md");

  // when
  const run = spawnSync(process.execPath, [MIGRATION_SCRIPT, "--model", modelPath, "--out", migrationPath], { encoding: "utf8" });

  // then
  const returned = loadWorkflowReturn(path.join(resultsFolder, "migration.workflow.js"));
  assert.match(run.stdout, /"workflowFile":".*migration\.workflow\.js"/);
  assert.equal(returned.migration, migrationPath);
  assert.equal(returned.design, path.join(resultsFolder, "design.md"));
  assert.equal(returned.writerBrief, undefined);
  assert.deepEqual(returned.openQuestions, ["retry-in-infrastructure"]);
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.equal(returned.defects, 0);
  assert.deepEqual(returned.groups.map(group => group.group), ALL_GROUPS);
  assert.ok(returned.groups.every(group => group.steps.length > 0));
  assert.ok(returned.groups.every(group => group.files.length > 0 && group.testFiles.every(testFile => group.files.includes(testFile))));
  assert.ok(returned.groups.some(group => group.testFiles.length > 0));
});

const SHOP = "src/main/java/shop";

const LEGACY_FOLDER = `${SHOP}/legacy/`;

const OLD_RULE_FILE = `${SHOP}/legacy/OldDiscountRule.java`;

const PRICING_FILE = `${SHOP}/CartPricing.java`;

const CHECKOUT_FILE = `${SHOP}/Checkout.java`;

const RECEIPT_FILE = `${SHOP}/ReceiptPrinter.java`;

const SHIPPING_FILE = `${SHOP}/ShippingLabel.java`;

const PRICING_GROUP = 1;

const RECEIPT_GROUP = 2;

const CHECKOUT_GROUP = 3;

const SHIPPING_GROUP = 4;

const TEXT_OF_FILE_MAP = new Map([
  [OLD_RULE_FILE, "class OldDiscountRule {\n}\n"],
  [PRICING_FILE, "class CartPricing {\n  Money priceCart() {\n    return new OldDiscountRule().discountOf();\n  }\n}\n"],
  [RECEIPT_FILE, "class ReceiptPrinter {\n  String printReceipt() {\n    return \"receipt\";\n  }\n}\n"],
  [CHECKOUT_FILE, "class Checkout {\n  Money checkOut() {\n    return new OldDiscountRule().discountOf();\n  }\n}\n"],
  [SHIPPING_FILE, "class ShippingLabel {\n  String printLabel() {\n    return \"label\";\n  }\n}\n"],
]);

const readShopTree = (textOfFileMap = TEXT_OF_FILE_MAP) => {
  const repositoryRoot = createTemporaryFolder("design-migration-groups-");
  for (const [file, text] of textOfFileMap) {
    fs.mkdirSync(path.dirname(path.join(repositoryRoot, file)), { recursive: true });
    fs.writeFileSync(path.join(repositoryRoot, file), text);
  }
  return readCurrentTree(repositoryRoot);
};

const createShopClass = (name, file, group) => ({ file, kindWord: "class", name, zone: "domain", does: "coordinates", group,
  methods: [{ visibility: "public", name: "doWork", parameters: [], returns: "String", body: "return \"work\";" }] });

const createShopModel = legacyFolderKind => createDesignModel({
  version: 1,
  folders: [
    { path: SHOP, kind: "modified", innerAbstractions: [
      { name: "CartPricing.java", kind: "modified" }, { name: "ReceiptPrinter.java", kind: "modified" },
      { name: "Checkout.java", kind: "modified" }, { name: "ShippingLabel.java", kind: "modified" },
    ] },
    { path: `${SHOP}/legacy`, kind: legacyFolderKind, innerAbstractions: [{ name: "OldDiscountRule.java", kind: legacyFolderKind }] },
  ],
  classes: [
    createShopClass("CartPricing", PRICING_FILE, PRICING_GROUP),
    createShopClass("ReceiptPrinter", RECEIPT_FILE, RECEIPT_GROUP),
    createShopClass("Checkout", CHECKOUT_FILE, CHECKOUT_GROUP),
    createShopClass("ShippingLabel", SHIPPING_FILE, SHIPPING_GROUP),
  ],
  decisions: { entries: [] },
});

test("should let the group that removes a folder wait for the groups that still read a file of it when the removal stands in the last group", () => {
  // given
  const model = createShopModel("removed");

  // when
  const groups = listMigrationGroups(model, listMigrationSteps(model, readShopTree()));

  // then
  const removalGroup = groups.find(group => group.files.includes(LEGACY_FOLDER));
  assert.equal(removalGroup.group, SHIPPING_GROUP);
  assert.deepEqual(removalGroup.dependsOn, [PRICING_GROUP, CHECKOUT_GROUP]);
});

test("should let the group of a folder no group uses depend on nothing when the folder is removed", () => {
  // given
  const model = createShopModel("removed");
  const unusedTextOfFileMap = new Map([...TEXT_OF_FILE_MAP].map(([file, text]) => [file, text.replaceAll("new OldDiscountRule().discountOf()", "null")]));

  // when
  const groups = listMigrationGroups(model, listMigrationSteps(model, readShopTree(unusedTextOfFileMap)));

  // then
  const removalGroup = groups.find(group => group.files.includes(LEGACY_FOLDER));
  assert.deepEqual(removalGroup.dependsOn, []);
});
