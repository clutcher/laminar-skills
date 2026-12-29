import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import {
  EVALS_FOLDER,
  createCite,
  createFinding,
  createResult,
  writeTheDocumentCase,
  writeTheRunFolder,
} from "./documentCaseFixture.mjs";
import { createAbstraction, createPlace } from "./abstractionsFixture.mjs";

const { LineVerdict, formatTheGradeLine, gradeTheResults } = await import(path.join(EVALS_FOLDER, "grade-document.mjs"));

const LATE_RETURN_ID = "design:/late-return";

const LATE_FEE_DECISION_ID = "design:/late-return/a-late-bike-costs-2-euros-a-day";

const HELMET_DECISION_ID = "design:/late-return/a-lost-helmet-costs-20-euros";

const PAYMENT_DECISION_ID = "design:/counter/the-counter-takes-3-euros-for-a-late-day";

const LATE_FEE_LINE = 5;

const PAYMENT_LINE = 6;

const HELMET_LINE = 8;

const PARTS_LINE = 10;

const createStated = (id, line, overrides) => createAbstraction({ id, name: id, namePlace: createPlace(line), places: [createPlace(line)], ...overrides });

const createDecision = (id, line, enclosingAbstractionId) => createStated(id, line, { enclosingAbstractionId, decision: { text: id, place: createPlace(line) } });

const createRentalAbstractions = () => [
  createStated(LATE_RETURN_ID, LATE_FEE_LINE, { places: [createPlace(LATE_FEE_LINE), createPlace(HELMET_LINE)] }),
  createDecision(LATE_FEE_DECISION_ID, LATE_FEE_LINE, LATE_RETURN_ID),
  createDecision(HELMET_DECISION_ID, HELMET_LINE, LATE_RETURN_ID),
  createStated("design:/counter", PAYMENT_LINE),
  createDecision(PAYMENT_DECISION_ID, PAYMENT_LINE, "design:/counter"),
];

