import test, { after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader, TestCode } = await import(path.join(scripts, "code/index.mjs"));
const { ReviewedFiles } = await import(path.join(scripts, "review/prepare/abstractions/ReviewedFiles.mjs"));

const FARE_CALCULATOR = [
  "pub fn fare_for(distance_km: u32) -> u32 {",
  "    BASE_FARE + distance_km * PRICE_PER_KM",
  "}",
  "",
  "#[cfg(test)]",
  "mod tests {",
  "    use super::*;",
  "",
  "    #[test]",
  "    fn charges_the_base_fare_for_a_short_ride() {",
  "        assert_eq!(fare_for(0), BASE_FARE);",
  "    }",
  "}",
];

const PASSENGER_TEST = [
  "class PassengerTest {",
  "  void boardsWithACheckIn() {}",
  "}",
];

const FARE_FILE = "src/fare.rs";

const PASSENGER_TEST_FILE = "src/test/java/PassengerTest.java";

const BASE = { "README.md": ["# Fare service"] };

const reviewedFilesOfTheNamedFiles = () => {
  const { repository } = scratchChange(BASE, { [FARE_FILE]: FARE_CALCULATOR, [PASSENGER_TEST_FILE]: PASSENGER_TEST });
  return new ReviewedFiles(ChangeReader.createFromRevisions(repository, "main...change", [], []));
};

after(removeScratchRepositories);

test("should list every added line of a new fare calculator and none for a file outside the change", () => {
  // given
  const reviewedFiles = reviewedFilesOfTheNamedFiles();

  // when
  const addedToTheFareCalculator = reviewedFiles.readAddedLines(FARE_FILE);
  const addedToTheTicketDesk = reviewedFiles.readAddedLines("src/ticket_desk.rs");

  // then
  assert.deepEqual([...addedToTheFareCalculator].sort((left, right) => left - right), FARE_CALCULATOR.map((_, index) => index + 1));
  assert.equal(addedToTheTicketDesk.size, 0);
});

test("should read the inline test module of the fare calculator as test code and its fare rule as production code", () => {
  // given
  const reviewedFiles = reviewedFilesOfTheNamedFiles();
  const testCode = new TestCode(filePath => reviewedFiles.readFileLines(filePath));

  // when
  const fareRule = testCode.isTestCode(FARE_FILE, { from: 2 });
  const inlineTest = testCode.isTestCode(FARE_FILE, { from: 11 });
  const passengerTest = testCode.isTestCode(PASSENGER_TEST_FILE, null);

  // then
  assert.equal(fareRule, false);
  assert.equal(inlineTest, true);
  assert.equal(passengerTest, true);
});

test("should hold the lines and the file of each changed path and nothing for a path outside the change", () => {
  // given
  const reviewedFiles = reviewedFilesOfTheNamedFiles();

  // when
  const changedPaths = reviewedFiles.collectChangedPaths();
  const fareLines = reviewedFiles.readFileLines(FARE_FILE);
  const ticketDeskLines = reviewedFiles.readFileLines("src/ticket_desk.rs");

  // then
  assert.deepEqual([...changedPaths].sort(), [FARE_FILE, PASSENGER_TEST_FILE].sort());
  assert.deepEqual(fareLines.slice(0, FARE_CALCULATOR.length), FARE_CALCULATOR);
  assert.equal(reviewedFiles.holds(FARE_FILE), true);
  assert.equal(ticketDeskLines, null);
  assert.equal(reviewedFiles.findFileAt("src/ticket_desk.rs"), null);
});
