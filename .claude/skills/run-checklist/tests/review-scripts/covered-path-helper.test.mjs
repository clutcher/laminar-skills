import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { RenderStep } = await import(path.join(scripts, "review/render/RenderStep.mjs"));
const { AbstractionsAtPlaces } = await import(path.join(scripts, "review/merge/abstractions/AbstractionsAtPlaces.mjs"));
const { buildDraftLinesOfCoveredPath } = await import(path.join(scripts, "review/merge/draft/CoveredPath.mjs"));
const { buildDraftLinesText } = await import(path.join(scripts, "review/merge/draft/DraftLinesText.mjs"));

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

const coveredWaitlist = {
  id: "P1",
  number: 1,
  codeUnderReviewId: "U3",
  check: "CD4",
  judgeType: "TEST_PLAN",
  abstractionPlace: { file: BOOKING, line: BOOK_LINE, displayName: "FerryBooking#book" },
  test: { file: BOOKING_TEST, line: HELPER_LINE, displayName: THE_WRONG_TEST },
  outcome: "a passenger who books a full ferry is waitlisted",
};

const NO_SWEEP = { selected: 1, withAFinding: 0, noFindingByAJudge: 1, noFindingByTheScreen: 0, failed: 0, noFindingByAJudgeChecks: [{ codeUnderReviewId: "U3", displayName: "ferry", check: "CD4" }], noFindingByTheScreenChecks: [], failedChecks: [] };

const scratch = prefix => createTemporaryFolder(prefix);

const extractedRunFolder = () => {
  const runFolder = scratch("laminar-covered-helper-run-");
  const base = { [POM]: POM_LINES, [BOOKING]: bookingSource("FULL"), [BOOKING_TEST]: BOOKING_TESTS };
  const change = { [BOOKING]: bookingSource("WAITLISTED") };
  const { repository } = scratchChange(base, change);
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  step.run();
  const reviewed = step.writeTo(runFolder);
  return { runFolder, repository, reviewed };
};

const preparedRunFolder = (covered = coveredWaitlist) => {
  const { runFolder, repository } = extractedRunFolder();
  fs.writeFileSync(path.join(runFolder, "prepare.json"), JSON.stringify({ mode: "REPOSITORY", target: repository, notAnswered: [], counts: { codeUnderReview: 1 }, codeUnderReview: [] }));
  fs.writeFileSync(path.join(runFolder, "merge.json"), JSON.stringify({ groups: [], coveredPaths: [covered], dropped: [], sweep: NO_SWEEP }));
  return runFolder;
};

const coveringTestAt = line => {
  const { runFolder, repository, reviewed } = extractedRunFolder();
  const places = new AbstractionsAtPlaces(runFolder, repository, reviewed.abstractionsOfTheChange);
  const covering = places.resolveCoveringTestPlace({ file: BOOKING_TEST, line });
  fs.rmSync(runFolder, { recursive: true, force: true });
  return covering;
};

const draftLinesOf = covered => buildDraftLinesText(
  { mode: "REPOSITORY", target: "/tmp/laminar-review/ferry", rules: {}, items: [], coveredPaths: [buildDraftLinesOfCoveredPath(covered, { readLines: () => [] })] },
  { draftFile: "/tmp/laminar-review/ferry-run/draft.md", draftText: "", draftLinesFile: "/tmp/laminar-review/ferry-run/draft-lines.md" },
);

const renderedWith = covered => {
  const runFolder = preparedRunFolder(covered);
  const verdictsFile = path.join(runFolder, "verdicts.json");
  fs.writeFileSync(verdictsFile, JSON.stringify({ verdicts: [], refutations: [{ possibleFinding: 1, answer: "not refuted", line: `${BOOKING_TEST}:${HELPER_LINE}`, rule: "", reason: "The helper books a seat through the booking." }], notVerified: [] }));
  new RenderStep(runFolder, verdictsFile).run().writeTo();
  const out = {
    review: fs.readFileSync(path.join(runFolder, "review.md"), "utf8"),
    evidence: fs.readFileSync(path.join(runFolder, "review-evidence.md"), "utf8"),
  };
  fs.rmSync(runFolder, { recursive: true, force: true });
  return out;
};

test.after(removeScratchRepositories);

test("should leave the helper as the covering test with the tests that call it when more than 1 test calls the helper", () => {
  // when
  const covering = coveringTestAt(HELPER_LINE);

  // then
  assert.equal(covering.displayName, THE_HELPER);
  assert.deepEqual(covering.calledByTests, [THE_WRONG_TEST, THE_RIGHT_TEST]);
});

test("should name the only test that calls the helper as the covering test", () => {
  // when
  const covering = coveringTestAt(HELPER_OF_ONE_TEST_LINE);

  // then
  assert.equal(covering.displayName, THE_RIGHT_TEST);
  assert.equal(covering.calledByTests, undefined);
});

test("should name the test itself as the covering test when the line lies in the test", () => {
  // when
  const covering = coveringTestAt(WAITLIST_TEST_LINE);

  // then
  assert.equal(covering.displayName, THE_RIGHT_TEST);
});

test("should list the tests that call the helper under the test of a covered path in the draft lines", () => {
  // given
  const covered = { ...coveredWaitlist, test: { file: BOOKING_TEST, line: HELPER_LINE, displayName: THE_HELPER, calledByTests: [THE_WRONG_TEST, THE_RIGHT_TEST] } };

  // when
  const text = draftLinesOf(covered);

  // then
  assert.ok(text.includes(`Test: \`${THE_HELPER}\`\nCalled by tests: \`${THE_WRONG_TEST}\`, \`${THE_RIGHT_TEST}\`\nCheck: CD4`));
});

test("should write no called by tests line for a covered path whose test is a test", () => {
  // when
  const text = draftLinesOf(coveredWaitlist);

  // then
  assert.doesNotMatch(text, /Called by tests/);
});

test("should keep a covered path on a helper of several tests under already covered with the calling tests when the refuter does not refute it", () => {
  // given
  const covered = { ...coveredWaitlist, test: { file: BOOKING_TEST, line: HELPER_LINE, displayName: THE_HELPER, calledByTests: [THE_WRONG_TEST, THE_RIGHT_TEST] } };

  // when
  const out = renderedWith(covered);

  // then
  assert.doesNotMatch(out.review, /Integration Test Needed/);
  assert.ok(out.review.includes(`- \`FerryBooking#book\` by \`${THE_HELPER}\``));
  assert.ok(out.evidence.includes(`  A helper that 2 tests call: \`${THE_WRONG_TEST}\`, \`${THE_RIGHT_TEST}\``));
});
