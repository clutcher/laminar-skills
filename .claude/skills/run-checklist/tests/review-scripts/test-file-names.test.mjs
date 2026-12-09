import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { WalkedExtract } from "./scratch-change.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { IoRuleCache } = await import(path.join(scripts, "review/prepare/io/IoRuleCache.mjs"));
const { MergeStep } = await import(path.join(scripts, "review/merge/MergeStep.mjs"));
const { RenderStep } = await import(path.join(scripts, "review/render/RenderStep.mjs"));

const MAIN = "berth-booking/src/main/java/org/harbour/berthing";
const TESTS = "berth-booking/src/test/java/org/harbour/berthing";
const BOOKING_MAIN = `${MAIN}/booking`;
const BOOKING_TESTS = `${TESTS}/booking`;

const javaClass = (packageName, name) => [`package ${packageName};`, "", `public class ${name} {`, "", "    public int hours() {", "        return 8;", "    }", "}"];

const javaTest = (packageName, name) => [
  `package ${packageName};`,
  "",
  "import org.junit.jupiter.api.Test;",
  "",
  `class ${name} {`,
  "",
  "    @Test",
  "    void shouldChargeTheWeekendRateWhenTheBerthIsBookedOnSaturday() {",
  "        // given",
  "        BerthTariff tariff = new BerthTariff();",
  "",
  "        // when",
  "        int hours = tariff.hours();",
  "",
  "        // then",
  "        org.junit.jupiter.api.Assertions.assertEquals(8, hours);",
  "    }",
  "}",
];

const BOOKING_BASE = {
  [`${BOOKING_MAIN}/BerthBooking.java`]: javaClass("org.harbour.berthing.booking", "BerthBooking"),
  [`${BOOKING_MAIN}/BerthTariff.java`]: javaClass("org.harbour.berthing.booking", "BerthTariff"),
};

const QUAY_TIDES = "quay-web/src/tides";

const QUAY_BASE = {
  [`${QUAY_TIDES}/tide-table.ts`]: ["export function countHighTides(): number {", "  return 2;", "}"],
};

const typeScriptSpec = () => ["import { countHighTides } from \"./tide-table\";", "", "it(\"should count two high tides when the day is regular\", () => {", "  expect(countHighTides()).toBe(2);", "});"];

const writeAll = (repository, files) => {
  for (const [given, lines] of Object.entries(files)) {
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  }
};

const repositoryWith = (base, change) => {
  const repository = createTemporaryFolder("laminar-test-file-names-test-");
  const git = (...args) => execFileSync("git",
    ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com", ...args],
    { cwd: repository, stdio: ["ignore", "pipe", "pipe"] });
  git("init", "--quiet", "--initial-branch=main");
  writeAll(repository, base);
  git("add", "-A");
  git("commit", "--quiet", "-m", "feat: add the berth tariff");
  git("checkout", "--quiet", "-b", "change");
  writeAll(repository, change);
  git("add", "-A");
  git("commit", "--quiet", "-m", "test: cover the weekend rate");
  return repository;
};

const reviewedWithNoJudgeFinding = repository => {
  const runFolder = createTemporaryFolder("laminar-test-file-names-run-");
  const walked = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  walked.run();
  const written = walked.writeTo(runFolder);
  new PrepareStep(written, { ruleCache: new IoRuleCache(path.join(runFolder, "rules")) }).run().writeTo(runFolder);
  fs.writeFileSync(path.join(runFolder, "returns", "possible-findings.json"), JSON.stringify({ findings: [], covered: [], notRun: [] }));
  fs.writeFileSync(path.join(runFolder, "returns", "verdicts.json"), JSON.stringify({ verifierVerdict: "", verdicts: [] }));
  new MergeStep(runFolder, path.join(runFolder, "returns", "possible-findings.json"), { ruleCache: new IoRuleCache(path.join(runFolder, "rules")) }).run().writeTo();
  new RenderStep(runFolder, path.join(runFolder, "returns", "verdicts.json")).run().writeTo();
  const read = name => fs.readFileSync(path.join(runFolder, name), "utf8");
  const reported = { review: read("review.md"), sarif: JSON.parse(read("review.sarif")) };
  fs.rmSync(runFolder, { recursive: true, force: true });
  fs.rmSync(repository, { recursive: true, force: true });
  return reported;
};

