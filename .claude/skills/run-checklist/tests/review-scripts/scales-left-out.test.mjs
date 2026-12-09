import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { SettledFindings } = await import(path.join(scripts, "review/render/verdicts/SettledFindings.mjs"));
const { buildReaderReport } = await import(path.join(scripts, "review/render/reports/ReaderReport.mjs"));
const { buildSarifReport } = await import(path.join(scripts, "review/render/reports/SarifReport.mjs"));
const { buildScope, formatScopeLine } = await import(path.join(scripts, "review/render/sections/ScopeLine.mjs"));

const DOCK_SCHEDULE = "harbour/src/main/java/org/harbour/dock/DockSchedule.java";
const DOCK_SCHEDULE_TEST = "harbour/src/test/java/org/harbour/dock/DockScheduleTest.java";

const SCALES_RUN = ["APPLICATION", "MODULE", "CLASS"];

const classThatMispredicts = {
  check: "S2", file: DOCK_SCHEDULE, line: 9, displayName: "DockSchedule", scale: "CLASS",
  abstraction: { scale: "CLASS", name: "DockSchedule", displayName: "DockSchedule", enclosing: "" },
  summary: "The class books berths while its name promises a schedule to read.",
  confidence: "high", inChange: true,
};

const unitTestToRemove = {
  check: "CD6", file: DOCK_SCHEDULE_TEST, line: 21, displayName: "DockScheduleTest#shouldBookTheBerthWhenItIsFree", scale: "METHOD", isTest: true,
  abstraction: { scale: "METHOD", name: "shouldBookTheBerthWhenItIsFree", displayName: "DockScheduleTest#shouldBookTheBerthWhenItIsFree", enclosing: "DockScheduleTest" },
  summary: "The integration test of the berth booking already runs this path.",
  confidence: "high", inChange: true,
};

const methodQuestionToConsider = {
  check: "S1", file: DOCK_SCHEDULE, line: 30, displayName: "DockSchedule#isBerthFree", scale: "METHOD",
  abstraction: { scale: "METHOD", name: "isBerthFree", displayName: "DockSchedule#isBerthFree", enclosing: "DockSchedule" },
  summary: "The free berth rule lives in the schedule and in the harbour master service.",
  confidence: "high", consider: "Must both services always give the same answer, or is the copy kept on purpose?", inChange: true,
};

const groupsOf = (...findings) => findings.map((finding, order) => ({ id: `G${order + 1}`, file: finding.file, line: finding.line, displayName: finding.displayName, scale: finding.scale, inChange: finding.inChange, possibleFindings: [finding] }));

const settledAtTheScales = scales => new SettledFindings(groupsOf(classThatMispredicts, unitTestToRemove, methodQuestionToConsider), new Map(), [], [], scales);

const THE_WHOLE_PLAN_ABOVE_THE_THRESHOLD = { passesThreshold: true };

const scopeOf = settled => buildScope({ filter: { judges: [], paths: [], scales: SCALES_RUN } }, null, THE_WHOLE_PLAN_ABOVE_THE_THRESHOLD, settled.countLeftOutByScale());

test("should leave out the findings and the questions to consider at a scale the run did not ask for", () => {
  // given
  const settled = settledAtTheScales(SCALES_RUN);

  // when
  const review = buildReaderReport({ banner: "**Run**", changeSummary: "The change created class `DockSchedule`.", settled, covered: [] });

  // then
  assert.deepEqual(settled.kept.map(finding => finding.displayName), ["DockSchedule"]);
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
  const sarif = JSON.parse(buildSarifReport(settled.kept, "0.0.0", scopeOf(settled), null, settled.considered));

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
