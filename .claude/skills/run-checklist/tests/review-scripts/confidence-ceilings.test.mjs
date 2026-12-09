import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { splitJudgeFindingsTheScriptSettled } = await import(path.join(scripts, "review/merge/filing/ScriptSettled.mjs"));
const { applyTheConfidenceCeilings } = await import(path.join(scripts, "review/merge/filing/ConfidenceCeilings.mjs"));

const CALLS = [
  { id: "U8", track: "DESIGN", relation: "in or out operation", side: "in" },
  { id: "U9", track: "DESIGN", relation: "in or out operation", side: "out" },
  { id: "U10", track: "DESIGN", relation: "core operation" },
];

const leakedDetailsOn = (codeUnderReviewId, confidence) => ({ codeUnderReviewId, check: "D3", confidence, summary: "The controller decides the deposit rule of a preorder." });

test("should lower a finding on an in adapter to low and on an out adapter to moderate", () => {
  // given
  const findings = [leakedDetailsOn("U8", "moderate"), leakedDetailsOn("U9", "high")];

  // when
  const capped = applyTheConfidenceCeilings(findings, CALLS);

  // then
  assert.deepEqual(capped.map(finding => finding.confidence), ["low", "moderate"]);
});

test("should keep a confidence already under the ceiling and every finding outside an adapter operation", () => {
  // given
  const findings = [leakedDetailsOn("U9", "low"), leakedDetailsOn("U10", "high")];

  // when
  const capped = applyTheConfidenceCeilings(findings, CALLS);

  // then
  assert.deepEqual(capped.map(finding => finding.confidence), ["low", "high"]);
});

const TWIN_FILE = "berths/src/main/java/com/example/berths/booking/BerthBooking.java";

const DECISION_CALLS = [
  { id: "U24", track: "DECISION", sameDecisionAt: [{ key: "BerthBooking", kind: "TWIN_MEMBERS", places: [{ path: TWIN_FILE, line: 5, text: "public record BerthBooking(" }] }] },
  { id: "U25", track: "DECISION", sameDecisionAt: [{ key: "isOverdue", kind: "NAME_STEMS", places: [{ path: "lending/RatePolicy.java", line: 143, text: "boolean isOverdue() {" }] }] },
];

const incompleteMentalModelOn = (codeUnderReviewId, places) => ({ codeUnderReviewId, check: "S1", confidence: "high", places, summary: "The same fact lives in 2 types." });

test("should keep the confidence of a repeated decision that rests on a near twin alone, because it is a question to consider", () => {
  // given
  const findings = [incompleteMentalModelOn("U24", [{ file: TWIN_FILE, lines: [5], sameDecision: true }])];

  // when
  const capped = applyTheConfidenceCeilings(findings, DECISION_CALLS);

  // then
  assert.deepEqual(capped.map(finding => finding.confidence), ["high"]);
});

test("should keep the confidence of a repeated decision found by another search", () => {
  // given
  const findings = [incompleteMentalModelOn("U25", [{ file: "lending/RatePolicy.java", lines: [143], sameDecision: true }])];

  // when
  const capped = applyTheConfidenceCeilings(findings, DECISION_CALLS);

  // then
  assert.deepEqual(capped.map(finding => finding.confidence), ["high"]);
});


const DOMAIN = "kennel/src/Boarding/App/Domain";

const SETTLED_CALLS = [
  { id: "R1", judgeType: "script", scale: "MODULE", path: "kennel/src/Boarding/App/Spi", slice: { sections: [{ section: "spiImplementedInsideApp", lines: ["kennel/src/Boarding/App/Spi/VaccinationRecords.php:7: interface VaccinationRecords", `${DOMAIN}/VaccinationRecordsInMemory.php:9: final class VaccinationRecordsInMemory implements VaccinationRecords`] }] } },
  { id: "U1", judgeType: "judge-simplicity-module", scale: "MODULE", path: DOMAIN },
];

const unnamedPartOn = (codeUnderReviewId, files) => ({ codeUnderReviewId, check: "S5", confidence: "moderate", evidence: files.map(file => ({ file })), summary: "The folder holds a part it does not name." });

