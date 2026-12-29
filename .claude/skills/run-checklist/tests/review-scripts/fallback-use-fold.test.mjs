import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { splitSetsFoldedIntoAUse } = await import(path.join(scripts, "review/findings/groups/FoldedSets.mjs"));

const STATUS_FILE = "ferry/src/main/java/com/example/harbourferry/crossing/CrossingStatus.java";
const BOARD_FILE = "ferry/src/main/java/com/example/harbourferry/crossing/DepartureBoard.java";

const THE_STATUS_SET = { judgeCallId: "U1", shownName: "CrossingStatus", name: "CrossingStatus", scale: "class", file: STATUS_FILE, ownLines: { from: 3, to: 8 } };

const THE_BOARD = { judgeCallId: "U2", shownName: "DepartureBoard", name: "DepartureBoard", scale: "class", file: BOARD_FILE, ownLines: { from: 3, to: 22 } };

const createEvidence = placesByFile => Object.entries(placesByFile).flatMap(([file, lines]) => lines.map(line => ({ field: "evidence", file, line, text: "a line" })));

const findingOnTheStatusSet = confidence => ({
  ...THE_STATUS_SET,
  checkId: "CP1",
  confidence,
  summary: "The closed set CrossingStatus gained DIVERTED, and a site with a fallback branch can give it the behavior of another status in silence.",
  established: "CrossingStatus is a closed enum of SCHEDULED, BOARDING, DEPARTED and now DIVERTED (line 7).",
  citedLines: createEvidence({ [STATUS_FILE]: [6, 7] }),
});

const findingAtTheNoticePlace = {
  ...THE_BOARD,
  checkId: "CP1",
  confidence: "moderate",
  summary: "noticeFor ends in a fallback that gives DIVERTED the DEPARTED notice, so the added case silently reads as departed.",
  established: "CrossingStatus is a closed set of named cases: colourFor names SCHEDULED, BOARDING, DEPARTED and DIVERTED.",
  citedLines: createEvidence({ [BOARD_FILE]: [5, 6, 9, 12, 20] }),
};

test("should fold a low finding on a closed set into the finding at the fallback site that names the set", () => {
  // given
  const findings = [findingOnTheStatusSet("low"), findingAtTheNoticePlace];

  // when
  const split = splitSetsFoldedIntoAUse(findings);

  // then
  assert.deepEqual(split.kept, [findingAtTheNoticePlace]);
  assert.deepEqual(split.folded.map(finding => finding.judgeCallId), ["U1"]);
});

test("should keep a low finding on a closed set when no finding of the run names a fallback site", () => {
  // given
  const findings = [findingOnTheStatusSet("low")];

  // when
  const split = splitSetsFoldedIntoAUse(findings);

  // then
  assert.equal(split.kept.length, 1);
  assert.equal(split.folded.length, 0);
});

test("should keep a finding on a closed set above low even where a site finding names the set", () => {
  // given
  const findings = [findingOnTheStatusSet("moderate"), findingAtTheNoticePlace];

  // when
  const split = splitSetsFoldedIntoAUse(findings);

  // then
  assert.equal(split.kept.length, 2);
});

test("should keep a low finding on a closed set whose evidence reaches a line outside the set", () => {
  // given
  const reachingTheBoard = { ...findingOnTheStatusSet("low"), citedLines: createEvidence({ [STATUS_FILE]: [7], [BOARD_FILE]: [12] }) };

  // when
  const split = splitSetsFoldedIntoAUse([reachingTheBoard, findingAtTheNoticePlace]);

  // then
  assert.equal(split.folded.length, 0);
});

test("should keep a low finding on a closed set when the site finding names another set", () => {
  // given
  const useFindingOfAnotherSet = { ...findingAtTheNoticePlace, established: "BerthStatus is a closed set of named cases: colourFor names FREE and TAKEN." };

  // when
  const split = splitSetsFoldedIntoAUse([findingOnTheStatusSet("low"), useFindingOfAnotherSet]);

  // then
  assert.equal(split.folded.length, 0);
});

test("should keep a low finding on a field of a type when the other finding rests on a line inside that type", () => {
  // given
  const fieldOfTheSchema = { ...THE_STATUS_SET, checkId: "CP1", confidence: "low", summary: "The frame class of a bike is free text.", established: "", citedLines: createEvidence({ [STATUS_FILE]: [5] }) };
  const boundaryFinding = { ...THE_BOARD, checkId: "CP1", confidence: "moderate", summary: "The frame class reaches the rider app as free text.", established: "CrossingStatus holds the frame class as free text.", citedLines: createEvidence({ [STATUS_FILE]: [5], [BOARD_FILE]: [12] }) };

  // when
  const split = splitSetsFoldedIntoAUse([fieldOfTheSchema, boundaryFinding]);

  // then
  assert.equal(split.folded.length, 0);
});

test("should fold by the places that the judges wrote when the line check read them back to other lines", () => {
  // given
  const readBackFromTheJudgeFile = { ...findingAtTheNoticePlace, citedLines: createEvidence({ [STATUS_FILE]: [6] }), evidenceAsNamed: [{ file: BOARD_FILE, line: 30 }] };

  // when
  const split = splitSetsFoldedIntoAUse([findingOnTheStatusSet("low"), readBackFromTheJudgeFile]);

  // then
  assert.deepEqual(split.folded.map(finding => finding.judgeCallId), ["U1"]);
});

test("should keep a low finding on a closed set when a line that it names outside the set is not in the code", () => {
  // given
  const reachingALineThatIsNotThere = { ...findingOnTheStatusSet("low"), linesNotInTheCode: [{ field: "evidence", file: BOARD_FILE, line: 400 }] };

  // when
  const split = splitSetsFoldedIntoAUse([reachingALineThatIsNotThere, findingAtTheNoticePlace]);

  // then
  assert.equal(split.folded.length, 0);
});
