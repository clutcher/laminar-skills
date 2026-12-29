import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createJudgedCode, createPlacesOfTheSameDecision, scripts } from "./judged-code-fixture.mjs";

const { limitTheConfidence } = await import(path.join(scripts, "review/findings/marks/ConfidenceLimits.mjs"));
const { IN_OUT_OPERATION } = await import(path.join(scripts, "enrichments/declarations/InOutOperation.mjs"));
const { PATH_FROM_THE_ENTRY_METHOD } = await import(path.join(scripts, "enrichments/declarations/BoundaryPath.mjs"));
const { ENTRY_BOUNDARY } = await import(path.join(scripts, "enrichments/declarations/EntryBoundary.mjs"));

const NO_RUN = Object.freeze({ mode: "REPOSITORY", applicationRoots: [] });

const LEAKED_DETAILS_JUDGE = "judge-design-leaked-details";

const createLeakedDetail = confidence => ({ check: "D3", confidence, summary: "The controller decides the deposit rule of a preorder." });

const createInOutOperation = side => createJudgedCode({
  judgeType: LEAKED_DETAILS_JUDGE, scale: "method", name: "reserve", enclosing: "PreorderController", enrichment: "inOutOperation", checkIds: ["D3"],
  enrichments: [[IN_OUT_OPERATION, [{ role: "side", value: side, text: "a head line" }]]],
});

for (const { side, given, limited } of [{ side: "in", given: "moderate", limited: "low" }, { side: "out", given: "high", limited: "moderate" }, { side: "out", given: "low", limited: "low" }]) {
  test(`should give ${limited} to a ${given} finding on an operation of the ${side} side`, () => {
    // when
    const finding = limitTheConfidence(createLeakedDetail(given), createInOutOperation(side), NO_RUN);

    // then
    assert.equal(finding.confidence, limited);
  });
}

test("should keep the confidence of a finding on a core operation", () => {
  // given
  const coreOperation = createJudgedCode({ judgeType: LEAKED_DETAILS_JUDGE, enrichment: "coreOperation", checkIds: ["D3"] });

  // when
  const finding = limitTheConfidence(createLeakedDetail("high"), coreOperation, NO_RUN);

  // then
  assert.equal(finding.confidence, "high");
});

const TEST_PLAN = createJudgedCode({ judgeType: "judge-correctness-test-plan", scale: "system", name: "berths", checkIds: ["CD4", "CD5", "CD6", "CD7"] });

const ENTRY_LINE = { file: "berths/src/test/java/BerthBookingIT.java", line: 22 };

for (const { words, finding, mode = "REPOSITORY", limited } of [
  { words: "a needed integration test", finding: { check: "CD4" }, limited: "moderate" },
  { words: "a needed unit test", finding: { check: "CD5" }, limited: "moderate" },
  { words: "a needed test of a patch", finding: { check: "CD4" }, mode: "PATCH", limited: "low" },
  { words: "a unit test to remove that no integration test line stands for", finding: { check: "CD6", takenBy: [] }, limited: "moderate" },
  { words: "a unit test to remove whose branches an integration test takes", finding: { check: "CD6", takenBy: [ENTRY_LINE] }, limited: "high" },
  { words: "a partial path test with no line where the test stops", finding: { check: "CD7", entry: ENTRY_LINE }, limited: "moderate" },
  { words: "a partial path test with both ends", finding: { check: "CD7", entry: ENTRY_LINE, exit: { ...ENTRY_LINE, line: 25 } }, limited: "high" },
]) {
  test(`should hold ${words} at ${limited}`, () => {
    // when
    const limitedFinding = limitTheConfidence({ confidence: "high", ...finding }, TEST_PLAN, { ...NO_RUN, mode });

    // then
    assert.equal(limitedFinding.confidence, limited);
  });
}

test("should hold every looped I/O finding at moderate because each hop is read from the text", () => {
  // given
  const endMethod = createJudgedCode({ judgeType: "judge-performance-io-paths", scale: "method", name: "findBerth", enclosing: "BerthStorage", checkIds: ["P1"] });

  // when
  const finding = limitTheConfidence({ check: "P1", confidence: "high" }, endMethod, NO_RUN);

  // then
  assert.equal(finding.confidence, "moderate");
});

const CONTROLLER = "berths/src/main/java/com/example/berths/BerthController.java";

