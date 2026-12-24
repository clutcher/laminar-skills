import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { markTheFindingsInTheChange } = await import(path.join(scripts, "review/merge/returns/PossibleFindings.mjs"));
const { ChangedLines } = await import(path.join(scripts, "code/inputs/change/ChangedLines.mjs"));
const { FilterStop, ReviewFilter } = await import(path.join(scripts, "review/prepare/selection/ReviewFilter.mjs"));
const { SHAPE_SHOWS } = await import(path.join(scripts, "code/inputs/shape/ShapeModel.mjs"));
const { buildSarifReport } = await import(path.join(scripts, "review/render/reports/SarifReport.mjs"));
const { buildScope } = await import(path.join(scripts, "review/render/sections/ScopeLine.mjs"));

const LENDING = "src/lending";

const theLendingFolder = { id: "U1", scale: "MODULE", path: LENDING, lines: null, changeKind: "BOUNDARY_CHANGED" };
const theLoanDesk = { id: "U2", scale: "CLASS", path: `${LENDING}/LoanDesk.kt`, lines: { from: 1, to: 9 }, changeKind: "BOUNDARY_CHANGED" };

const aFindingOn = (codeUnderReview, inChange) => ({
  codeUnderReviewId: codeUnderReview.id, check: "S5", confidence: "moderate", inChange,
  evidence: [{ file: codeUnderReview.path, line: 3 }],
  summary: "The lending folder holds the shelf labels beside the loans.",
});

test("should put every finding of a shape run in the change, also one the judge marked as existing code", () => {
  const findings = [aFindingOn(theLendingFolder, false), aFindingOn(theLoanDesk, undefined)];

  const marked = markTheFindingsInTheChange(findings, new ChangedLines({}), [theLendingFolder, theLoanDesk], undefined, { isAShapeRun: true });

  assert.deepEqual(marked.map(finding => finding.inChange), [true, true]);
});

test("should keep the mark of a review of code where no line changed", () => {
  const findings = [aFindingOn(theLoanDesk, false)];

  const marked = markTheFindingsInTheChange(findings, new ChangedLines({}), [theLoanDesk]);

  assert.deepEqual(marked.map(finding => finding.inChange), [false]);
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

const readTheScopeOfTheSarif = prepared => JSON.parse(buildSarifReport([], "0.0.0", buildScope(prepared, null, null))).runs[0].properties.scope;

const theShapeFilter = { judges: ["judge-simplicity-module", "judge-simplicity-class"], paths: [], scales: [] };

test("should mark the scope of the sarif of a shape run as a shape run", () => {
  const scope = readTheScopeOfTheSarif({ mode: "SHAPE", filter: theShapeFilter });

  assert.equal(scope.shapeRun, true);
});

test("should leave the shape run mark out of the scope of the sarif of a review of code", () => {
  const scope = readTheScopeOfTheSarif({ mode: "PATCH", filter: theShapeFilter });

  assert.equal("shapeRun" in scope, false);
});
