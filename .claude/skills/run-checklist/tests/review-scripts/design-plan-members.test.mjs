import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");
const FIXTURE = path.join(here, "fixtures/design/fix-path-f");
const HEAD_TREE = path.join(FIXTURE, "repo-head");
const SECOND_PLAN = path.join(FIXTURE, "results-plan2");

const INVOICE_FILE = "src/main/kotlin/com/example/shop/invoice/Invoice.kt";
const INVOICE_ISSUER_FILE = "src/main/kotlin/com/example/shop/invoice/InvoiceIssuer.kt";
const ORDER_PAYMENT_FILE = "src/main/kotlin/com/example/shop/orderpayment/model/OrderPayment.kt";
const CONTROLLER_TEST_FILE = "src/test/kotlin/com/example/shop/order/PlaceOrderControllerTest.kt";
const PAYMENT_FAILED_FILE = "src/main/kotlin/com/example/shop/payment/PaymentFailedException.kt";

// The classes the designer of plan 2 changed, which a later plan passes as --classes.
const CHANGED_CLASSES = "OrderPaymentService,OrderPayment,OrderService,InvoicePayment,InvoicePayment.ByGiftCard,InvoicePayment.ByCard,InvoiceIssuer,GiftCardService";

const readJson = filePath => JSON.parse(fs.readFileSync(filePath, "utf8"));

const runScript = (script, words) => spawnSync(process.execPath, [path.join(scripts, script), ...words], { encoding: "utf8" });

const findClass = (given, className) => given.classes.find(theClass => theClass.name === className);

// The model of plan 2 with each rename written as a rename: a field takes oldName, and a nested class takes its whole old name.
const writeTheRenamesAsRenames = given => {
  for (const [className, oldName] of [["InvoicePayment.ByGiftCard", "InvoicePayment.GiftCard"], ["InvoicePayment.ByCard", "InvoicePayment.Card"]]) findClass(given, className).oldName = oldName;
  for (const className of ["InvoicePayment", "InvoicePayment.ByGiftCard", "InvoicePayment.ByCard"]) {
    const theClass = findClass(given, className);
    theClass.fields.find(field => field.name === "paidAmount").oldName = "amount";
    delete theClass.removed;
  }
  const orderPayment = findClass(given, "OrderPayment");
  orderPayment.fields.find(field => field.name === "cardPaymentReceipt").oldName = "cardPayment";
  delete orderPayment.removed;
  return given;
};

// A results folder with the model of plan 2, as written or changed, with no commit file, so the scripts read the head tree of the fixture as the working tree.
const writeTheSecondPlan = (changeTheModel = given => given) => {
  const resultsFolder = createTemporaryFolder("design-plan-members-");
  fs.writeFileSync(path.join(resultsFolder, "design-model.json"), JSON.stringify(changeTheModel(readJson(path.join(SECOND_PLAN, "design-model.json")))));
  fs.copyFileSync(path.join(SECOND_PLAN, "findings.json"), path.join(resultsFolder, "findings.json"));
  return resultsFolder;
};

const planTheMigration = (resultsFolder, words = []) => {
  const outPath = path.join(resultsFolder, "migration.json");
  const run = runScript("planMigration.mjs", ["--model", path.join(resultsFolder, "design-model.json"), "--out", outPath, "--repo", HEAD_TREE, "--findings", path.join(resultsFolder, "findings.json"), ...words]);
  return { ...run, steps: fs.existsSync(outPath) ? readJson(outPath) : [] };
};

const findSteps = (steps, pattern) => steps.filter(step => pattern.test(step.says));

test("should plan the update of each reader of a removed field in the group of the removal, so that group builds alone", () => {
  // given
  const resultsFolder = writeTheSecondPlan();

  // when
  const planned = planTheMigration(resultsFolder);

  // then
  const [removal] = findSteps(planned.steps, /^removes cardPayment from OrderPayment\b/);
  assert.equal(removal.group, 2);
  assert.ok(removal.files.includes(INVOICE_ISSUER_FILE), JSON.stringify(removal));
});