test("should fold a module finding whose ground is a class the script already settled into the script finding", () => {
  // given
  const findings = [unnamedPartOn("U1", [`${DOMAIN}/VaccinationRecordsInMemory.php`, `${DOMAIN}/StayBookingService.php`])];

  // when
  const judged = splitJudgeFindingsTheScriptSettled(findings, SETTLED_CALLS);

  // then
  assert.deepEqual([judged.kept.length, judged.folded.length], [0, 1]);
});

test("should keep a module finding whose ground is a file the script did not settle", () => {
  // given
  const findings = [unnamedPartOn("U1", [`${DOMAIN}/StayBookingService.php`, `${DOMAIN}/VaccinationRecordsInMemory.php`])];

  // when
  const judged = splitJudgeFindingsTheScriptSettled(findings, SETTLED_CALLS);

  // then
  assert.deepEqual([judged.kept.length, judged.folded.length], [1, 0]);
});

const TEST_PLAN_CALLS = [{ id: "U30", track: "TEST_PLAN" }];

const testPlanItem = (check, fields = {}) => ({ codeUnderReviewId: "U30", check, confidence: "high", summary: "No test runs the berth booking from its endpoint.", ...fields });

test("should hold a needed integration test and a needed unit test at moderate", () => {
  // given
  const findings = [testPlanItem("CD4"), testPlanItem("CD5")];

  // when
  const capped = applyTheConfidenceCeilings(findings, TEST_PLAN_CALLS, { mode: "REPOSITORY" });

  // then
  assert.deepEqual(capped.map(finding => finding.confidence), ["moderate", "moderate"]);
});

test("should hold a needed test at low where the review reads a patch", () => {
  // given
  const findings = [testPlanItem("CD4", { confidence: "moderate" })];

  // when
  const capped = applyTheConfidenceCeilings(findings, TEST_PLAN_CALLS, { mode: "PATCH" });

  // then
  assert.deepEqual(capped.map(finding => finding.confidence), ["low"]);
});

test("should hold a unit test to remove at moderate only where no integration test line takes its branches", () => {
  // given
  const findings = [
    testPlanItem("CD6", { takenBy: [] }),
    testPlanItem("CD6", { takenBy: [{ file: "berths/src/test/java/BerthBookingIT.java", line: 31 }] }),
  ];

  // when
  const capped = applyTheConfidenceCeilings(findings, TEST_PLAN_CALLS, { mode: "REPOSITORY" });

  // then
  assert.deepEqual(capped.map(finding => finding.confidence), ["moderate", "high"]);
});

test("should hold a partial path test at moderate where it names no line where the test stops", () => {
  // given
  const enters = { file: "berths/src/test/java/BerthBookingIT.java", line: 22 };
  const findings = [testPlanItem("CD7", { entry: enters }), testPlanItem("CD7", { entry: enters, exit: { file: "berths/src/test/java/BerthBookingIT.java", line: 25 } })];

  // when
  const capped = applyTheConfidenceCeilings(findings, TEST_PLAN_CALLS, { mode: "REPOSITORY" });

  // then
  assert.deepEqual(capped.map(finding => finding.confidence), ["moderate", "high"]);
});

test("should hold every looped I/O finding at moderate because each hop is read from the text", () => {
  // given
  const findings = [{ codeUnderReviewId: "U31", check: "P1", confidence: "high", summary: "40 queries for 40 berths." }];

  // when
  const capped = applyTheConfidenceCeilings(findings, [{ id: "U31", track: "IO_PATHS" }]);

  // then
  assert.deepEqual(capped.map(finding => finding.confidence), ["moderate"]);
});

const BERTH_SERVICE = "berths/src/main/java/com/example/berths/BerthService.java";

const entryMethod = (name, from) => ({ displayName: `BerthController#${name}`, path: "berths/src/main/java/com/example/berths/BerthController.java", from, to: from + 6 });

const BOUNDARY_CALLS = [
  { id: "U32", track: "BOUNDARY", displayName: "BerthService#reserve", entryMethods: [entryMethod("reserve", 10), entryMethod("swap", 20), entryMethod("extend", 30)] },
  { id: "U33", track: "BOUNDARY", displayName: "BerthService#release", entryMethods: [entryMethod("release", 10)] },
];

const repeatedCheckOn = (codeUnderReviewId, entryBoundaryLines) => ({
  codeUnderReviewId, check: "CP6", confidence: "high", summary: "The berth length is checked again behind the endpoint.",
  evidence: [{ file: BERTH_SERVICE, lines: [44] }],
  alsoAt: entryBoundaryLines.map(line => ({ file: "berths/src/main/java/com/example/berths/BerthController.java", line, displayName: "BerthController" })),
});

