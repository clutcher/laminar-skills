import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { NO_CHANGE_KINDS, settleTheFindings } from "./settled-findings-fixture.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { createFixGroups } = await import(path.join(scripts, "review/findings/groups/FixGroups.mjs"));
const { buildReaderReport } = await import(path.join(scripts, "review/render/reports/ReaderReport.mjs"));
const { buildSarifReport } = await import(path.join(scripts, "review/render/reports/SarifReport.mjs"));
const { BOOK_FIXES } = await import("./book-fixes.mjs");

const DESK = "harbour-ferry/src/main/java/com/example/ferry/booking/BookingDesk.java";

const findingOf = ({ summary, line, text }) => ({
  id: `F${line}`, judgeCallId: "U4", checkId: "S2", track: "SIMPLICITY", judgeType: "judge-simplicity-method",
  summary, shownName: "BookingDesk#findBooking", line: 22, file: DESK, scale: "method", confidence: "high",
  enclosingName: "BookingDesk",
  citedLines: [{ file: DESK, line, text }],
});

const CREATES_A_BOOKING = findingOf({
  summary: "findBooking reads as a lookup but creates a booking when none is found",
  line: 26,
  text: "return bookings.save(new Booking(passenger, sailing));",
});

const CHARGES_THE_CARD = findingOf({
  summary: "findBooking reads as a lookup but charges the passenger's card",
  line: 31,
  text: "payments.charge(passenger.card(), sailing.fare());",
});

const settledOf = findings => settleTheFindings(createFixGroups(findings));

test("should show both findings and the book's fix of their check once in the review when a judge raises the same check twice on one method", () => {
  // given
  const settled = settledOf([CREATES_A_BOOKING, CHARGES_THE_CARD]);

  // when
  const review = buildReaderReport({ banner: "**Run**", settled, covered: [] });

  // then
  assert.ok(review.includes([
    "1. Method `findBooking` in `BookingDesk`",
    "   - Prediction Failure: FindBooking reads as a lookup but creates a booking when none is found.",
    "   - Prediction Failure: FindBooking reads as a lookup but charges the passenger's card.",
    `   - Direction: ${BOOK_FIXES.S2}`,
  ].join("\n")));
});

test("should report both findings in the SARIF file when a judge raises the same check twice on one method", () => {
  // given
  const settled = settledOf([CREATES_A_BOOKING, CHARGES_THE_CARD]);

  // when
  const sarif = JSON.parse(buildSarifReport({ kept: settled.kept, version: "0.0.0", changeKinds: NO_CHANGE_KINDS }));

  // then
  assert.deepEqual(sarif.runs[0].results.map(result => result.message.text), [
    "Prediction Failure: findBooking reads as a lookup but creates a booking when none is found",
    "Prediction Failure: findBooking reads as a lookup but charges the passenger's card",
  ]);
});

test("should show the finding once when two judges raise the same check on the same quoted line of one method", () => {
  // given
  const fromTheCommentJudge = { ...CREATES_A_BOOKING, id: "F9", judgeCallId: "U9", judgeType: "judge-simplicity-comment", summary: "the comment hides that findBooking creates a booking" };
  const settled = settledOf([CREATES_A_BOOKING, fromTheCommentJudge]);

  // when
  const review = buildReaderReport({ banner: "**Run**", settled, covered: [] });

  // then
  assert.equal((review.match(/- Prediction Failure:/g) || []).length, 1);
});
