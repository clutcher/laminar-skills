import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { listWhatTheShapeShows, readShapeModel } = await import(path.join(scripts, "code/inputs/shape/ShapeModel.mjs"));
const { ShapeAbstractions } = await import(path.join(scripts, "review/prepare/abstractions/shape/ShapeAbstractions.mjs"));
const { ReviewFilter } = await import(path.join(scripts, "review/prepare/selection/ReviewFilter.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));

const WATERING = "src/main/kotlin/org/greenhouse/watering";

const PLANNER_FILE = `${WATERING}/WateringPlanner.kt`;

const SCHEDULE_BODY = "val litres = measureLitres(bed)\nreturn Watering(bed, litres)";

const createTheWateringShape = privateMethodName => ({
  version: 1,
  folders: [{ path: WATERING, kind: "created", children: [{ name: "WateringPlanner.kt", kind: "created" }] }],
  classes: [{
    file: PLANNER_FILE,
    kindWord: "class",
    name: "WateringPlanner",
    fields: [],
    methods: [
      { name: "schedule", parameters: [{ name: "bed", type: "Bed" }], returns: "Watering", body: SCHEDULE_BODY },
      { visibility: "private", name: privateMethodName, parameters: [{ name: "bed", type: "Bed" }], returns: "Int" },
    ],
  }],
});

const prepareTheWateringRun = privateMethodName => {
  const shapeModel = readShapeModel(createTheWateringShape(privateMethodName));
  const reviewAbstractions = new ShapeAbstractions(shapeModel, createTemporaryFolder("shape-method-names-"), "watering.json").buildReviewAbstractions();
  return new PrepareStep(reviewAbstractions, { filter: ReviewFilter.createForAShapeRun({}, listWhatTheShapeShows(shapeModel)), ioCachedRules: null }).run();
};

const listDisplayNamesUnderReview = prepared => prepared.codeUnderReview.map(codeUnderReview => codeUnderReview.displayName);

test("should settle the name of a private method with no body that ends with a relating word, at its signature line", () => {
  const prepared = prepareTheWateringRun("measureLitresFor");

  assert.deepEqual(prepared.scriptFindings.map(({ codeUnderReview, finding }) => [codeUnderReview.displayName, finding.found, finding.evidence]), [
    ["WateringPlanner#measureLitresFor", "`measureLitresFor` ends with `for`.", [{ file: PLANNER_FILE, lines: [7] }]],
  ]);
  assert.deepEqual(prepared.scriptFindings[0].codeUnderReview.slice.sections[0].lines, [`${PLANNER_FILE}:7: private measureLitresFor(bed: Bed): Int`]);
});

test("should plan no judge call for a private method with no body, whatever its name", () => {
  const settled = prepareTheWateringRun("measureLitresFor");
  const named = prepareTheWateringRun("measureLitres");

  assert.deepEqual(listDisplayNamesUnderReview(settled), listDisplayNamesUnderReview(named));
  assert.ok(!listDisplayNamesUnderReview(named).some(displayName => displayName.startsWith("WateringPlanner#measureLitres")));
  assert.deepEqual(named.scriptFindings, []);
});

const ROTA_FILE = `${WATERING}/WateringRota.kt`;

const ROTA_SOURCE = "package org.greenhouse.watering\n\ninterface WateringRota {\n    fun bedsFor(day: Day): List<Bed>\n}\n";

const createTheRotaShape = unchanged => ({
  version: 1,
  folders: [{ path: WATERING, kind: "modified", children: [{ name: "WateringRota.kt", kind: "modified" }, { name: "WateringPlanner.kt", kind: "created" }] }],
  classes: [createTheWateringShape("measureLitres").classes[0], {
    file: ROTA_FILE,
    kindWord: "interface",
    name: "WateringRota",
    fields: [],
    methods: [
      { name: "bedsFor", parameters: [{ name: "day", type: "Day" }], returns: "List<Bed>", ...(unchanged === undefined ? {} : { unchanged }) },
      { name: "listDryBeds", parameters: [{ name: "day", type: "Day" }], returns: "List<Bed>" },
    ],
  }],
});

const prepareTheRotaRun = unchanged => {
  const repository = createTemporaryFolder("shape-method-names-rota-");
  fs.mkdirSync(path.join(repository, WATERING), { recursive: true });
  fs.writeFileSync(path.join(repository, ROTA_FILE), ROTA_SOURCE);
  const shapeModel = readShapeModel(createTheRotaShape(unchanged));
  const reviewAbstractions = new ShapeAbstractions(shapeModel, repository, "rota.json").buildReviewAbstractions();
  return { reviewAbstractions, prepared: new PrepareStep(reviewAbstractions, { filter: ReviewFilter.createForAShapeRun({}, listWhatTheShapeShows(shapeModel)), ioCachedRules: null }).run() };
};

test("should settle no name form on a method of a modified file that the model marks unchanged, because the change does not write its name", () => {
  const { reviewAbstractions, prepared } = prepareTheRotaRun(true);

  assert.deepEqual(prepared.scriptFindings, []);
  assert.deepEqual(reviewAbstractions.methodsWithNoBody.map(method => method.displayName), ["WateringPlanner#measureLitres", "WateringRota#listDryBeds"]);
});

test("should settle the name form of the same method where the model does not mark it unchanged", () => {
  const { prepared } = prepareTheRotaRun(undefined);

  assert.deepEqual(prepared.scriptFindings.map(({ codeUnderReview, finding }) => [codeUnderReview.displayName, codeUnderReview.changeKind, finding.found]), [
    ["WateringRota#bedsFor", "CREATED", "`bedsFor` ends with `for`."],
  ]);
});

test("should stop the shape model where unchanged on a method is not true or false", () => {
  assert.throws(() => readShapeModel(createTheRotaShape("yes")), /classes\[1\]\.methods\[0\]\.unchanged must be true or false/);
});