test("should hold a finding that rests on every one of 3 entry methods at moderate and name the reach the search left out", () => {
  // given
  const findings = [repeatedCheckOn("U32", [12, 22, 33])];

  // when
  const capped = applyTheConfidenceCeilings(findings, BOUNDARY_CALLS);

  // then
  assert.equal(capped[0].confidence, "moderate");
  assert.equal(capped[0].whatWouldConfirm, "Other entry methods may reach `BerthService#reserve`, because the search kept at most 3 of them.");
});

test("should keep a boundary finding that names only some entry methods or sits under fewer than 3", () => {
  // given
  const findings = [repeatedCheckOn("U32", [12]), repeatedCheckOn("U33", [12])];

  // when
  const capped = applyTheConfidenceCeilings(findings, BOUNDARY_CALLS);

  // then
  assert.deepEqual(capped.map(finding => finding.confidence), ["high", "high"]);
});

const SCHEMA_FILE = "harbour-api/src/main/resources/graphql/berth.graphqls";

const entryBoundary = (line, sameNameOnOtherTypes, stopped) => ({ path: SCHEMA_FILE, line, to: line, sameNameOnOtherTypes, stopped });

const ENTRY_BOUNDARY_CALLS = [
  { id: "U34", track: "ENTRY_BOUNDARY", boundaries: [entryBoundary(9, ["Mooring"], []), entryBoundary(12, [], [])] },
  { id: "U35", track: "ENTRY_BOUNDARY", boundaries: [entryBoundary(9, [], ["read place limit in harbour-web"])] },
];

const decidedAgainOn = (codeUnderReviewId, line) => ({ codeUnderReviewId, check: "S1", confidence: "high", abstractionPlace: { file: SCHEMA_FILE, line }, evidence: [{ file: SCHEMA_FILE, lines: [line] }], summary: "The web app decides the berth class again." });

test("should hold an entry boundary finding at moderate where another type has a field of the same name", () => {
  // given
  const findings = [decidedAgainOn("U34", 9), decidedAgainOn("U34", 12)];

  // when
  const capped = applyTheConfidenceCeilings(findings, ENTRY_BOUNDARY_CALLS);

  // then
  assert.deepEqual(capped.map(finding => finding.confidence), ["moderate", "high"]);
});

test("should say that more callers may exist where the caller search stopped at a limit", () => {
  // given
  const findings = [{ ...decidedAgainOn("U35", 9), whatWouldConfirm: "Whether the web app reads the class." }];

  // when
  const capped = applyTheConfidenceCeilings(findings, ENTRY_BOUNDARY_CALLS);

  // then
  assert.equal(capped[0].confidence, "high");
  assert.equal(capped[0].whatWouldConfirm, "Whether the web app reads the class. More callers may exist, because the search stopped at the read place limit in harbour-web.");
});

const TARIFF_FILE = "harbour/fees/src/main/java/com/example/harbour/fees/TariffRules.java";
const DUES_FILE = "harbour/dues/src/main/java/com/example/harbour/dues/DueRules.java";
const WEB_FILE = "harbour-web/src/berths/berth-rules.ts";

const MODULE_CALLS = [{
  id: "U36", track: "DECISION", path: TARIFF_FILE, homeModule: { root: "harbour/fees" },
  sameDecisionAt: [{ key: "isOversized", kind: "NAME_STEMS", places: [
    { path: DUES_FILE, line: 14, text: "boolean isOversized(Berth berth) {", moduleRoot: "harbour/dues" },
    { path: TARIFF_FILE, line: 30, text: "boolean isLong(Berth berth) {", moduleRoot: "harbour/fees" },
    { path: WEB_FILE, line: 8, text: "export const isOversized = (berth) =>", moduleRoot: "" },
  ] }],
}];

const APPLICATION_ROOTS = ["harbour/pom.xml", "harbour-web/package.json"];

const decidedAt = places => ({ codeUnderReviewId: "U36", check: "S1", confidence: "high", summary: "The oversize rule lives in 2 places.", places: places.map(([file, line]) => ({ file, lines: [line], sameDecision: true })) });

