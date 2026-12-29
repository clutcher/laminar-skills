import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { planTheReviewOfAShape } from "./review-of-a-change-fixture.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { listWhatTheShapeShows, readShapeModel } = await import(path.join(scripts, "code/inputs/shape/ShapeModel.mjs"));
const { ShapeAbstractions } = await import(path.join(scripts, "review/prepare/abstractions/shape/ShapeAbstractions.mjs"));
const { ReviewFilter } = await import(path.join(scripts, "review/prepare/ReviewFilter.mjs"));
const { writeCostPlanOfTheReview } = await import(path.join(scripts, "review/judges/CostOfTheReview.mjs"));
const { buildCostPlan, COST_PLAN_FILE, formatCostPlanLine } = await import(path.join(scripts, "review/judges/cost/CostPlan.mjs"));

const GREENHOUSE = "src/main/kotlin/org/greenhouse";
const WATERING = `${GREENHOUSE}/watering`;
const WATERING_TESTS = "src/test/kotlin/org/greenhouse/watering";

const BASE_FILES = {
  [`${GREENHOUSE}/GreenhouseApplication.kt`]: "package org.greenhouse\n\nclass GreenhouseApplication\n",
  [`${GREENHOUSE}/plants/Bed.kt`]: "package org.greenhouse.plants\n\ndata class Bed(val row: Int)\n",
};

const SCHEDULE_BODY = "fun schedule(bed: Bed): Watering {\n    val litres = needs.litresFor(bed)\n    val startAt = clock.nextMorning()\n    return Watering(bed, litres, startAt)\n}";

const TEST_BODY = "fun shouldWaterADryBedFirst() {\n    val dryBed = Bed(1)\n    assertEquals(dryBed, planner.schedule(dryBed).bed)\n}";

const THE_WATERING_SHAPE = {
  version: 1,
  folders: [{
    path: WATERING, kind: "created",
    innerAbstractions: ["Watering.kt", "WateringPlanner.kt", "WaterNeeds.kt", "WateringOutcome.kt"].map(name => ({ name, kind: "created" })),
  }],
  classes: [
    { file: `${WATERING}/Watering.kt`, kindWord: "data class", name: "Watering", fields: [{ name: "bed", type: "Bed" }, { name: "litres", type: "Int" }, { name: "startAt", type: "Instant" }], methods: [] },
    { file: `${WATERING}/WateringPlanner.kt`, kindWord: "class", name: "WateringPlanner", fields: [{ name: "needs", type: "WaterNeeds" }, { name: "clock", type: "Clock" }], methods: [{ name: "schedule", parameters: [{ name: "bed", type: "Bed" }], returns: "Watering", body: SCHEDULE_BODY }] },
    { file: `${WATERING}/WaterNeeds.kt`, kindWord: "interface", name: "WaterNeeds", fields: [], methods: [{ name: "litresFor", parameters: [{ name: "bed", type: "Bed" }], returns: "Int" }] },
    { file: `${WATERING}/WateringOutcome.kt`, kindWord: "sealed interface", name: "WateringOutcome", fields: [{ name: "bedRow", type: "Int" }], methods: [] },
    { file: `${WATERING}/WateringOutcome.kt`, kindWord: "data class", name: "WateringOutcome.Skipped", implements: ["WateringOutcome"], fields: [{ name: "reason", type: "String" }], methods: [] },
    { file: `${WATERING_TESTS}/WateringPlannerTest.kt`, kindWord: "class", name: "WateringPlannerTest", fields: [{ name: "planner", type: "WateringPlanner" }, { name: "dryBeds", type: "List<Bed>" }], methods: [{ name: "shouldWaterADryBedFirst", parameters: [], body: TEST_BODY }] },
  ],
};

function writeTheGreenhouseRepository() {
  const repository = createTemporaryFolder("shape-greenhouse-");
  for (const [filePath, text] of Object.entries(BASE_FILES)) {
    fs.mkdirSync(path.join(repository, path.dirname(filePath)), { recursive: true });
    fs.writeFileSync(path.join(repository, filePath), text);
  }
  return repository;
}

const buildTheWateringRun = () => {
  const shapeModel = readShapeModel(THE_WATERING_SHAPE);
  return { shapeModel, reviewAbstractions: new ShapeAbstractions(shapeModel, writeTheGreenhouseRepository(), "watering.json").buildReviewAbstractions() };
};

const listEveryAbstraction = abstractions => abstractions.flatMap(abstraction => [abstraction, ...listEveryAbstraction(abstraction.innerAbstractions)]);

const listNamedValues = reviewAbstractions => listEveryAbstraction(reviewAbstractions.abstractions).filter(abstraction => abstraction.scale === "VARIABLE");

const findNamed = (reviewAbstractions, displayName) => listEveryAbstraction(reviewAbstractions.abstractions).find(abstraction => abstraction.displayName === displayName);

const readSectionLines = (abstraction, sectionName) => (abstraction.slice.sections.find(section => section.section === sectionName) || { lines: null }).lines;

