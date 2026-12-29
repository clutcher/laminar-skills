import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createTemporaryFolder } from "./temporary-folders.mjs";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";
import { writeTheReports } from "./report-fixture.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { NamesOfLines } = await import(path.join(scripts, "review/findings/names/NamesOfLines.mjs"));
const { formatCoveredPathLines } = await import(path.join(scripts, "review/findings/second-look/CoveredPathText.mjs"));

const POM = "ferry/pom.xml";
const BOOKING = "ferry/src/main/java/org/ferry/FerryBooking.java";
const BOOKING_TEST = "ferry/src/test/java/org/ferry/FerryBookingTest.java";

const POM_LINES = ["<project><dependencies><dependency><groupId>org.junit.jupiter</groupId><artifactId>junit-jupiter</artifactId></dependency></dependencies></project>"];

const bookingSource = fullAnswer => [
  "package org.ferry;",
  "",
  "public class FerryBooking {",
  "    private final int seats;",
  "    private int booked;",
  "",
  "    public FerryBooking(int seats) {",
  "        this.seats = seats;",
  "    }",
  "",
  "    public String book(String passenger) {",
  "        if (booked >= seats) {",
  `            return "${fullAnswer}";`,
  "        }",
  "        booked++;",
  "        return \"CONFIRMED\";",
  "    }",
  "}",
];

const BOOKING_TESTS = [
  "package org.ferry;",
  "",
  "import static org.junit.jupiter.api.Assertions.assertEquals;",
  "",
  "import org.junit.jupiter.api.Test;",
  "",
  "class FerryBookingTest {",
  "    private final FerryBooking booking = new FerryBooking(2);",
  "",
  "    private String bookSeatFor(String passenger) {",
  "        return booking.book(passenger);",
  "    }",
  "",
  "    private void fillTheFerry() {",
  "        booking.book(\"Ingrid\");",
  "        booking.book(\"Olaf\");",
  "    }",
  "",
  "    @Test",
  "    void shouldConfirmTheSeatWhenTheFerryHasRoom() {",
  "        assertEquals(\"CONFIRMED\", bookSeatFor(\"Ingrid\"));",
  "    }",
  "",
  "    @Test",
  "    void shouldWaitlistThePassengerWhenTheFerryIsFull() {",
  "        fillTheFerry();",
  "        assertEquals(\"WAITLISTED\", bookSeatFor(\"Astrid\"));",
  "    }",
  "}",
];

const HELPER_LINE = 11;
const HELPER_OF_ONE_TEST_LINE = 15;
const WAITLIST_TEST_LINE = 27;
const BOOK_LINE = 11;

const THE_HELPER = "FerryBookingTest#bookSeatFor";
const THE_WRONG_TEST = "FerryBookingTest#shouldConfirmTheSeatWhenTheFerryHasRoom";
const THE_RIGHT_TEST = "FerryBookingTest#shouldWaitlistThePassengerWhenTheFerryIsFull";

const createCoveredWaitlist = (shownName, callingTestNames) => ({
  id: "P1", number: 1, judgeCallId: "U3", checkId: "CD4", judgeType: "judge-correctness-test-plan", file: BOOKING, line: BOOK_LINE, shownName: "FerryBooking#book", citedLines: [],
  test: { file: BOOKING_TEST, line: HELPER_LINE, shownName, callingTestNames },
  outcome: "a passenger who books a full ferry is waitlisted",
});

const ON_THE_HELPER = createCoveredWaitlist(THE_HELPER, [THE_WRONG_TEST, THE_RIGHT_TEST]);

function readNamesOfTheChange() {
  const runFolder = createTemporaryFolder("laminar-covered-helper-run-");
  const { repository } = scratchChange({ [POM]: POM_LINES, [BOOKING]: bookingSource("FULL"), [BOOKING_TEST]: BOOKING_TESTS }, { [BOOKING]: bookingSource("WAITLISTED") });
  const extract = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  extract.run();
  extract.writeTo(runFolder);
  return new NamesOfLines(runFolder, { runFacts: { mode: "REPOSITORY" } });
}

const NAMES_OF_LINES = readNamesOfTheChange();

test.after(removeScratchRepositories);

for (const { words, line, shownName, callingTestNames } of [
  { words: "the helper with the tests that call it when more than 1 test calls it", line: HELPER_LINE, shownName: THE_HELPER, callingTestNames: [THE_WRONG_TEST, THE_RIGHT_TEST] },
  { words: "the only test that calls the helper", line: HELPER_OF_ONE_TEST_LINE, shownName: THE_RIGHT_TEST },
  { words: "the test itself when the line lies in the test", line: WAITLIST_TEST_LINE, shownName: THE_RIGHT_TEST },
]) {
  test(`should name as the covering test ${words}`, () => {
    // when
    const covering = NAMES_OF_LINES.nameTheCoveringTest({ file: BOOKING_TEST, line });

    // then
    assert.deepEqual([covering.shownName, covering.callingTestNames], [shownName, callingTestNames]);
  });
}

test("should give the second look the tests that call the helper under the test of a covered path", () => {
  // when
  const lines = formatCoveredPathLines(ON_THE_HELPER);

  // then
  assert.ok(lines.includes(`Called by tests: ${THE_WRONG_TEST}, ${THE_RIGHT_TEST}`));
});

test("should give the second look no calling test for a covered path whose test is a test", () => {
  // when
  const lines = formatCoveredPathLines(createCoveredWaitlist(THE_RIGHT_TEST, []));

  // then
  assert.doesNotMatch(lines.join("\n"), /Called by tests/);
});

test("should keep a covered path on a helper of several tests under already covered with the calling tests when the refuter does not refute it", () => {
  // when
  const out = writeTheReports({ coveredPaths: [ON_THE_HELPER], secondLook: { refutationAttempts: [{ resultId: "P1", isRefuted: false, line: "11", reason: "The helper books a seat through the booking." }] } });

  // then
  assert.doesNotMatch(out.review, /Integration Test Needed/);
  assert.ok(out.review.includes(`- \`FerryBooking#book\` by \`${THE_HELPER}\``));
  assert.ok(out.evidence.includes(`  A helper that 2 tests call: \`${THE_WRONG_TEST}\`, \`${THE_RIGHT_TEST}\``));
});
