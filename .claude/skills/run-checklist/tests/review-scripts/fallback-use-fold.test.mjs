import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { splitSetFindingsFoldedIntoAUse } = await import(path.join(scripts, "review/merge/filing/FallbackUseFold.mjs"));

const STATUS_FILE = "ferry/src/main/java/com/example/harbourferry/crossing/CrossingStatus.java";
const BOARD_FILE = "ferry/src/main/java/com/example/harbourferry/crossing/DepartureBoard.java";

const CALLS = [
  { id: "U1", name: "CrossingStatus", scale: "CLASS", path: STATUS_FILE, lines: { from: 3, to: 8 } },
  { id: "U2", name: "DepartureBoard", scale: "CLASS", path: BOARD_FILE, lines: { from: 3, to: 22 } },
];

const findingOnTheStatusSet = confidence => ({
  codeUnderReviewId: "U1",
  check: "CP1",
  confidence,
  summary: "The closed set CrossingStatus gained DIVERTED, and a site with a fallback branch can give it the behavior of another status in silence.",
  established: "CrossingStatus is a closed enum of SCHEDULED, BOARDING, DEPARTED and now DIVERTED (line 7).",
  evidence: [{ file: STATUS_FILE, lines: [6, 7] }],
});

const findingAtTheNoticePlace = {
  codeUnderReviewId: "U2",
  check: "CP1",
  confidence: "moderate",
  summary: "noticeFor ends in a fallback that gives DIVERTED the DEPARTED notice, so the added case silently reads as departed.",
  established: "CrossingStatus is a closed set of named cases: colourFor names SCHEDULED, BOARDING, DEPARTED and DIVERTED.",
  evidence: [{ file: BOARD_FILE, lines: [5, 6, 9, 12, 20] }],
};

test("should fold a low finding on a closed set into the finding at the fallback site that names the set", () => {
  // given
  const findings = [findingOnTheStatusSet("low"), findingAtTheNoticePlace];

  // when
  const split = splitSetFindingsFoldedIntoAUse(findings, CALLS);

  // then
  assert.deepEqual(split.kept, [findingAtTheNoticePlace]);
  assert.deepEqual(split.folded.map(finding => finding.codeUnderReviewId), ["U1"]);
});

test("should keep a low finding on a closed set when no finding of the run names a fallback site", () => {
  // given
  const findings = [findingOnTheStatusSet("low")];

  // when
  const split = splitSetFindingsFoldedIntoAUse(findings, CALLS);

  // then
  assert.equal(split.kept.length, 1);
  assert.equal(split.folded.length, 0);
});

test("should keep a finding on a closed set above low even where a site finding names the set", () => {
  // given
  const findings = [findingOnTheStatusSet("moderate"), findingAtTheNoticePlace];

  // when
  const split = splitSetFindingsFoldedIntoAUse(findings, CALLS);

  // then
  assert.equal(split.kept.length, 2);
});

test("should keep a low finding on a closed set whose evidence reaches a line outside the set", () => {
  // given
  const reachingTheBoard = { ...findingOnTheStatusSet("low"), evidence: [{ file: STATUS_FILE, lines: [7] }, { file: BOARD_FILE, lines: [12] }] };

  // when
  const split = splitSetFindingsFoldedIntoAUse([reachingTheBoard, findingAtTheNoticePlace], CALLS);

  // then
  assert.equal(split.folded.length, 0);
});

test("should keep a low finding on a closed set when the site finding names another set", () => {
  // given
  const useFindingOfAnotherSet = { ...findingAtTheNoticePlace, established: "BerthStatus is a closed set of named cases: colourFor names FREE and TAKEN." };

  // when
  const split = splitSetFindingsFoldedIntoAUse([findingOnTheStatusSet("low"), useFindingOfAnotherSet], CALLS);

  // then
  assert.equal(split.folded.length, 0);
});

test("should keep a low finding on a field of a type when the other finding rests on a line inside that type", () => {
  // given
  const fieldOfTheSchema = { codeUnderReviewId: "U1", check: "CP1", confidence: "low", summary: "The frame class of a bike is free text.", established: "", evidence: [{ file: STATUS_FILE, lines: [5] }] };
  const boundaryFinding = { codeUnderReviewId: "U2", check: "CP1", confidence: "moderate", summary: "The frame class reaches the rider app as free text.", established: "CrossingStatus holds the frame class as free text.", evidence: [{ file: STATUS_FILE, lines: [5] }, { file: BOARD_FILE, lines: [12] }] };

  // when
  const split = splitSetFindingsFoldedIntoAUse([fieldOfTheSchema, boundaryFinding], CALLS);

  // then
  assert.equal(split.folded.length, 0);
});
