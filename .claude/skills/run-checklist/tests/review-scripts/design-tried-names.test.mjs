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
const { findTriedNameDefects } = await import(path.join(scripts, "check/TriedNames.mjs"));

const PRICING_FILE = "src/main/java/com/example/workshop/invoicing/InvoicePricing.java";

const PRICING_METHODS = [{ name: "priceLines" }, { name: "priceLabour" }];

const readFixture = () => JSON.parse(fs.readFileSync(FIXTURE, "utf8"));

const createShapeClass = (name, file = PRICING_FILE, methods = PRICING_METHODS) => ({ name, file, methods });

const createClassReview = className => `## Simplicity\n\n### Production code\n\n1. Class \`${className}\`\n   - Prediction Failure: The name ${className} predicts a calculation, and the class also saves the invoice.\n   - Direction: Encapsulate: change the code to do what the name says, or rename it where the code is right.\n`;

const createShapeRun = (run, classes, reviewText = "") => ({ run, text: reviewText, classes });

const listCodes = defects => defects.map(defect => `${defect.code} ${defect.path} ${defect.recheck}`);

test("should report a recheck case when the shape run after a rename keeps a prediction failure on the second name", () => {
  // given
  const model = createDesignModel(readFixture());
  const shapeRuns = [createShapeRun(1, [createShapeClass("InvoiceCalculation")], createClassReview("InvoiceCalculation")), createShapeRun(2, [createShapeClass("InvoicePricing")], createClassReview("InvoicePricing"))];

  // when
  const defects = findTriedNameDefects(model, shapeRuns);

  // then
  assert.deepEqual(listCodes(defects), [`renamed-class-raised-again ${model.getClassPath(model.findClass("InvoicePricing"))} true`]);
  assert.match(defects[0].sentence, /^InvoicePricing is name 2 tried for this class, after InvoiceCalculation,/);
});

test("should report no case when the shape run after a rename keeps nothing on the second name", () => {
  // given
  const model = createDesignModel(readFixture());
  const shapeRuns = [createShapeRun(1, [createShapeClass("InvoiceCalculation")], createClassReview("InvoiceCalculation")), createShapeRun(2, [createShapeClass("InvoicePricing")])];

  // when
  const defects = findTriedNameDefects(model, shapeRuns);

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when the rename also moves the file and changes the methods, because the 2 classes are not paired", () => {
  // given
  const model = createDesignModel(readFixture());
  const movedClass = createShapeClass("InvoicePricing", "src/main/java/com/example/workshop/pricing/InvoicePricing.java", [{ name: "pricePartUsed" }]);
  const shapeRuns = [createShapeRun(1, [createShapeClass("InvoiceCalculation")], createClassReview("InvoiceCalculation")), createShapeRun(2, [movedClass], createClassReview("InvoicePricing"))];

  // when
  const defects = findTriedNameDefects(model, shapeRuns);

  // then
  assert.deepEqual(defects, []);
});

test("should report a recheck case when the rename happened between rounds and the shape run of the later plan keeps a prediction failure", () => {
  // given
  const model = createDesignModel(readFixture());
  const roundGiven = readFixture();
  roundGiven.classes.find(theClass => theClass.name === "InvoicePricing").name = "InvoiceCalculation";
  const shapeRuns = [createShapeRun(1, [createShapeClass("InvoicePricing")], createClassReview("InvoicePricing"))];

  // when
  const defects = findTriedNameDefects(model, shapeRuns, [createDesignModel(roundGiven)]);

  // then
  assert.deepEqual(defects.map(defect => defect.code), ["renamed-class-raised-again"]);
});

test("should go on with no class of the shape run when a release before the version of the file wrote its review-abstractions.json", () => {
  // given
  const resultsFolder = createTemporaryFolder("design-earlier-run-");
  const modelPath = path.join(resultsFolder, "design-model.json");
  fs.writeFileSync(modelPath, JSON.stringify(readFixture()));
  const runFolder = path.join(resultsFolder, "shape-runs", "1");
  fs.mkdirSync(runFolder, { recursive: true });
  fs.writeFileSync(path.join(runFolder, "review-abstractions.json"), '{"abstractions":[{"scale":"MODULE","name":"invoicing","children":[]}]}');
  fs.writeFileSync(path.join(runFolder, "review.md"), createClassReview("InvoicePricing"));

  // when
  const checked = spawnSync(process.execPath, [path.join(scripts, "checkDesign.mjs"), "--model", modelPath, "--shape-review", path.join(runFolder, "review.md")], { encoding: "utf8" });

  // then
  assert.equal(checked.stderr, "");
  assert.ok(checked.stdout.includes(`no class read: ${runFolder} holds the run of an earlier version of the review`));
});

