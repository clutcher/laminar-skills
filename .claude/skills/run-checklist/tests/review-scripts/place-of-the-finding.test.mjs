import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createJudgedCode, scripts } from "./judged-code-fixture.mjs";

const { placeByWhatWasJudged } = await import(path.join(scripts, "review/findings/marks/PlaceOfTheFinding.mjs"));
const { ChangedLines } = await import(path.join(scripts, "code/inputs/change/ChangedLines.mjs"));
const { CORE_OPERATION } = await import(path.join(scripts, "enrichments/declarations/CoreOperation.mjs"));
const { REBUILT_VALUE } = await import(path.join(scripts, "enrichments/declarations/RebuiltValue.mjs"));
const { ENTRY_BOUNDARY } = await import(path.join(scripts, "enrichments/declarations/EntryBoundary.mjs"));

const API_FILE = "harbour/src/main/java/com/example/harbour/app/api/BerthAllocation.java";
const SERVICE = "harbour/src/main/java/com/example/harbour/app/services/BerthAllocationService.java";
const CONTROLLER = "harbour/src/main/java/com/example/harbour/in/rest/BerthController.java";
const SCHEMA = "harbour-api/src/main/resources/graphql/berth.graphqls";
const BERTH_CARD = "harbour-web/src/berth/BerthCard.tsx";

const NO_CHANGE = new ChangedLines({});

const createPlace = (source, fromLine, toLine = fromLine) => ({ source, fromLine, toLine });

const createFinding = fields => ({ confidence: "moderate", summary: "The berth allocation takes its own results back.", ...fields });

test("should land a leaked details finding on the port and name the implementation beside the neighbour that the judge named", () => {
  // given
  const port = createJudgedCode({
    judgeType: "judge-design-leaked-details", name: "BerthAllocation", file: API_FILE, from: 6, to: 9, enrichment: "coreOperation",
    enrichments: [[CORE_OPERATION, [
      { role: "type", recordId: "A1", place: createPlace(API_FILE, 6, 9) },
      { role: "core", place: { source: "harbour/src/main/java/com/example/harbour/app" } },
      { role: "implementation", name: "BerthAllocationService", place: createPlace(SERVICE, 14, 40) },
    ]]],
  });
  const neighbour = { file: "harbour/src/main/java/com/example/harbour/app/api/BerthOverview.java", line: 6, shownName: "BerthOverview" };

  // when
  const placed = placeByWhatWasJudged(createFinding({ check: "D3", abstractionPlace: { file: SERVICE, line: 20 }, alsoAt: [neighbour] }), port, NO_CHANGE);

  // then
  assert.deepEqual(placed.abstractionPlace, { file: API_FILE, line: 6 });
  assert.deepEqual(placed.alsoAt, [neighbour, { file: SERVICE, line: 14, shownName: "BerthAllocationService" }]);
});

test("should name the type of the value beside a leaked details finding when a method builds the value again", () => {
  // given
  const BERTH_PERIOD = "harbour/src/main/java/com/example/harbour/app/BerthPeriod.java";
  const method = createJudgedCode({
    judgeType: "judge-design-leaked-details", scale: "method", name: "allocate", enclosing: "BerthController", file: CONTROLLER, from: 24, to: 31, enrichment: "rebuiltValue", otherTargetIds: ["A2"],
    enrichments: [[REBUILT_VALUE, [
      { role: "parameterType", name: "BerthPeriod" },
      { role: "valueType", name: "BerthPeriod", place: createPlace(BERTH_PERIOD, 5, 18) },
    ]]],
  });

  // when
  const placed = placeByWhatWasJudged(createFinding({ check: "D3", abstractionPlace: { file: CONTROLLER, line: 26 } }), method, NO_CHANGE);

  // then
  assert.deepEqual(placed.alsoAt, [{ file: BERTH_PERIOD, line: 5, shownName: "BerthPeriod" }]);
});

test("should keep the place that the judge named on an over-extraction finding", () => {
  // given
  const chain = createJudgedCode({ judgeType: "judge-design-over-extraction", scale: "method", name: "allocate", enclosing: "BerthController", file: CONTROLLER, from: 24, to: 31, enrichment: "chainGroup" });

  // when
  const placed = placeByWhatWasJudged(createFinding({ check: "D1", abstractionPlace: { file: CONTROLLER, line: 20 } }), chain, NO_CHANGE);

  // then
  assert.deepEqual(placed.abstractionPlace, { file: CONTROLLER, line: 20 });
});

const createSchemaField = readLines => createJudgedCode({
  judgeType: "judge-design-entry-boundary", scale: "variable", name: "berthClass", enclosing: "Berth", file: SCHEMA, from: 9, to: 9,
  enrichments: [[ENTRY_BOUNDARY, [
    { role: "application", name: "harbour-api" },
    { role: "enclosingType", name: "Berth", place: createPlace(SCHEMA, 3, 14), items: [{ role: "displayName", name: "Berth" }] },
    { role: "callerApplication", name: "harbour-web", items: readLines.map(line => ({ role: "readAt", place: createPlace(BERTH_CARD, line), text: "berth.berthClass" })) },
  ]]],
});

test("should move a repeated decision of the entry boundary judge onto its 1 entry boundary", () => {
  // when
  const placed = placeByWhatWasJudged(createFinding({ check: "S1", abstractionPlace: { file: BERTH_CARD, line: 14 } }), createSchemaField([14]), NO_CHANGE);

  // then
  assert.deepEqual(placed.abstractionPlace, { file: SCHEMA, line: 9 });
});

test("should keep a leaked details finding of the entry boundary judge on the caller line that it names", () => {
  // when
  const placed = placeByWhatWasJudged(createFinding({ check: "D3", abstractionPlace: { file: BERTH_CARD, line: 14 } }), createSchemaField([14]), NO_CHANGE);

  // then
  assert.deepEqual(placed.abstractionPlace, { file: BERTH_CARD, line: 14 });
});

const CHANGED_IN_THE_BERTH_CARD = new ChangedLines({ [SCHEMA]: { lines: [[9, 12]], removedAfter: [] }, [BERTH_CARD]: { lines: [[3, 3], [8, 11]], removedAfter: [] } });

test("should place an entry boundary finding with no place at the first changed caller line of its evidence", () => {
  // given
  const evidence = [{ file: SCHEMA, lines: [9] }, { file: BERTH_CARD, lines: [3, 6] }, { file: `./${BERTH_CARD}`, lines: [8, 11] }];

  // when
  const placed = placeByWhatWasJudged(createFinding({ check: "D3", evidence }), createSchemaField([6, 8, 11]), CHANGED_IN_THE_BERTH_CARD);

  // then
  assert.deepEqual(placed.abstractionPlace, { file: BERTH_CARD, line: 8 });
});

test("should give an entry boundary finding no place where no changed caller line stands in its evidence", () => {
  // given
  const evidence = [{ file: BERTH_CARD, lines: [3, 6] }, { file: SCHEMA, lines: [9] }];

  // when
  const placed = placeByWhatWasJudged(createFinding({ check: "D3", evidence }), createSchemaField([6, 8, 11]), CHANGED_IN_THE_BERTH_CARD);

  // then
  assert.equal(placed.abstractionPlace, undefined);
});