test("should hold a repeated decision in another module at moderate and ask whether the 2 modules must agree", () => {
  // given
  const findings = [decidedAt([[DUES_FILE, 14]])];

  // when
  const capped = applyTheConfidenceCeilings(findings, MODULE_CALLS, { mode: "REPOSITORY", applicationRoots: APPLICATION_ROOTS });

  // then
  assert.equal(capped[0].confidence, "moderate");
  assert.equal(capped[0].whatWouldConfirm, "Must module `harbour/fees` and module `harbour/dues` give the same answer for the system to stay correct?");
});

test("should keep a repeated decision in the same module at its confidence", () => {
  // given
  const findings = [decidedAt([[TARIFF_FILE, 30]])];

  // when
  const capped = applyTheConfidenceCeilings(findings, MODULE_CALLS, { mode: "REPOSITORY", applicationRoots: APPLICATION_ROOTS });

  // then
  assert.deepEqual([capped[0].confidence, capped[0].whatWouldConfirm], ["high", undefined]);
});

test("should hold a repeated decision read from a patch at moderate and say the whole tree may hold more places", () => {
  // given
  const findings = [decidedAt([[TARIFF_FILE, 30]])];

  // when
  const capped = applyTheConfidenceCeilings(findings, MODULE_CALLS, { mode: "PATCH" });

  // then
  assert.equal(capped[0].confidence, "moderate");
  assert.equal(capped[0].whatWouldConfirm, "The places come from the patch alone, so the whole tree may hold more of them.");
});

const ESTIMATION_FILE = "yard/src/main/java/com/example/freightyard/slots/app/PickupEstimationService.java";
const QUOTE_FILE = "yard/src/main/java/com/example/freightyard/quotes/QuoteDrafting.java";
const CRATE_RULES_FILE = "yard/src/main/java/com/example/freightyard/quotes/CrateRules.java";

const KEY_CALLS = [{
  id: "U41", track: "DECISION", path: ESTIMATION_FILE, homeModule: { root: "yard/slots" },
  sameDecisionAt: [
    { key: "PickupRequest.requestKey", kind: "MATCHING_KEY", places: [
      { path: QUOTE_FILE, line: 29, text: "String requestKey = String.valueOf(shipmentsByKey.size());", role: "made", member: "requestKey", moduleRoot: "yard/quotes" },
      { path: ESTIMATION_FILE, line: 76, text: "estimates.add(new PickupEstimate(request.requestKey(), slot));", role: "carried", member: "requestKey", moduleRoot: "yard/slots" },
      { path: QUOTE_FILE, line: 35, text: "slotsByShipment.put(shipmentsByKey.get(estimate.requestKey()), estimate.slot());", role: "matched", member: "requestKey", moduleRoot: "yard/quotes" },
    ] },
    { key: "crateCount", kind: "NAME_STEMS", places: [
      { path: CRATE_RULES_FILE, line: 12, text: "boolean needsForklift(int crateCount) {", moduleRoot: "yard/quotes" },
    ] },
  ],
}];

const pickupDecidedAt = places => ({ codeUnderReviewId: "U41", check: "S1", confidence: "high", summary: "How an estimate finds its shipment lives in 3 places.", places: places.map(([file, line]) => ({ file, lines: [line], sameDecision: true })) });

test("should hold a matching key across modules at moderate and ask whether the input itself can serve as the key", () => {
  // given
  const findings = [pickupDecidedAt([[QUOTE_FILE, 29], [ESTIMATION_FILE, 76], [QUOTE_FILE, 35]])];

  // when
  const capped = applyTheConfidenceCeilings(findings, KEY_CALLS, { mode: "REPOSITORY", applicationRoots: ["yard/pom.xml"] });

  // then
  assert.equal(capped[0].confidence, "moderate");
  assert.equal(capped[0].whatWouldConfirm, "Can the input itself serve as the key, so no made-up key is needed?");
});

test("should keep asking whether the modules must agree where a copied rule in another module stands beside the matching key", () => {
  // given
  const findings = [pickupDecidedAt([[CRATE_RULES_FILE, 12]])];

  // when
  const capped = applyTheConfidenceCeilings(findings, KEY_CALLS, { mode: "REPOSITORY", applicationRoots: ["yard/pom.xml"] });

  // then
  assert.equal(capped[0].confidence, "moderate");
  assert.equal(capped[0].whatWouldConfirm, "Must module `yard/slots` and module `yard/quotes` give the same answer for the system to stay correct?");
});
