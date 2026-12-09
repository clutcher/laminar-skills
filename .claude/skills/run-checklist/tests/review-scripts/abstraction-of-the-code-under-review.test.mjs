import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { placeTheFindingsByTheirCodeUnderReview } = await import(path.join(scripts, "review/merge/abstractions/AbstractionOfTheCodeUnderReview.mjs"));
const { markTheFindingsInTheChange } = await import(path.join(scripts, "review/merge/returns/PossibleFindings.mjs"));
const { ChangedLines } = await import(path.join(scripts, "code/inputs/change/ChangedLines.mjs"));

const API_FILE = "harbour/src/main/java/com/example/harbour/app/api/BerthAllocation.java";
const SERVICE = "harbour/src/main/java/com/example/harbour/app/services/BerthAllocationService.java";
const CONTROLLER = "harbour/src/main/java/com/example/harbour/in/rest/BerthController.java";
const SCHEMA = "harbour-api/src/main/resources/graphql/berth.graphqls";

const CALLS = [
  { id: "U1", track: "DESIGN", relation: "core operation", path: API_FILE, lines: { from: 6, to: 9 }, implementation: { name: "BerthAllocationService", path: SERVICE, from: 14, to: 40 } },
  { id: "U2", track: "DESIGN", relation: "chain group", path: CONTROLLER, lines: { from: 20, to: 31 } },
  { id: "U3", track: "IO_PATHS", reachingCalls: [{ loops: [{ direction: "down", loop: { path: CONTROLLER, line: 24 }, changedCall: null, hops: [{ path: CONTROLLER, line: 25 }] }] }] },
  { id: "U4", track: "IO_PATHS", reachingCalls: [{ loops: [{ direction: "down", loop: { path: CONTROLLER, line: 24 }, hops: [] }, { direction: "up", loop: { path: SERVICE, line: 30 }, changedCall: { path: CONTROLLER, line: 27 }, hops: [] }] }] },
  { id: "U5", track: "ENTRY_BOUNDARY", boundaries: [{ path: SCHEMA, line: 9 }] },
  { id: "U6", track: "ENTRY_BOUNDARY", boundaries: [{ path: SCHEMA, line: 9 }, { path: SCHEMA, line: 12 }] },
];

const findingOn = (codeUnderReviewId, check, fields = {}) => ({ codeUnderReviewId, check, confidence: "moderate", summary: "The berth allocation takes its own results back.", ...fields });

test("should land a leaked details finding on the port and name the implementation beside the neighbour the judge named", () => {
  // given
  const neighbour = { file: "harbour/src/main/java/com/example/harbour/app/api/BerthOverview.java", line: 6, displayName: "BerthOverview" };
  const findings = [findingOn("U1", "D3", { abstractionPlace: { file: SERVICE, line: 20 }, alsoAt: [neighbour] })];

  // when
  const placed = placeTheFindingsByTheirCodeUnderReview(findings, CALLS);

  // then
  assert.deepEqual(placed[0].abstractionPlace, { file: API_FILE, line: 6 });
  assert.deepEqual(placed[0].alsoAt, [neighbour, { file: SERVICE, line: 14, displayName: "BerthAllocationService" }]);
});

test("should keep the abstraction place the judge named on an over-extraction finding", () => {
  // given
  const findings = [findingOn("U2", "D1", { abstractionPlace: { file: CONTROLLER, line: 20 } })];

  // when
  const placed = placeTheFindingsByTheirCodeUnderReview(findings, CALLS);

  // then
  assert.deepEqual(placed[0].abstractionPlace, { file: CONTROLLER, line: 20 });
});

test("should land a looped I/O finding on the only loop and leave the choice to the judge where there are 2", () => {
  // given
  const findings = [findingOn("U3", "P1"), findingOn("U4", "P1", { abstractionPlace: { file: CONTROLLER, line: 27 } })];

  // when
  const placed = placeTheFindingsByTheirCodeUnderReview(findings, CALLS);

  // then
  assert.deepEqual(placed.map(finding => finding.abstractionPlace), [{ file: CONTROLLER, line: 24 }, { file: CONTROLLER, line: 27 }]);
});

