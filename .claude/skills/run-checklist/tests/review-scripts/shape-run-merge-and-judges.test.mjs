import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { markWhetherItIsInTheChange } = await import(path.join(scripts, "review/findings/marks/ChangeMark.mjs"));
const { ChangedLines } = await import(path.join(scripts, "code/inputs/change/ChangedLines.mjs"));
const { PublicChangeKinds } = await import(path.join(scripts, "code/inputs/change/PublicChangeKinds.mjs"));
const { FilterStop, ReviewFilter } = await import(path.join(scripts, "review/prepare/ReviewFilter.mjs"));
const { SHAPE_SHOWS } = await import(path.join(scripts, "code/inputs/shape/ShapeModel.mjs"));
const { buildSarifReport } = await import(path.join(scripts, "review/render/reports/SarifReport.mjs"));
const { createScope } = await import(path.join(scripts, "review/render/sections/ScopeLine.mjs"));

const LENDING = "src/lending";

const theLendingFolder = { scale: "module", isAModule: true, isCreatedInTheChange: false, path: LENDING, lines: null };
const theLoanDesk = { scale: "class", isAModule: false, isCreatedInTheChange: false, path: `${LENDING}/LoanDesk.kt`, lines: { from: 1, to: 9 } };

const aFindingOn = (code, inChange) => ({
  check: "S5", confidence: "moderate", inChange,
  evidence: [{ file: code.path, line: 3 }],
  summary: "The lending folder holds the shelf labels beside the loans.",
});

const markEach = (findings, isWhollyNew) => findings
  .map(({ code, finding }) => markWhetherItIsInTheChange(finding, code, { isWhollyNew, changedLines: new ChangedLines({}), publicChangeKinds: new PublicChangeKinds() }).inChange);

test("should put every finding of a shape run in the change, also one the judge marked as existing code", () => {
  const findings = [{ code: theLendingFolder, finding: aFindingOn(theLendingFolder, false) }, { code: theLoanDesk, finding: aFindingOn(theLoanDesk, undefined) }];

  assert.deepEqual(markEach(findings, true), [true, true]);
});

test("should keep the mark of a review of code where no line changed", () => {
  const findings = [{ code: theLoanDesk, finding: aFindingOn(theLoanDesk, false) }];

  assert.deepEqual(markEach(findings, false), [false]);
});

test("should allow the module, class, variable, performance and prevention judges on a shape of folders and classes", () => {
  const filter = ReviewFilter.createForAShapeRun({}, [SHAPE_SHOWS.FOLDERS, SHAPE_SHOWS.CLASSES]);

  assert.deepEqual(filter.judges, ["judge-simplicity-module", "judge-simplicity-module-inner-abstractions", "judge-simplicity-class", "judge-simplicity-class-inner-abstractions", "judge-simplicity-variable", "judge-performance-abstraction", "judge-correctness-prevention"]);
});

test("should allow the method judge and the decision judge where the shape holds a body", () => {
  assert.deepEqual(ReviewFilter.createForAShapeRun({}, [SHAPE_SHOWS.CLASSES, SHAPE_SHOWS.BODIES]).judges, ["judge-simplicity-class", "judge-simplicity-class-inner-abstractions", "judge-simplicity-variable", "judge-performance-abstraction", "judge-correctness-prevention", "judge-simplicity-method", "judge-simplicity-decision"]);
});

test("should keep the prevention judge where the caller names it on a shape of classes", () => {
  assert.deepEqual(ReviewFilter.createForAShapeRun({ judges: ["correctness-prevention"] }, [SHAPE_SHOWS.CLASSES]).judges, ["judge-correctness-prevention"]);
});

test("should stop where the caller names the prevention judge on a shape of folders only", () => {
  assert.throws(() => ReviewFilter.createForAShapeRun({ judges: ["correctness-prevention"] }, [SHAPE_SHOWS.FOLDERS]), FilterStop);
});

test("should keep the decision judge where the caller names it on a shape with a body", () => {
  assert.deepEqual(ReviewFilter.createForAShapeRun({ judges: ["simplicity-decision"] }, [SHAPE_SHOWS.CLASSES, SHAPE_SHOWS.BODIES]).judges, ["judge-simplicity-decision"]);
});

test("should stop where the caller names the decision judge on a shape with no body", () => {
  assert.throws(() => ReviewFilter.createForAShapeRun({ judges: ["simplicity-decision"] }, [SHAPE_SHOWS.FOLDERS, SHAPE_SHOWS.CLASSES]), FilterStop);
});

test("should narrow the allowed judges to the judges the caller names", () => {
  const filter = ReviewFilter.createForAShapeRun({ judges: ["simplicity-class"], scales: ["class"] }, [SHAPE_SHOWS.FOLDERS, SHAPE_SHOWS.CLASSES]);

  assert.deepEqual([filter.judges, filter.scales], [["judge-simplicity-class"], ["CLASS"]]);
});

test("should stop where the caller names a judge the shape does not allow", () => {
  assert.throws(() => ReviewFilter.createForAShapeRun({ judges: ["simplicity-method"] }, [SHAPE_SHOWS.FOLDERS, SHAPE_SHOWS.CLASSES]), FilterStop);
  assert.throws(() => ReviewFilter.createForAShapeRun({ judges: ["correctness-validate-at-the-boundary"] }, [SHAPE_SHOWS.CLASSES, SHAPE_SHOWS.BODIES]), FilterStop);
});

const NO_COST_PLAN = { costPlan: null, fullCostPlan: null, leftOutCountByScaleMap: null };

const readTheScopeOfTheSarif = runFacts => JSON.parse(buildSarifReport({ kept: [], version: "0.0.0", scope: createScope(runFacts, NO_COST_PLAN) })).runs[0].properties.scope;

const theShapeFilter = { judges: ["judge-simplicity-module", "judge-simplicity-class"], paths: [], scales: [] };

test("should mark the scope of the sarif of a shape run as a shape run", () => {
  const scope = readTheScopeOfTheSarif({ mode: "SHAPE", filter: theShapeFilter });

  assert.equal(scope.shapeRun, true);
});

test("should leave the shape run mark out of the scope of the sarif of a review of code", () => {
  const scope = readTheScopeOfTheSarif({ mode: "PATCH", filter: theShapeFilter });

  assert.equal("shapeRun" in scope, false);
});
