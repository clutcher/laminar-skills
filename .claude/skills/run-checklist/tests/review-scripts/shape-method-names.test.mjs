import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { planTheReviewOfAShape } from "./review-of-a-change-fixture.mjs";
import { listEveryScriptFinding } from "./script-findings-of-a-review.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { readShapeModel } = await import(path.join(scripts, "code/inputs/shape/ShapeModel.mjs"));
const { ShapeAbstractions } = await import(path.join(scripts, "review/prepare/abstractions/shape/ShapeAbstractions.mjs"));

const WATERING = "src/main/kotlin/org/greenhouse/watering";

const PLANNER_FILE = `${WATERING}/WateringPlanner.kt`;

const SCHEDULE_BODY = "val litres = measureLitres(bed)\nreturn Watering(bed, litres)";

const createTheWateringShape = privateMethodName => ({
  version: 1,
  folders: [{ path: WATERING, kind: "created", innerAbstractions: [{ name: "WateringPlanner.kt", kind: "created" }] }],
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

const reviewTheWateringShape = privateMethodName => planTheReviewOfAShape(createTheWateringShape(privateMethodName));

const listNamesUnderReview = review => review.judgeCalls.map(judgeCall => judgeCall.shownName);

test("should settle the name of a private method with no body that ends with a relating word, at its signature line", () => {
  const review = reviewTheWateringShape("measureLitresFor");

  const findings = listEveryScriptFinding(review);
  assert.deepEqual(findings.map(finding => [finding.shownName, finding.found, finding.evidence]), [
    ["WateringPlanner#measureLitresFor", "`measureLitresFor` ends with `for`.", [{ file: PLANNER_FILE, lines: [7] }]],
  ]);
  assert.equal(findings[0].citations[0].text, "private measureLitresFor(bed: Bed): Int");
});

test("should plan no judge call for a private method with no body, whatever its name", () => {
  const settled = reviewTheWateringShape("measureLitresFor");
  const named = reviewTheWateringShape("measureLitres");

  assert.deepEqual(listNamesUnderReview(settled), listNamesUnderReview(named));
  assert.ok(!listNamesUnderReview(named).some(shownName => shownName.startsWith("WateringPlanner#measureLitres")));
  assert.deepEqual(listEveryScriptFinding(named), []);
});

const ROTA_FILE = `${WATERING}/WateringRota.kt`;

const ROTA_SOURCE = "package org.greenhouse.watering\n\ninterface WateringRota {\n    fun bedsFor(day: Day): List<Bed>\n}\n";

const createTheRotaShape = unchanged => ({
  version: 1,
  folders: [{ path: WATERING, kind: "modified", innerAbstractions: [{ name: "WateringRota.kt", kind: "modified" }, { name: "WateringPlanner.kt", kind: "created" }] }],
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

const reviewTheRotaShape = unchanged => {
  const repository = createTemporaryFolder("shape-method-names-rota-");
  fs.mkdirSync(path.join(repository, WATERING), { recursive: true });
  fs.writeFileSync(path.join(repository, ROTA_FILE), ROTA_SOURCE);
  const reviewAbstractions = new ShapeAbstractions(readShapeModel(createTheRotaShape(unchanged)), repository, "rota.json").buildReviewAbstractions();
  return { reviewAbstractions, review: planTheReviewOfAShape(createTheRotaShape(unchanged), { repository }) };
};

test("should settle no name form on a method of a modified file that the model marks unchanged, because the change does not write its name", () => {
  const { reviewAbstractions, review } = reviewTheRotaShape(true);

  assert.deepEqual(listEveryScriptFinding(review), []);
  assert.deepEqual(reviewAbstractions.methodsWithNoBody.map(method => method.displayName), ["WateringPlanner#measureLitres", "WateringRota#listDryBeds"]);
});

test("should settle the name form of the same method where the model does not mark it unchanged", () => {
  const { review } = reviewTheRotaShape(undefined);

  assert.deepEqual(listEveryScriptFinding(review).map(finding => [finding.shownName, review.findJudgedAbstraction(finding.shownName).changeWord, finding.found]), [
    ["WateringRota#bedsFor", "CREATED", "`bedsFor` ends with `for`."],
  ]);
});

test("should stop the shape model where unchanged on a method is not true or false", () => {
  assert.throws(() => readShapeModel(createTheRotaShape("yes")), /classes\[1\]\.methods\[0\]\.unchanged must be true or false/);
});