const createServiceBehindTheEntries = entryLines => createJudgedCode({
  judgeType: "judge-correctness-validate-at-the-boundary", scale: "method", name: "reserve", enclosing: "BerthService", checkIds: ["CP6"],
  enrichments: [[PATH_FROM_THE_ENTRY_METHOD, entryLines.map(line => ({ role: "entryMethod", name: `BerthController#entry${line}`, place: { source: CONTROLLER, fromLine: line, toLine: line + 6 } }))]],
});

const createRepeatedCheckAt = lines => ({ check: "CP6", confidence: "high", evidence: [{ file: "berths/BerthService.java", lines: [44] }], alsoAt: lines.map(line => ({ file: CONTROLLER, line })) });

test("should hold a finding that rests on each of 3 entry methods at moderate and say that the search may have left some out", () => {
  // when
  const finding = limitTheConfidence(createRepeatedCheckAt([12, 22, 33]), createServiceBehindTheEntries([10, 20, 30]), NO_RUN);

  // then
  assert.equal(finding.confidence, "moderate");
  assert.equal(finding.whatWouldConfirm, "Other entry methods may reach `BerthService#reserve`, because the search kept at most 3 of them.");
});

for (const { words, entryLines } of [{ words: "names 1 of 3 entry methods", entryLines: [10, 20, 30] }, { words: "stands behind 1 entry method", entryLines: [10] }]) {
  test(`should keep the confidence of a boundary finding that ${words}`, () => {
    // when
    const finding = limitTheConfidence(createRepeatedCheckAt([12]), createServiceBehindTheEntries(entryLines), NO_RUN);

    // then
    assert.equal(finding.confidence, "high");
  });
}

const SCHEMA_FILE = "harbour-api/src/main/resources/graphql/berth.graphqls";

const createSchemaField = furtherItems => createJudgedCode({
  judgeType: "judge-design-entry-boundary", scale: "variable", name: "berthClass", enclosing: "Berth", file: SCHEMA_FILE, from: 9, to: 9,
  enrichments: [[ENTRY_BOUNDARY, [
    { role: "application", name: "harbour-api" },
    { role: "enclosingType", name: "Berth", place: { source: SCHEMA_FILE, fromLine: 3, toLine: 14 }, items: [{ role: "displayName", name: "Berth" }] },
    ...furtherItems,
  ]]],
});

const createDecisionOfTheWebApp = fields => ({ check: "S1", confidence: "high", abstractionPlace: { file: SCHEMA_FILE, line: 9 }, evidence: [{ file: SCHEMA_FILE, lines: [9] }], ...fields });

test("should hold an entry boundary finding at moderate where another type has a field of the same name", () => {
  // when
  const finding = limitTheConfidence(createDecisionOfTheWebApp(), createSchemaField([{ role: "typeWithTheSameName", name: "Mooring" }]), NO_RUN);

  // then
  assert.equal(finding.confidence, "moderate");
});

test("should hold an entry boundary finding by the limits of every judged boundary when the finding names none of them", () => {
  // given
  const callerLine = { file: "harbour-web/src/berth/BerthCard.tsx", line: 14 };
  const finding = createDecisionOfTheWebApp({ abstractionPlace: callerLine, evidence: [{ file: callerLine.file, lines: [callerLine.line] }] });

  // when
  const limitedFinding = limitTheConfidence(finding, createSchemaField([{ role: "typeWithTheSameName", name: "Mooring" }]), NO_RUN);

  // then
  assert.equal(limitedFinding.confidence, "moderate");
});

test("should stop when a finding has a confidence that is none of the 3", () => {
  // when
  const limitTheFinding = () => limitTheConfidence(createLeakedDetail("certain"), createInOutOperation("in"), NO_RUN);

  // then
  assert.throws(limitTheFinding, /the confidence "certain" is none of high, moderate, low/);
});

test("should say that more callers may exist where the caller search stopped at a limit", () => {
  // given
  const field = createSchemaField([{ role: "leftOut", name: "places", text: "read place limit in harbour-web" }]);

  // when
  const finding = limitTheConfidence(createDecisionOfTheWebApp({ whatWouldConfirm: "Whether the web app reads the class." }), field, NO_RUN);

  // then
  assert.equal(finding.confidence, "high");
  assert.equal(finding.whatWouldConfirm, "Whether the web app reads the class. More callers may exist, because the search stopped at the read place limit in harbour-web.");
});

const DECISION_JUDGE = "judge-simplicity-decision";

const TARIFF_FILE = "harbour/fees/src/main/java/com/example/harbour/fees/TariffRules.java";
const DUES_FILE = "harbour/dues/src/main/java/com/example/harbour/dues/DueRules.java";
const WEB_FILE = "harbour-web/src/berths/berth-rules.ts";

