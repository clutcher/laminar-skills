import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createTemporaryFolder } from "./temporary-folders.mjs";
import { scripts } from "./judged-code-fixture.mjs";

const { AbstractionsFile } = await import(path.join(scripts, "abstractions/file/AbstractionsFile.mjs"));
const { TargetAbstractionIds } = await import(path.join(scripts, "abstractions/TargetAbstractionIds.mjs"));
const { ChangedLines } = await import(path.join(scripts, "code/inputs/change/ChangedLines.mjs"));
const { EnrichmentsFile } = await import(path.join(scripts, "enrichments/file/EnrichmentsFile.mjs"));
const { LOOPS_THROUGH_THE_METHOD } = await import(path.join(scripts, "enrichments/declarations/LoopsThroughTheMethod.mjs"));
const { SLICE } = await import(path.join(scripts, "enrichments/declarations/Slice.mjs"));
const { JudgedCode } = await import(path.join(scripts, "review/findings/JudgedCode.mjs"));
const { createDecisionsOfAJudge } = await import(path.join(scripts, "review/findings/FindingsOfAJudge.mjs"));
const { placeByWhatWasJudged } = await import(path.join(scripts, "review/findings/marks/PlaceOfTheFinding.mjs"));

const HARBOR_TIDES = "harbor/src/main/java/com/example/harbor/tides/TideTable.java";
const FERRY_TIDES = "ferry/src/main/java/com/example/ferry/tides/TideTable.java";
const FERRY_BERTHS = "ferry/src/main/java/com/example/ferry/berths/BerthPlan.java";

const createPlace = (source, fromLine, toLine = fromLine) => ({ source, fromLine, toLine });

const createClass = (id, name, file) => ({ id, scale: "class", name, namePlace: createPlace(file, 3), places: [createPlace(file, 3, 40)] });

const createMethod = (id, name, enclosingAbstractionId, file, from, to) => ({ id, scale: "method", name, enclosingAbstractionId, namePlace: createPlace(file, from), places: [createPlace(file, from, to)] });

const TIDES_OF_2_APPLICATIONS = [
  createClass("A1", "TideTable", HARBOR_TIDES),
  createMethod("A2", "highWaterAt", "A1", HARBOR_TIDES, 12, 18),
  createMethod("A3", "lowWaterAt", "A1", HARBOR_TIDES, 20, 26),
  createClass("A4", "TideTable", FERRY_TIDES),
  createMethod("A5", "highWaterAt", "A4", FERRY_TIDES, 12, 18),
  createClass("A6", "BerthPlan", FERRY_BERTHS),
  createMethod("A7", "nextFreeBerth", "A6", FERRY_BERTHS, 9, 15),
];

const JUDGED_LINE = { role: "line", text: "return berth.offset() + tide;", place: createPlace(HARBOR_TIDES, 14) };

function createGiven(judgeCall, abstractions, enrichments) {
  const files = [...new Set(abstractions.map(({ namePlace }) => namePlace.source))];
  const enrichmentsFile = new EnrichmentsFile();
  for (const enrichment of enrichments) enrichmentsFile.addEnrichment(enrichment);
  return {
    runFolder: createTemporaryFolder("copies-"),
    abstractionsFile: new AbstractionsFile({ sources: files.map(file => ({ path: file, lineCount: 40 })), abstractions, changes: [], relations: [] }),
    enrichments: enrichmentsFile,
    runFacts: { mode: "SHAPE", target: "", applicationRoots: [], judgeCalls: [judgeCall], judgedOrder: abstractions.map(({ id }) => ({ id })) },
  };
}