test("should write a field rename as a rename step that updates its readers in its group, and name the new name in the finding step", () => {
  // given
  const resultsFolder = writeTheSecondPlan(writeTheRenamesAsRenames);

  // when
  const planned = planTheMigration(resultsFolder);

  // then
  assert.equal(planned.status, 0, planned.stdout + planned.stderr);
  const [rename] = findSteps(planned.steps, /^renames OrderPayment#cardPayment to cardPaymentReceipt\b/);
  assert.equal(rename.group, 2);
  assert.ok(rename.files.includes(ORDER_PAYMENT_FILE) && rename.files.includes(INVOICE_ISSUER_FILE), JSON.stringify(rename));
  assert.deepEqual(findSteps(planned.steps, /^fixes finding [23]:/).map(step => step.says), ["fixes finding 3: S2 on OrderPayment#cardPaymentReceipt", "fixes finding 2: S2 on InvoicePayment.ByGiftCard#paidAmount"]);
  assert.doesNotMatch(planned.stdout, /^no step\t/m);
});

test("should read a nested class by its whole old name in the tree and find the files that name it through its outer class", () => {
  // given
  const resultsFolder = writeTheSecondPlan(writeTheRenamesAsRenames);

  // when
  const checked = runScript("checkDesign.mjs", ["--model", path.join(resultsFolder, "design-model.json"), "--repo", HEAD_TREE]);
  const planned = planTheMigration(resultsFolder);

  // then
  assert.doesNotMatch(checked.stdout, /old-name-not-in-tree/);
  const [rename] = findSteps(planned.steps, /^renames the class InvoicePayment\.GiftCard to InvoicePayment\.ByGiftCard\b/);
  assert.ok(rename.files.includes(CONTROLLER_TEST_FILE) && rename.files.includes(INVOICE_ISSUER_FILE), JSON.stringify(rename));
  assert.ok(!rename.files.includes(PAYMENT_FAILED_FILE), JSON.stringify(rename));
  const [cardRename] = findSteps(planned.steps, /^renames the class InvoicePayment\.Card to InvoicePayment\.ByCard\b/);
  assert.ok(!cardRename.files.includes(PAYMENT_FAILED_FILE), JSON.stringify(cardRename));
});

test("should keep in a cut plan the test step of each changed class whose public signature changes", () => {
  // given
  const resultsFolder = writeTheSecondPlan(writeTheRenamesAsRenames);

  // when
  const planned = planTheMigration(resultsFolder, ["--classes", CHANGED_CLASSES]);

  // then
  assert.equal(planned.status, 0, planned.stdout + planned.stderr);
  const testSteps = findSteps(planned.steps, /^updates or removes the tests that construct or call /);
  assert.deepEqual(testSteps.map(step => step.says), [
    `updates or removes the tests that construct or call InvoicePayment: ${CONTROLLER_TEST_FILE}`,
    `updates or removes the tests that construct or call InvoicePayment.ByGiftCard: ${CONTROLLER_TEST_FILE}`,
    `updates or removes the tests that construct or call InvoicePayment.ByCard: ${CONTROLLER_TEST_FILE}`,
  ]);
  assert.ok(testSteps.every(step => step.group === 3 && step.testedFiles === undefined));
});

test("should count every body of the model on the key count of the design check, also a body that no rule asks for", () => {
  // given
  const resultsFolder = writeTheSecondPlan();
  const bodyCount = readJson(path.join(resultsFolder, "design-model.json")).classes.flatMap(theClass => theClass.methods || []).filter(method => method.body).length;

  // when
  const checked = runScript("checkDesign.mjs", ["--model", path.join(resultsFolder, "design-model.json")]);

  // then
  assert.equal(bodyCount, 5);
  assert.match(checked.stdout, /^count\tmethod\.body\t5\/5$/m);
});

test("should ask an object for a kept item to consider of a shape run, and pass once the object closes it", () => {
  // given
  const shapeReviewPath = path.join(SECOND_PLAN, "shape-runs/4/review.md");
  const withNoObject = writeTheSecondPlan(given => {
    given.decisions.findings = given.decisions.findings.filter(finding => !(finding.run === 4 && finding.number === 2));
    return given;
  });
  const withTheObject = writeTheSecondPlan();
  const check = resultsFolder => runScript("checkDesign.mjs", ["--model", path.join(resultsFolder, "design-model.json"), "--shape-review", shapeReviewPath]);

  // when
  const asked = check(withNoObject);
  const closed = check(withTheObject);

  // then
  assert.match(fs.readFileSync(shapeReviewPath, "utf8"), /^## To consider\n\n2\. Method `pay` in `OrderPaymentService`$/m);
  assert.match(asked.stdout, /^defect\tfinding-without-object\t[^\t]*\tthe item 2 of the review\.md of shape run 4 has no object under decisions\.findings$/m);
  assert.doesNotMatch(closed.stdout, /finding-without-object|finding-number-unknown/);
});
