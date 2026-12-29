import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { buildSarifReport } = await import(path.join(scripts, "review/render/reports/SarifReport.mjs"));

const NO_CHANGE_KINDS = Object.freeze({ readKindOfTheFinding: () => "unchanged", readKindAtThePlace: () => "unchanged" });

const LIBRARY_LOANS = "library/src/main/java/org/town/library/LoanDesk.java";

const lateFeeFinding = {
  checkId: "S2",
  shownName: "LoanDesk#chargeLateFee",
  file: LIBRARY_LOANS,
  line: 14,
  scale: "method",
  summary: "The name predicts a charge, but the body only computes the fee.",
  confidence: "high",
  inChange: true,
};

const readTheResultProperties = finding => JSON.parse(buildSarifReport({ kept: [finding], version: "0.0.0", changeKinds: NO_CHANGE_KINDS })).runs[0].results[0].properties;

test("should write the scale of the finding into the SARIF result when the finding names its scale", () => {
  // given
  const finding = lateFeeFinding;

  // when
  const properties = readTheResultProperties(finding);

  // then
  assert.equal(properties.scale, "METHOD");
});

test("should stop the render and name the check and the abstraction when a finding has no scale", () => {
  // given
  const finding = { ...lateFeeFinding, scale: undefined };

  // when
  const render = () => buildSarifReport({ kept: [finding], version: "0.0.0", changeKinds: NO_CHANGE_KINDS });

  // then
  assert.throws(render, { message: "the finding of the check S2 on LoanDesk#chargeLateFee has no scale" });
});