const createLineText = ({ label, ids, check = "Incomplete Mental Model", lines, details }) => [
  `### ${label}. ${ids.map(id => `\`${id}\``).join(", ")}`,
  "",
  `- Check: ${check}`,
  `- Name: ${ids.map(id => `\`${id}\``).join(", ")}`,
  "- Section: `Rules`",
  `- Lines: ${lines}`,
  ...(details === undefined ? [] : [`- Details: ${details.map(id => `\`${id}\``).join(", ")}`]),
  "",
].join("\n");

const createCaseText = ({ expected = [], forbidden = [] }) => ["## Expected", "", ...expected, "## Must not appear", "", ...forbidden].join("\n");

function gradeTheRental(caseLines, { findings = [], results = findings.map(createResultOfTheFinding), abstractions = createRentalAbstractions() } = {}) {
  const caseDir = writeTheDocumentCase({ expectedText: createCaseText(caseLines), heldOutText: "" });
  return gradeTheResults(caseDir, writeTheRunFolder({ results, findings, abstractions }));
}

const createResultOfTheFinding = ({ target: { ids: [abstractionId] }, checkId, failure }) => createResult({ abstractionId, checkId, failure });

const createDecisionFinding = overrides => createFinding({ checkId: "IM/decisionInSeveralPlaces", failure: "Incomplete Mental Model", ...overrides });

const createConflict = (abstractionId, otherId) => createDecisionFinding({ abstractionId, cites: [createCite(abstractionId, "decision")], joinedAbstractionIds: [otherId] });

const createLateFeeLine = () => createLineText({ label: "E1", ids: [LATE_RETURN_ID, "document:/rules/counter"], lines: `${LATE_FEE_LINE}, ${PAYMENT_LINE}` });

const readVerdicts = graded => graded.grades.map(grade => grade.verdict);

test("shouldKeepTheLineWhenTheFindingStandsOnTheDecisionsThatTheNamedAbstractionsHold", () => {
  const graded = gradeTheRental({ expected: [createLateFeeLine()] }, { findings: [createConflict(LATE_FEE_DECISION_ID, PAYMENT_DECISION_ID)] });

  assert.deepEqual(readVerdicts(graded), [LineVerdict.KEPT]);
  assert.match(formatTheGradeLine(graded.grades[0]), /the pair is fail and /);
  assert.deepEqual(graded.unlistedFindings, []);
});

test("shouldMissTheLineWhenTheRunHoldsNoFindingOnIt", () => {
  const graded = gradeTheRental({ expected: [createLateFeeLine()] });

  assert.deepEqual(readVerdicts(graded), [LineVerdict.MISSED]);
});

test("shouldMissTheLineAndListTheFindingWhenItStandsOnAnotherDecisionOfTheSameHolder", () => {
  const graded = gradeTheRental({ expected: [createLateFeeLine()] }, { findings: [createConflict(HELMET_DECISION_ID, PAYMENT_DECISION_ID)] });
  const gradedOnOneName = gradeTheRental({ expected: [createLineText({ label: "E1", ids: [LATE_RETURN_ID], lines: LATE_FEE_LINE })] }, { findings: [createDecisionFinding({ abstractionId: HELMET_DECISION_ID })] });

  assert.deepEqual(readVerdicts(graded), [LineVerdict.MISSED]);
  assert.deepEqual(readVerdicts(gradedOnOneName), [LineVerdict.MISSED]);
  assert.equal(gradedOnOneName.unlistedFindings.length, 1);
});

test("shouldBreakTheForbiddenLineWhenTheDecisionThatItsAbstractionHoldsFails", () => {
  const graded = gradeTheRental({ forbidden: [createLineText({ label: "F1", ids: [LATE_RETURN_ID], lines: LATE_FEE_LINE })] }, { findings: [createDecisionFinding({ abstractionId: LATE_FEE_DECISION_ID })] });

  assert.deepEqual(readVerdicts(graded), [LineVerdict.HIT]);
  assert.deepEqual(graded.unlistedFindings, []);
});

test("shouldNotMeanTheDecisionsOfAnAbstractionForAnotherFailure", () => {
  const graded = gradeTheRental(
    { expected: [createLineText({ label: "E1", ids: [LATE_RETURN_ID], check: "Prediction Failure", lines: LATE_FEE_LINE })] },
    { findings: [createFinding({ abstractionId: LATE_FEE_DECISION_ID })] },
  );

  assert.deepEqual(readVerdicts(graded), [LineVerdict.MISSED]);
});

test("shouldFindTheAbstractionOfAnotherEnclosingPathOnlyOnTheLinesOfTheCaseLine", () => {
  const nameTheCounter = lines => ({ expected: [createLineText({ label: "E1", ids: ["design:/shop/counter"], check: "Prediction Failure", lines })] });
  const run = { findings: [createFinding({ abstractionId: "design:/counter" })] };

  assert.deepEqual(readVerdicts(gradeTheRental(nameTheCounter(PAYMENT_LINE), run)), [LineVerdict.KEPT]);
  assert.deepEqual(readVerdicts(gradeTheRental(nameTheCounter(HELMET_LINE), run)), [LineVerdict.MISSED]);
});

const createListedPartsRun = detailIds => {
  const partIds = ["design:/bike/lock", "design:/bike/key", "design:/bike/bell"];
  const cites = detailIds.map(detailId => createCite(detailId, "innerAbstractions"));
  return {
    abstractions: [
      createStated("document:/rules/rental-bike", PARTS_LINE),
      createStated("design:/bike", PARTS_LINE, { enclosingAbstractionId: "document:/rules/rental-bike" }),
      ...partIds.map(id => createStated(id, PARTS_LINE, { enclosingAbstractionId: "design:/bike" })),
    ],
    results: [createResult({ abstractionId: "design:/bike", checkId: "UP/detailsAmongParts", failure: "Unnamed Part Failure", cites })],
    findings: [createFinding({ abstractionId: "design:/bike", checkId: "UP/detailsAmongParts", failure: "Unnamed Part Failure", cites })],
  };
};

const createPartsLine = () => ({ expected: [createLineText({ label: "E1", ids: ["document:/rules/rental-bike"], check: "Unnamed Part Failure", lines: PARTS_LINE, details: ["design:/key"] })] });

test("shouldKeepTheLineOfAPartWhenTheOneInnerAbstractionOfTheNamedOneHoldsTheDetails", () => {
  const graded = gradeTheRental(createPartsLine(), createListedPartsRun(["design:/bike/key"]));
  const gradedOnOtherDetails = gradeTheRental(createPartsLine(), createListedPartsRun(["design:/bike/bell"]));

  assert.deepEqual(readVerdicts(graded), [LineVerdict.KEPT]);
  assert.deepEqual(readVerdicts(gradedOnOtherDetails), [LineVerdict.WRONG_DETAILS]);
});

const createEndpointRun = partName => {
  const fieldIds = ["paidon", "cardbrand", "bill"];
  const endpointId = "design:/get-receipt";
  const bodyId = `${endpointId}/${partName}`;
  const partIds = fieldIds.map(name => `${bodyId}/${name}`);
  const cites = [createCite(`${bodyId}/cardbrand`, "innerAbstractions")];
  const finding = { abstractionId: bodyId, checkId: "UP/detailsAmongParts", failure: "Unnamed Part Failure", cites };
  return {
    abstractions: [
      createStated(endpointId, PARTS_LINE, { body: { hasTheListOfATemplate: true } }),
      createStated(`${endpointId}/number`, PARTS_LINE, { enclosingAbstractionId: endpointId }),
      createStated(bodyId, PARTS_LINE, { enclosingAbstractionId: endpointId }),
      ...partIds.map(id => createStated(id, PARTS_LINE, { enclosingAbstractionId: bodyId })),
    ],
    results: [createResult(finding)],
    findings: [createFinding(finding)],
  };
};

test("shouldKeepTheLineOfAnEndpointWhenItsBodyStandsUnderAStatusBesideAPathParameter", () => {
  const line = createLineText({ label: "E1", ids: ["design:/get-receipt"], check: "Unnamed Part Failure", lines: PARTS_LINE, details: ["design:/get-receipt/cardbrand"] });

  const graded = gradeTheRental({ expected: [line] }, createEndpointRun("200"));

  assert.deepEqual(readVerdicts(graded), [LineVerdict.KEPT]);
});

const createPlaceCite = (abstractionId, line) => createCite(abstractionId, "statements", line);

const createLeakFinding = (abstractionId, line) => createFinding({ abstractionId, checkId: "LD/ruleInTheWrongPart", failure: "Leaked Details", cites: [createPlaceCite(abstractionId, line)] });

const createLeakRun = finding => ({
  findings: [finding],
  results: [createResult({ abstractionId: finding.reportedAt.recordId, checkId: finding.checkId, failure: finding.failure, cites: finding.citations })],
});

test("shouldMissTheLineWhenTheFindingOfThatLineStandsOnAnotherAbstraction", () => {
  const expected = [createLineText({ label: "E1", ids: [LATE_FEE_DECISION_ID], check: "Leaked Details", lines: LATE_FEE_LINE })];

  const gradedOnAnother = gradeTheRental({ expected }, createLeakRun(createLeakFinding(PAYMENT_DECISION_ID, LATE_FEE_LINE)));
  const gradedOnTheNamedOne = gradeTheRental({ expected }, createLeakRun(createLeakFinding(LATE_FEE_DECISION_ID, LATE_FEE_LINE)));

  assert.deepEqual(readVerdicts(gradedOnAnother), [LineVerdict.MISSED]);
  assert.equal(gradedOnAnother.unlistedFindings.length, 1);
  assert.deepEqual(readVerdicts(gradedOnTheNamedOne), [LineVerdict.KEPT]);
});

test("shouldFindTheLineByItsPlaceWhenTheRunHoldsNoAbstractionOfItsId", () => {
  const expected = [createLineText({ label: "E1", ids: ["design:/price-job"], check: "Leaked Details", lines: LATE_FEE_LINE })];

  const graded = gradeTheRental({ expected }, createLeakRun(createLeakFinding(LATE_FEE_DECISION_ID, LATE_FEE_LINE)));

  assert.deepEqual(readVerdicts(graded), [LineVerdict.KEPT]);
});

test("shouldLeaveTheForbiddenRowClearWhenTheFindingCitesAnotherRowOfTheSameAbstraction", () => {
  const forbidden = [createLineText({ label: "F1", ids: [LATE_RETURN_ID], check: "Leaked Details", lines: HELMET_LINE })];

  const graded = gradeTheRental({ forbidden }, createLeakRun(createLeakFinding(LATE_RETURN_ID, LATE_FEE_LINE)));

  assert.deepEqual(readVerdicts(graded), [LineVerdict.CLEAR]);
});

test("shouldKeepTheFailFastLineWhenTheFindingStandsOnTheHeadingAboveItsLines", () => {
  const headingId = "document:/rules";
  const heading = createStated(headingId, LATE_FEE_LINE - 1, { naming: { namesTheSubject: true } });
  const finding = createFinding({ abstractionId: headingId, checkId: "FF/failureToldAsSuccess", failure: "Fail Fast", cites: [createPlaceCite(headingId, HELMET_LINE)] });

  const graded = gradeTheRental({ expected: [createLineText({ label: "E1", ids: [LATE_RETURN_ID], check: "Fail Fast", lines: HELMET_LINE })] }, { ...createLeakRun(finding), abstractions: [heading, ...createRentalAbstractions()] });

  assert.deepEqual(readVerdicts(graded), [LineVerdict.KEPT]);
});
