import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { buildFixGroups } = await import(path.join(scripts, "review/merge/draft/FixGroup.mjs"));
const { SettledFindings } = await import(path.join(scripts, "review/render/verdicts/SettledFindings.mjs"));
const { buildReaderReport } = await import(path.join(scripts, "review/render/reports/ReaderReport.mjs"));
const { buildSarifReport } = await import(path.join(scripts, "review/render/reports/SarifReport.mjs"));
const { BOOK_FIXES } = await import("./book-fixes.mjs");

const DESK = "harbour-ferry/src/main/java/com/example/ferry/booking/BookingDesk.java";

const findingOf = ({ summary, direction, line, text }) => ({
  possibleFindingId: "U4|S2", check: "S2", track: "SIMPLICITY", judgeType: "judge-simplicity-method",
  summary, direction, displayName: "BookingDesk#findBooking", line: 22, file: DESK, scale: "METHOD", confidence: "high",
  abstraction: { enclosing: "BookingDesk" },
  quotes: [{ file: DESK, line, text }],
});

const CREATES_A_BOOKING = findingOf({
  summary: "findBooking reads as a lookup but creates a booking when none is found",
  direction: "name the creation in the method name",
  line: 26,
  text: "return bookings.save(new Booking(passenger, sailing));",
});

const CHARGES_THE_CARD = findingOf({
  summary: "findBooking reads as a lookup but charges the passenger's card",
  direction: "move the charge to a method named for it",
  line: 31,
  text: "payments.charge(passenger.card(), sailing.fare());",
});

const settledOf = findings => {
  const groups = buildFixGroups(findings);
  const verdicts = new Map(groups.map(group => [group.id, [{ itemId: group.id, check: "S2", decision: "keep" }]]));
  return new SettledFindings(groups, verdicts);
};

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
  const sarif = JSON.parse(buildSarifReport(settled.kept, "0.0.0"));

  // then
  assert.deepEqual(sarif.runs[0].results.map(result => result.message.text), [
    "Prediction Failure: findBooking reads as a lookup but creates a booking when none is found",
    "Prediction Failure: findBooking reads as a lookup but charges the passenger's card",
  ]);
});

test("should show the finding once when two judges raise the same check on the same quoted line of one method", () => {
  // given
  const fromTheCommentJudge = { ...CREATES_A_BOOKING, possibleFindingId: "U9|S2", judgeType: "judge-simplicity-comment", summary: "the comment hides that findBooking creates a booking" };
  const settled = settledOf([CREATES_A_BOOKING, fromTheCommentJudge]);

  // when
  const review = buildReaderReport({ banner: "**Run**", settled, covered: [] });

  // then
  assert.equal((review.match(/- Prediction Failure:/g) || []).length, 1);
});
