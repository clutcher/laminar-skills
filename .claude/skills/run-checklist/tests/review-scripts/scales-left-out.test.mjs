import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createGroupOfEach, NO_CHANGE_KINDS, settleTheFindings } from "./settled-findings-fixture.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { buildReaderReport } = await import(path.join(scripts, "review/render/reports/ReaderReport.mjs"));
const { buildSarifReport } = await import(path.join(scripts, "review/render/reports/SarifReport.mjs"));
const { createScope, formatScopeLine } = await import(path.join(scripts, "review/render/sections/ScopeLine.mjs"));

const DOCK_SCHEDULE = "harbour/src/main/java/org/harbour/dock/DockSchedule.java";
const DOCK_SCHEDULE_TEST = "harbour/src/test/java/org/harbour/dock/DockScheduleTest.java";

const SCALES_RUN = ["APPLICATION", "MODULE", "CLASS"];

const classThatMispredicts = {
  checkId: "S2", file: DOCK_SCHEDULE, line: 9, shownName: "DockSchedule", scale: "class",
  summary: "The class books berths while its name promises a schedule to read.",
  confidence: "high", inChange: true,
};

const unitTestToRemove = {
  checkId: "CD6", file: DOCK_SCHEDULE_TEST, line: 21, shownName: "DockScheduleTest#shouldBookTheBerthWhenItIsFree", scale: "method", isTest: true,
  summary: "The integration test of the berth booking already runs this path.",
  confidence: "high", inChange: true,
};

const methodQuestionToConsider = {
  checkId: "S1", file: DOCK_SCHEDULE, line: 30, shownName: "DockSchedule#isBerthFree", scale: "method",
  summary: "The free berth rule lives in the schedule and in the harbour master service.",
  confidence: "high", consider: "Must both services always give the same answer, or is the copy kept on purpose?", inChange: true,
};

const settledAtTheScales = scales => settleTheFindings(createGroupOfEach(classThatMispredicts, unitTestToRemove, methodQuestionToConsider), { scales });

const THE_WHOLE_PLAN_ABOVE_THE_THRESHOLD = { passesThreshold: true };

const scopeOf = settled => createScope({ filter: { judges: [], paths: [], scales: SCALES_RUN } }, { costPlan: null, fullCostPlan: THE_WHOLE_PLAN_ABOVE_THE_THRESHOLD, leftOutCountByScaleMap: settled.countLeftOutByScale() });

test("should leave out the findings and the questions to consider at a scale the run did not ask for", () => {
  // given
  const settled = settledAtTheScales(SCALES_RUN);

  // when
  const review = buildReaderReport({ banner: "**Run**", changeSummary: "The change created class `DockSchedule`.", settled, covered: [] });

  // then
  assert.deepEqual(settled.kept.map(finding => finding.shownName), ["DockSchedule"]);
  assert.deepEqual([settled.considered.length, settled.considerations.length], [0, 0]);
  assert.doesNotMatch(review, /shouldBookTheBerthWhenItIsFree|isBerthFree|## To consider/);
});

test("should name each scale left out with the number of findings it left out on the scope line", () => {
  // given
  const settled = settledAtTheScales(SCALES_RUN);

  // when
  const scopeLine = formatScopeLine(scopeOf(settled));

  // then
  assert.equal(scopeLine, "**Scope** · filtered at the cost check · scales: application, module, class · left out: method 2, variable 0");
});

test("should record the findings left out per scale in the SARIF run properties", () => {
  // given
  const settled = settledAtTheScales(SCALES_RUN);

  // when
  const sarif = JSON.parse(buildSarifReport({ kept: settled.kept, considered: settled.considered, version: "0.0.0", scope: scopeOf(settled), changeKinds: NO_CHANGE_KINDS }));

  // then
  assert.deepEqual(sarif.runs[0].results.map(result => result.properties.scale), ["CLASS"]);
  assert.deepEqual(sarif.runs[0].properties.scope.leftOut, { METHOD: 2, VARIABLE: 0 });
});

test("should keep the findings of every scale when the run has no scale filter", () => {
  // given
  const everyScale = [];

  // when
  const settled = settledAtTheScales(everyScale);

  // then
  assert.deepEqual([settled.kept.length, settled.considered.length, settled.countLeftOutByScale()], [2, 1, null]);
});