const listRuleIdsWithTheirFiles = sarif => sarif.runs[0].results.map(result => [result.ruleId, result.locations[0].physicalLocation.artifactLocation.uri]);

test("should tell a test that names its class after the behavior to put the class first when it mirrors the folder of that class", () => {
  // given
  const weekendTest = `${BOOKING_TESTS}/WeekendBerthTariffTest.java`;
  const repository = repositoryWith(BOOKING_BASE, { [weekendTest]: javaTest("org.harbour.berthing.booking", "WeekendBerthTariffTest") });

  // when
  const reported = reviewedWithNoJudgeFinding(repository);

  // then
  assert.match(reported.review, /`WeekendBerthTariffTest\.java` names `BerthTariff` after its start: put `BerthTariff` first and the behavior after it/);
  assert.deepEqual(listRuleIdsWithTheirFiles(reported.sarif), [["S2", weekendTest]]);
});

test("should tell a test beside its code to put the file name first when the name holds it after another word", () => {
  // given
  const weekendSpec = `${QUAY_TIDES}/weekend-tide-table.spec.ts`;
  const repository = repositoryWith(QUAY_BASE, { [weekendSpec]: typeScriptSpec() });

  // when
  const reported = reviewedWithNoJudgeFinding(repository);

  // then
  assert.match(reported.review, /`weekend-tide-table\.spec\.ts` names `tide-table` after its start: put `tide-table` first/);
});

test("should tell a test to start with the name of the file it tests when it names no class of the mirrored folder", () => {
  // given
  const pilotTest = `${BOOKING_TESTS}/PilotBoardingTest.java`;
  const repository = repositoryWith(BOOKING_BASE, { [pilotTest]: javaTest("org.harbour.berthing.booking", "PilotBoardingTest") });

  // when
  const reported = reviewedWithNoJudgeFinding(repository);

  // then
  assert.match(reported.review, /`PilotBoardingTest\.java` names no file of its folder or of the folder it mirrors: start the test name with the name of the file it tests/);
  assert.deepEqual(listRuleIdsWithTheirFiles(reported.sarif), [["S2", pilotTest]]);
});

test("should not judge the name of a test in a feature folder that mirrors no folder of production code", () => {
  // given
  const journeyTest = `${TESTS}/journeys/WeekendBerthTariffJourneyTest.java`;
  const repository = repositoryWith(BOOKING_BASE, { [journeyTest]: javaTest("org.harbour.berthing.journeys", "WeekendBerthTariffJourneyTest") });

  // when
  const reported = reviewedWithNoJudgeFinding(repository);

  // then
  assert.doesNotMatch(reported.review, /WeekendBerthTariffJourneyTest\.java` names/);
});

test("should not judge the name of a test that starts with the class it tests and then names the behavior", () => {
  // given
  const tariffTest = `${BOOKING_TESTS}/BerthTariffWeekendTest.java`;
  const repository = repositoryWith(BOOKING_BASE, { [tariffTest]: javaTest("org.harbour.berthing.booking", "BerthTariffWeekendTest") });

  // when
  const reported = reviewedWithNoJudgeFinding(repository);

  // then
  assert.doesNotMatch(reported.review, /BerthTariffWeekendTest\.java` names/);
});

