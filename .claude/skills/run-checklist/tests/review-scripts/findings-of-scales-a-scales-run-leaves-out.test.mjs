import test from "node:test";
import assert from "node:assert/strict";
import { answerTheReview } from "./answered-review-fixture.mjs";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";
import { removeScratchRepositories } from "./scratch-change.mjs";

const BOOKING = "ferry/src/main/java/org/harbour/ferry/booking";
const SEAT_ALLOCATOR_FILE = `${BOOKING}/SeatAllocator.java`;

const SEAT_ALLOCATOR = [
  "package org.harbour.ferry.booking;",
  "",
  "public class SeatAllocator {",
  "",
  "    private static final int CREW_SEATS = 4;",
  "",
  "    public int freeSeatsOn(int deckCapacity, int bookedSeats) {",
  "        int freeSeats = deckCapacity - bookedSeats - CREW_SEATS;",
  "        return Math.max(0, freeSeats);",
  "    }",
  "}",
];

const SCALES_OF_THE_SCALES_RUN = ["application", "module", "class"];

const JUDGED_ITEMS = {
  CLASS: { shownName: "SeatAllocator", judgeType: "judge-simplicity-class", check: "S2", line: 3 },
  METHOD: { shownName: "SeatAllocator#freeSeatsOn", judgeType: "judge-simplicity-method", check: "S2", line: 8 },
  CONSTANT: { shownName: "SeatAllocator#CREW_SEATS", judgeType: "judge-simplicity-variable", check: "S2", line: 5 },
  LOCAL: { shownName: "freeSeats in SeatAllocator#freeSeatsOn", judgeType: "judge-simplicity-variable", check: "S2", line: 8 },
};

const SUMMARY_OF_THE_CLASS_FINDING = "The class counts free seats while its name promises to allocate them.";
const SUMMARY_OF_THE_METHOD_FINDING = "The method subtracts the crew seats its name does not mention.";
const SUMMARY_OF_THE_CONSTANT_FINDING = "The constant names the crew while it holds a count of seats kept back.";
const SUMMARY_OF_THE_LOCAL_FINDING = "The local holds a count that can fall below zero before the clamp.";

test.after(removeScratchRepositories);

const listPossibleFindings = planned => [
  [JUDGED_ITEMS.CLASS, SUMMARY_OF_THE_CLASS_FINDING],
  [JUDGED_ITEMS.METHOD, SUMMARY_OF_THE_METHOD_FINDING],
  [JUDGED_ITEMS.CONSTANT, SUMMARY_OF_THE_CONSTANT_FINDING],
  [JUDGED_ITEMS.LOCAL, SUMMARY_OF_THE_LOCAL_FINDING],
].map(([{ judgeType, shownName, check, line }, summary]) => ({
  judgeCallId: planned.findJudgeCall(judgeType, shownName)?.id,
  check, summary, confidence: "high", evidence: [{ file: SEAT_ALLOCATOR_FILE, lines: [line] }],
}));

const reviewWithFindingsOfEveryScale = async options => {
  const planned = planTheReviewOfAChange({ "README.md": ["# Ferry"] }, { [SEAT_ALLOCATOR_FILE]: SEAT_ALLOCATOR }, options);
  return answerTheReview(planned, { findings: listPossibleFindings(planned) });
};

const listScales = findings => [...new Set(findings.map(({ scale }) => scale))].sort();

test("should print no method or variable finding in a render of a run prepared with the scales application, module and class", async () => {
  // given
  const scales = SCALES_OF_THE_SCALES_RUN;

  // when
  const everyScale = await reviewWithFindingsOfEveryScale();
  const run = await reviewWithFindingsOfEveryScale({ scales });

  // then
  assert.deepEqual(listScales(everyScale.findings).filter(scale => scale !== "application"), ["class", "method", "variable"]);
  assert.ok(run.review.includes(SUMMARY_OF_THE_CLASS_FINDING));
  assert.match(run.review, /scales: application, module, class · left out: /);
  assert.doesNotMatch(run.review, /freeSeatsOn|CREW_SEATS|freeSeats|subtracts the crew seats|seats kept back|below zero/);
  assert.deepEqual(run.sarifResults.map(result => result.properties.scale), ["CLASS"]);
});