function listCopiesOfTheHighWater(places) {
  const judgeCall = { id: "U4", judgeType: "judge-simplicity-decision", checkIds: ["S1"], target: { ids: ["A2"] } };
  const given = createGiven(judgeCall, TIDES_OF_2_APPLICATIONS, [SLICE.createEnrichment([{ role: "section", name: "ownLines", items: [JUDGED_LINE] }], new TargetAbstractionIds(["A2"]))]);
  const finding = {
    check: "S1", confidence: "low", summary: "The harbor finds high water by its own offset table.",
    evidence: [{ file: HARBOR_TIDES, lines: [14] }],
    places: places.map(([file, line]) => ({ file, lines: [line], sameDecision: true })),
  };
  const [decision] = createDecisionsOfAJudge({ findings: [finding] }, { judgeCall, given, readTheJudgeFile: () => "", openCheckIds: ["S1"], checkId: "S1" });
  return decision.alsoAt.map(({ place, shownName }) => [place.source, place.fromLine, shownName]);
}

test("should keep a copy in another file when its declaration has the same name as the judged method", () => {
  // when
  const copies = listCopiesOfTheHighWater([[FERRY_TIDES, 14]]);

  // then
  assert.deepEqual(copies, [[FERRY_TIDES, 14, "TideTable#highWaterAt"]]);
});

test("should leave out a place in the judged method itself", () => {
  // when
  const copies = listCopiesOfTheHighWater([[HARBOR_TIDES, 16], [HARBOR_TIDES, 13]]);

  // then
  assert.deepEqual(copies, []);
});

test("should name a place under another declaration by that declaration", () => {
  // when
  const copies = listCopiesOfTheHighWater([[FERRY_BERTHS, 11], [HARBOR_TIDES, 22]]);

  // then
  assert.deepEqual(copies.map(([, , shownName]) => shownName), ["BerthPlan#nextFreeBerth", "TideTable#lowWaterAt"]);
});

const TIDE_STORE = "harbor/src/main/java/com/example/harbor/tides/TideStore.java";

const createLoop = line => ({
  role: "loop", kind: "for", place: createPlace(HARBOR_TIDES, line), text: "for (Berth berth : berths) {",
  items: [
    { role: "direction", value: "down" },
    { role: "endMethod", name: "TideStore#readTide", place: createPlace(TIDE_STORE, 8, 12), items: [
      { role: "hop", name: "TideTable#highWaterAt", place: createPlace(HARBOR_TIDES, line + 1), text: "store.readTide(berth);", items: [{ role: "call", name: "readTide" }] },
      { role: "endCall", place: createPlace(TIDE_STORE, 10), text: "database.query(berth);", items: [{ role: "column", value: 5 }, { role: "call", name: "query" }] },
    ] },
  ],
});

const LOOPED_READ = [
  createClass("A1", "TideTable", HARBOR_TIDES),
  createMethod("A2", "highWaterAt", "A1", HARBOR_TIDES, 12, 30),
  createClass("A3", "TideStore", TIDE_STORE),
  createMethod("A4", "readTide", "A3", TIDE_STORE, 8, 12),
];

function placeALoopedFinding(loopLines) {
  const judgeCall = { id: "U1", judgeType: "judge-performance-io-paths", checkIds: ["P1"], target: { ids: ["A2", "A4"], aboutId: "A4" } };
  const given = createGiven(judgeCall, LOOPED_READ, [LOOPS_THROUGH_THE_METHOD.createEnrichment(loopLines.map(createLoop), new TargetAbstractionIds(["A2"]))]);
  const finding = { check: "P1", confidence: "moderate", summary: "Each berth reads its tide alone.", abstractionPlace: { file: TIDE_STORE, line: 10 } };
  return placeByWhatWasJudged(finding, new JudgedCode(judgeCall, given), new ChangedLines({})).abstractionPlace;
}

test("should place a looped I/O finding at the only loop", () => {
  // when
  const place = placeALoopedFinding([14]);

  // then
  assert.deepEqual(place, { file: HARBOR_TIDES, line: 14 });
});

test("should leave the place of a looped I/O finding to the judge when 2 loops reach the end method", () => {
  // when
  const place = placeALoopedFinding([14, 20]);

  // then
  assert.deepEqual(place, { file: TIDE_STORE, line: 10 });
});