test("should not judge the name of a test whose body alone the change edits", () => {
  // given
  const weekendTest = `${BOOKING_TESTS}/WeekendBerthTariffTest.java`;
  const editedBody = javaTest("org.harbour.berthing.booking", "WeekendBerthTariffTest").map(line => line.replace("assertEquals(8", "assertEquals(9"));
  const repository = repositoryWith({ ...BOOKING_BASE, [weekendTest]: javaTest("org.harbour.berthing.booking", "WeekendBerthTariffTest") }, { [weekendTest]: editedBody });

  // when
  const reported = reviewedWithNoJudgeFinding(repository);

  // then
  assert.doesNotMatch(reported.review, /WeekendBerthTariffTest\.java` names/);
});

const GREENHOUSE_BASE = {
  "greenhouse/app.py": ["def start():", "    return 'open'"],
  "greenhouse/watering/watering_plan.py": ["def litres_per_bed():", "    return 4"],
};

const pythonTest = () => ["from greenhouse.watering.watering_plan import litres_per_bed", "", "def test_should_give_four_litres_when_the_bed_is_dry():", "    # given", "    bed = 'dry'", "    # when", "    litres = litres_per_bed()", "    # then", "    assert litres == 4"];

test("should not judge the name of a test in a flat test folder when the name starts with a file below the mirror folder after its kind word", () => {
  // given
  const repository = repositoryWith(GREENHOUSE_BASE, { "greenhouse/tests/test_unit_watering_plan.py": pythonTest() });

  // when
  const reported = reviewedWithNoJudgeFinding(repository);

  // then
  assert.doesNotMatch(reported.review, /test_unit_watering_plan\.py` names/);
});

test("should tell a test in a flat test folder to put the file first when the name holds a file below the mirror folder after its kind word and the behavior", () => {
  // given
  const repository = repositoryWith(GREENHOUSE_BASE, { "greenhouse/tests/test_api_weekend_watering_plan.py": pythonTest() });

  // when
  const reported = reviewedWithNoJudgeFinding(repository);

  // then
  assert.match(reported.review, /`test_api_weekend_watering_plan\.py` names `watering_plan` after its start: put `watering_plan` first/);
});

test("should still tell an app-level test in a flat test folder to start with a file when it is named for the app folder", () => {
  // given
  const repository = repositoryWith(GREENHOUSE_BASE, { "greenhouse/tests/test_api_greenhouse_health.py": pythonTest() });

  // when
  const reported = reviewedWithNoJudgeFinding(repository);

  // then
  assert.match(reported.review, /`test_api_greenhouse_health\.py` names no file of its folder or of the folder it mirrors/);
});

const REGATTA_BASE = {
  "regatta/__init__.py": [""],
  "regatta/scoring/__init__.py": [""],
  "regatta/scoring/speed.py": ["class BoatSpeedCalculator:", "    def knots(self):", "        return 7"],
};

const speedTest = () => ["from regatta.scoring.speed import BoatSpeedCalculator", "", "def test_should_give_seven_knots_when_the_wind_is_steady():", "    # given", "    calculator = BoatSpeedCalculator()", "    # when", "    knots = calculator.knots()", "    # then", "    assert knots == 7"];

test("should not judge the name of a test that starts with a class its mirror folder declares in a file of another name", () => {
  // given
  const repository = repositoryWith(REGATTA_BASE, { "tests/scoring/test_boat_speed_calculator.py": speedTest() });

  // when
  const reported = reviewedWithNoJudgeFinding(repository);

  // then
  assert.doesNotMatch(reported.review, /test_boat_speed_calculator\.py` names/);
});

test("should name the class and not the shorter file stem inside it when a test holds the class after its start", () => {
  // given
  const repository = repositoryWith(REGATTA_BASE, { "tests/scoring/test_night_boat_speed_calculator.py": speedTest() });

  // when
  const reported = reviewedWithNoJudgeFinding(repository);

  // then
  assert.match(reported.review, /`test_night_boat_speed_calculator\.py` names `BoatSpeedCalculator` after its start: put `BoatSpeedCalculator` first/);
});

test("should not count a type nested inside a class as a name a test may start with", () => {
  // given
  const priceSheet = [`package org.harbour.berthing.booking;`, "", "public class BerthPriceSheet {", "", "    public record Entry(String berth, int price) {", "    }", "}"];
  const entryTest = `${BOOKING_TESTS}/EntryRoundingTest.java`;
  const repository = repositoryWith({ ...BOOKING_BASE, [`${BOOKING_MAIN}/BerthPriceSheet.java`]: priceSheet }, { [entryTest]: javaTest("org.harbour.berthing.booking", "EntryRoundingTest") });

  // when
  const reported = reviewedWithNoJudgeFinding(repository);

  // then
  assert.match(reported.review, /`EntryRoundingTest\.java` names no file of its folder or of the folder it mirrors/);
});
