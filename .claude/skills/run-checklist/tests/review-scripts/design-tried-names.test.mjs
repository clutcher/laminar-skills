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
const { findTriedNameDefects, listClassesOfTheAbstractions } = await import(path.join(scripts, "check/TriedNames.mjs"));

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

test("should read the classes of a shape run from review-abstractions.json beside its review.md when the design check runs", () => {
  // given
  const resultsFolder = createTemporaryFolder("design-tried-names-");
  fs.writeFileSync(path.join(resultsFolder, "design-model.json"), JSON.stringify(readFixture()));
  const writeTheRunFolder = (run, className) => {
    const runFolder = path.join(resultsFolder, "shape-runs", String(run));
    fs.mkdirSync(runFolder, { recursive: true });
    const methods = PRICING_METHODS.map(method => ({ scale: "METHOD", name: method.name, children: [] }));
    const abstractions = [{ scale: "MODULE", name: "invoicing", children: [{ scale: "CLASS", name: className, path: PRICING_FILE, children: methods }] }];
    fs.writeFileSync(path.join(runFolder, "review-abstractions.json"), JSON.stringify({ abstractions }));
    fs.writeFileSync(path.join(runFolder, "review.md"), createClassReview(className));
    return ["--shape-review", path.join(runFolder, "review.md")];
  };
  const shapeArguments = [...writeTheRunFolder(1, "InvoiceCalculation"), ...writeTheRunFolder(2, "InvoicePricing")];

  // when
  const checked = spawnSync(process.execPath, [path.join(scripts, "checkDesign.mjs"), "--model", path.join(resultsFolder, "design-model.json"), ...shapeArguments], { encoding: "utf8" });

  // then
  assert.equal(checked.status, 1, checked.stderr);
  assert.deepEqual(checked.stdout.split("\n").filter(line => line.startsWith("recheck\trenamed-class-raised-again")).map(line => line.split("\t")[2]), ["InvoicePricing"]);
  assert.deepEqual(listClassesOfTheAbstractions({ abstractions: [] }), []);
});