const reviewTheWateringShape = () => planTheReviewOfAShape(THE_WATERING_SHAPE, { repository: writeTheGreenhouseRepository() });

const readTheCostPlanOfTheShape = () => {
  const review = reviewTheWateringShape();
  writeCostPlanOfTheReview(review.runFolder, { ...review.built, runFacts: review.runFacts });
  return JSON.parse(fs.readFileSync(path.join(review.runFolder, COST_PLAN_FILE), "utf8"));
};

test("should plan 1 field group for the fields of 1 class, with the declaring line of each field", () => {
  const watering = findNamed(buildTheWateringRun().reviewAbstractions, "Watering#litres, startAt");

  assert.deepEqual(watering.fields.map(field => [field.displayName, field.lines]), [["Watering#litres", { from: 3, to: 3 }], ["Watering#startAt", { from: 4, to: 4 }]]);
  assert.deepEqual(readSectionLines(watering, "ownLines"), ["1: data class Watering {", "3:     litres: Int", "4:     startAt: Instant"]);
});

test("should show a field group of a nested type the head of its own type and the head of the type it implements", () => {
  const skipped = findNamed(buildTheWateringRun().reviewAbstractions, "WateringOutcome.Skipped#reason");

  assert.deepEqual(readSectionLines(skipped, "ownLines"), ["5: data class WateringOutcome.Skipped implements WateringOutcome {", "6:     reason: String"]);
  assert.deepEqual(readSectionLines(skipped, "shapeTypeHeads"), [`${WATERING}/WateringOutcome.kt:1: sealed interface WateringOutcome {`, `${WATERING}/WateringOutcome.kt:2: bedRow: Int`]);
});

test("should leave out a field whose name restates its type, and keep the field whose name says more", () => {
  const { reviewAbstractions } = buildTheWateringRun();

  assert.equal(findNamed(reviewAbstractions, "WateringPlanner#clock"), undefined);
  assert.deepEqual(findNamed(reviewAbstractions, "WateringPlanner#needs").lines, { from: 2, to: 2 });
  assert.equal(findNamed(reviewAbstractions, "WateringPlanner#needs").fields, undefined);
});

test("should plan no field group for a class with no fields", () => {
  const { reviewAbstractions } = buildTheWateringRun();

  assert.equal(listNamedValues(reviewAbstractions).some(abstraction => abstraction.enclosingTypeName === "WaterNeeds"), false);
});

test("should plan each variable that a body declares, with the lines of its method", () => {
  const { reviewAbstractions } = buildTheWateringRun();
  const schedule = findNamed(reviewAbstractions, "WateringPlanner#schedule");

  assert.deepEqual(schedule.innerAbstractions.map(local => local.displayName), ["litres in WateringPlanner#schedule", "startAt in WateringPlanner#schedule"]);
  assert.deepEqual(schedule.innerAbstractions.map(local => local.lines), [schedule.lines, schedule.lines]);
  assert.deepEqual(readSectionLines(schedule.innerAbstractions[0], "ownLines"), readSectionLines(schedule, "ownLines"));
});

test("should plan no field group and no variable of the body for a class of a test file", () => {
  const { reviewAbstractions } = buildTheWateringRun();

  assert.deepEqual(listNamedValues(reviewAbstractions).filter(abstraction => abstraction.isTest), []);
});

test("should judge the field groups and the variables of a body with the variable judge", () => {
  const review = reviewTheWateringShape();
  const judgedValues = review.listJudgeCalls("judge-simplicity-variable");

  assert.deepEqual(judgedValues.map(judgeCall => judgeCall.shownName), ["Watering#litres, startAt", "WateringPlanner#needs", "litres in WateringPlanner#schedule", "startAt in WateringPlanner#schedule", "WateringOutcome#bedRow", "WateringOutcome.Skipped#reason"]);
  assert.deepEqual(review.abstractionsFile.listAbstractionsAndDecisionsOfTheIds(judgedValues[0].target.ids).map(field => field.name), ["litres", "startAt"]);
  assert.deepEqual([...new Set(judgedValues.flatMap(judgeCall => judgeCall.checkIds))], ["S2"]);
});

test("should let the caller narrow a shape run to the variable judge", () => {
  const filter = ReviewFilter.createForAShapeRun({ judges: ["simplicity-variable"] }, listWhatTheShapeShows(readShapeModel(THE_WATERING_SHAPE)));

  assert.deepEqual(filter.judges, ["judge-simplicity-variable"]);
});

test("should state on the cost plan line of a shape run the judge calls and the dollars of the variable judge", () => {
  const plan = readTheCostPlanOfTheShape();

  assert.equal(plan.variableJudge.judgeCalls, 6);
  assert.match(formatCostPlanLine(plan), / · variable judge: judge calls 6 up to · dollars about \$\d+\.\d\d up to · threshold /);
});

test("should state no variable judge on the cost plan line of a run that gives no variable judge share", () => {
  const plan = buildCostPlan({ plannedCalls: [], screens: { presence: [], ioRules: [] } });

  assert.equal("variableJudge" in plan, false);
  assert.equal(formatCostPlanLine(plan).includes("variable judge"), false);
});