const TARIFF_RULE = createJudgedCode({
  judgeType: DECISION_JUDGE, name: "TariffRules", file: TARIFF_FILE,
  enrichments: [createPlacesOfTheSameDecision([{
    kind: "NAME_STEMS",
    name: "isOversized",
    places: [{ file: DUES_FILE, line: 14, moduleRoot: "harbour/dues" }, { file: TARIFF_FILE, line: 30, moduleRoot: "harbour/fees" }, { file: WEB_FILE, line: 8 }],
  }], { moduleRoot: "harbour/fees" })],
});

const HARBOUR = Object.freeze({ mode: "REPOSITORY", applicationRoots: ["harbour/pom.xml", "harbour-web/package.json"] });

const createRepeatedDecisionAt = places => ({ check: "S1", confidence: "high", places: places.map(([file, line]) => ({ file, lines: [line], sameDecision: true })) });

test("should hold a repeated decision in another module at moderate and ask whether the 2 modules must agree", () => {
  // when
  const finding = limitTheConfidence(createRepeatedDecisionAt([[DUES_FILE, 14]]), TARIFF_RULE, HARBOUR);

  // then
  assert.equal(finding.confidence, "moderate");
  assert.equal(finding.whatWouldConfirm, "Must module `harbour/fees` and module `harbour/dues` give the same answer for the system to stay correct?");
});

test("should keep the confidence of a repeated decision in the same module", () => {
  // when
  const finding = limitTheConfidence(createRepeatedDecisionAt([[TARIFF_FILE, 30]]), TARIFF_RULE, HARBOUR);

  // then
  assert.deepEqual([finding.confidence, finding.whatWouldConfirm], ["high", undefined]);
});

test("should hold a repeated decision read from a patch at moderate and say that the whole tree may hold more places", () => {
  // when
  const finding = limitTheConfidence(createRepeatedDecisionAt([[TARIFF_FILE, 30]]), TARIFF_RULE, { ...HARBOUR, mode: "PATCH" });

  // then
  assert.equal(finding.confidence, "moderate");
  assert.equal(finding.whatWouldConfirm, "The places come from the patch alone, so the whole tree may hold more of them.");
});

const ESTIMATION_FILE = "yard/src/main/java/com/example/freightyard/slots/app/PickupEstimationService.java";
const QUOTE_FILE = "yard/src/main/java/com/example/freightyard/quotes/QuoteDrafting.java";
const CRATE_RULES_FILE = "yard/src/main/java/com/example/freightyard/quotes/CrateRules.java";

const PICKUP_ESTIMATION = createJudgedCode({
  judgeType: DECISION_JUDGE, name: "PickupEstimationService", file: ESTIMATION_FILE,
  enrichments: [createPlacesOfTheSameDecision([
    { kind: "MATCHING_KEY", name: "PickupRequest.requestKey", places: [
      { file: QUOTE_FILE, line: 29, usedAs: "made", moduleRoot: "yard/quotes" },
      { file: ESTIMATION_FILE, line: 76, usedAs: "carried", moduleRoot: "yard/slots" },
      { file: QUOTE_FILE, line: 35, usedAs: "matched", moduleRoot: "yard/quotes" },
    ] },
    { kind: "NAME_STEMS", name: "crateCount", places: [{ file: CRATE_RULES_FILE, line: 12, moduleRoot: "yard/quotes" }] },
  ], { moduleRoot: "yard/slots" })],
});

const YARD = Object.freeze({ mode: "REPOSITORY", applicationRoots: ["yard/pom.xml"] });

test("should hold a matching key across modules at moderate and ask whether the input itself can serve as the key", () => {
  // when
  const finding = limitTheConfidence(createRepeatedDecisionAt([[QUOTE_FILE, 29], [ESTIMATION_FILE, 76], [QUOTE_FILE, 35]]), PICKUP_ESTIMATION, YARD);

  // then
  assert.equal(finding.confidence, "moderate");
  assert.equal(finding.whatWouldConfirm, "Can the input itself serve as the key, so no made-up key is needed?");
});

test("should keep asking whether the modules must agree where a copied rule in another module stands beside the matching key", () => {
  // when
  const finding = limitTheConfidence(createRepeatedDecisionAt([[CRATE_RULES_FILE, 12]]), PICKUP_ESTIMATION, YARD);

  // then
  assert.equal(finding.confidence, "moderate");
  assert.equal(finding.whatWouldConfirm, "Must module `yard/slots` and module `yard/quotes` give the same answer for the system to stay correct?");
});