test("should land an entry boundary finding on the only boundary of its call", () => {
  // given
  const findings = [findingOn("U5", "S1"), findingOn("U6", "S1", { abstractionPlace: { file: SCHEMA, line: 12 } })];

  // when
  const placed = placeTheFindingsByTheirCodeUnderReview(findings, CALLS);

  // then
  assert.deepEqual(placed.map(finding => finding.abstractionPlace), [{ file: SCHEMA, line: 9 }, { file: SCHEMA, line: 12 }]);
});

const BERTH_CARD = "harbour-web/src/berth/BerthCard.tsx";

const CALLED_FROM_THE_BERTH_CARD = {
  id: "U7",
  track: "ENTRY_BOUNDARY",
  boundaries: [
    { path: SCHEMA, line: 9, callers: [{ application: "harbour-web", readPlaces: [{ path: BERTH_CARD, line: 6 }, { path: BERTH_CARD, line: 8 }] }] },
    { path: SCHEMA, line: 12, callers: [{ application: "harbour-web", readPlaces: [{ path: BERTH_CARD, line: 11 }] }] },
  ],
};

const CHANGED_IN_THE_BERTH_CARD = new ChangedLines({
  [SCHEMA]: { lines: [[9, 12]], removedAfter: [] },
  [BERTH_CARD]: { lines: [[3, 3], [8, 11]], removedAfter: [] },
});

test("should place an entry boundary finding with no place at the first changed caller line of its evidence", () => {
  // given
  const evidence = [{ file: SCHEMA, lines: [9] }, { file: BERTH_CARD, lines: [3, 6] }, { file: `./${BERTH_CARD}`, lines: [8, 11] }];
  const findings = [findingOn("U7", "D3", { evidence }), findingOn("U7", "S1", { evidence })];

  // when
  const placed = placeTheFindingsByTheirCodeUnderReview(findings, [CALLED_FROM_THE_BERTH_CARD], CHANGED_IN_THE_BERTH_CARD);

  // then
  assert.deepEqual(placed.map(finding => finding.abstractionPlace), [{ file: BERTH_CARD, line: 8 }, { file: BERTH_CARD, line: 8 }]);
});

test("should leave an entry boundary finding as the judge placed it where the judge named a place or no changed caller line stands in its evidence", () => {
  // given
  const judgePlace = { file: SCHEMA, line: 12 };
  const findings = [
    findingOn("U7", "D3", { abstractionPlace: judgePlace, evidence: [{ file: BERTH_CARD, lines: [8] }] }),
    findingOn("U7", "D3", { evidence: [{ file: BERTH_CARD, lines: [3, 6] }, { file: SCHEMA, lines: [9] }] }),
  ];

  // when
  const placed = placeTheFindingsByTheirCodeUnderReview(findings, [CALLED_FROM_THE_BERTH_CARD], CHANGED_IN_THE_BERTH_CARD);

  // then
  assert.deepEqual(placed.map(finding => finding.abstractionPlace), [judgePlace, undefined]);
});

const CHANGED = new ChangedLines({
  [SERVICE]: { lines: [[20, 24]], removedAfter: [33] },
  [CONTROLLER]: { lines: [], removedAfter: [], added: true },
});

test("should mark a finding in the change where a line of its evidence changed or sits beside a removal", () => {
  // given
  const findings = [
    findingOn("U1", "D3", { evidence: [{ file: SERVICE, lines: [8, 22] }] }),
    findingOn("U1", "D3", { evidence: [{ file: SERVICE, lines: [34] }] }),
    findingOn("U1", "D3", { evidence: [{ file: "harbour/src/main/java/com/example/harbour/in/rest" }] }),
  ];

  // when
  const marked = markTheFindingsInTheChange(findings, CHANGED);

  // then
  assert.deepEqual(marked.map(finding => finding.inChange), [true, true, true]);
});

test("should mark a finding in existing code where no line of its evidence changed, unless the judge marked it in the change", () => {
  // given
  const findings = [
    findingOn("U1", "D3", { evidence: [{ file: SERVICE, lines: [8] }] }),
    findingOn("U1", "D3", { evidence: [{ file: SERVICE, lines: [8] }], inChange: true }),
  ];

  // when
  const marked = markTheFindingsInTheChange(findings, CHANGED);

  // then
  assert.deepEqual(marked.map(finding => finding.inChange), [false, true]);
});
