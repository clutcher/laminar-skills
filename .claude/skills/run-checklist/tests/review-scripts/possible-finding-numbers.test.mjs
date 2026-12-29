import test from "node:test";
import assert from "node:assert/strict";
import { answerTheReview } from "./answered-review-fixture.mjs";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";
import { removeScratchRepositories } from "./scratch-change.mjs";

test.after(removeScratchRepositories);

const BOOKING_RULES = "berths/src/main/java/com/example/berths/booking/BookingRules.java";

const DECISION_JUDGE = "judge-simplicity-decision";

const THE_LINES = [
  "public class BookingRules {",
  "    boolean fitsTheBerth(Vessel vessel, Berth berth) {",
  "        return vessel.lengthMetres() <= berth.lengthMetres() - 2;",
  "    }",
  "    boolean isLongStay(Booking booking) {",
  "        return booking.nights() > 14;",
  "    }",
  "    String nameOf(Booking booking) {",
  "        if (booking.nights() > 14) return \"long stay\";",
  "        return \"short stay\";",
  "    }",
  "    boolean fitsTheGuestBerth(Vessel vessel, Berth berth) {",
  "        return vessel.lengthMetres() <= berth.lengthMetres() - 2;",
  "    }",
  "}",
];

const repeatedDecisionOn = (shownName, line, otherLine, summary) => ({
  shownName, check: "S1", confidence: "moderate", summary, fact: "how long a stay is", inChange: true,
  evidence: [{ file: BOOKING_RULES, lines: [line, otherLine] }],
  places: [{ file: BOOKING_RULES, lines: [otherLine], sameDecision: true }],
});

const mergeOf = findings => {
  const planned = planTheReviewOfAChange({ "README.md": ["berths"] }, { [BOOKING_RULES]: THE_LINES }, { judges: [DECISION_JUDGE] });
  return answerTheReview(planned, { findings: findings.map(({ shownName, ...finding }) => ({ ...finding, judgeCallId: planned.findJudgeCall(DECISION_JUDGE, shownName).id })) });
};

test("should number every possible finding of the draft from 1 in the order of the items", async () => {
  // given
  const findings = [
    repeatedDecisionOn("BookingRules#isLongStay", 6, 9, "The long stay limit of 14 nights is also decided in the stay name."),
    repeatedDecisionOn("BookingRules#nameOf", 9, 6, "The stay name decides the long stay limit again."),
    repeatedDecisionOn("BookingRules#fitsTheBerth", 3, 3, "The berth margin of 2 metres is a decision of its own."),
  ];

  // when
  const merged = await mergeOf(findings);

  // then
  const numbers = merged.findings.map(({ number }) => number);
  assert.deepEqual(numbers, [1, 2, 3]);
});
