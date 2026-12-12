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

const MAIN = "berth-booking/src/main/java/org/harbour/berthing";
const TESTS = "berth-booking/src/test/java/org/harbour/berthing";

const javaClass = (packageName, name) => [`package ${packageName};`, "", `public class ${name} {`, "", "    public int hours() {", "        return 8;", "    }", "}"];

const javaTest = (packageName, name, expectedHours) => [
  `package ${packageName};`,
  "",
  "import org.junit.jupiter.api.Test;",
  "",
  `class ${name} {`,
  "",
  "    @Test",
  "    void shouldBookTheBerthForAFullShiftWhenTheCalendarIsFree() {",
  "        // given",
  "        BerthCalendar calendar = new BerthCalendar();",
  "",
  "        // when",
  "        int hours = calendar.hours();",
  "",
  "        // then",
  `        org.junit.jupiter.api.Assertions.assertEquals(${expectedHours}, hours);`,
  "    }",
  "}",
];

const BERTHING_BASE = {
  [`${MAIN}/BerthCalendar.java`]: javaClass("org.harbour.berthing", "BerthCalendar"),
  [`${TESTS}/calendar/BerthCalendarTest.java`]: javaTest("org.harbour.berthing.calendar", "BerthCalendarTest", 8),
};

const writeAll = (repository, files) => {
  for (const [given, lines] of Object.entries(files)) {
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  }
};

const repositoryWith = (base, change) => {
  const repository = createTemporaryFolder("laminar-test-folder-modules-test-");
  const git = (...args) => execFileSync("git",
    ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com",...args],
    { cwd: repository, stdio: ["ignore", "pipe", "pipe"] });
  git("init", "--quiet", "--initial-branch=main");
  writeAll(repository, base);
  git("add", "-A");
  git("commit", "--quiet", "-m", "feat: add the berth calendar");
  git("checkout", "--quiet", "-b", "change");
  writeAll(repository, change);
  git("add", "-A");
  git("commit", "--quiet", "-m", "feat: add the berth booking");
  return repository;
};

const extractedFrom = repository => {
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  const tree = step.run();
  const folder = createTemporaryFolder("laminar-test-folder-modules-run-");
  const written = step.writeTo(folder, tree);
  fs.rmSync(folder, { recursive: true, force: true });
  return written;
};

const moduleJudgeCallsAt = (extracted, folder) => new PrepareStep(extracted).run().codeUnderReview
  .filter(codeUnderReview => codeUnderReview.judgeType === "judge-simplicity-module" && codeUnderReview.path === folder);

test("should send a created test folder to the module judge when it holds tests beside their support", () => {
  // given
  const booking = `${TESTS}/booking`;
  const repository = repositoryWith(BERTHING_BASE, {
    [`${MAIN}/BerthBooking.java`]: javaClass("org.harbour.berthing", "BerthBooking"),
    [`${booking}/BerthBookingTest.java`]: javaTest("org.harbour.berthing.booking", "BerthBookingTest", 8),
    [`${booking}/BookingCommandTest.java`]: javaTest("org.harbour.berthing.booking", "BookingCommandTest", 8),
    [`${booking}/BerthBookingBuilder.java`]: javaClass("org.harbour.berthing.booking", "BerthBookingBuilder"),
    [`${booking}/FakeHarbourMaster.java`]: javaClass("org.harbour.berthing.booking", "FakeHarbourMaster"),
  });

  // when
  const judgeCalls = moduleJudgeCallsAt(extractedFrom(repository), booking);

  // then
  assert.deepEqual(judgeCalls.map(codeUnderReview => codeUnderReview.checks.map(check => check.id).join(",")), ["S2,S5"]);
  fs.rmSync(repository, { recursive: true, force: true });
});

const BOOKING_MAIN = `${MAIN}/booking`;

const BOOKING_TESTS = `${TESTS}/booking`;

const BOOKING_BASE = {
  [`${BOOKING_MAIN}/BerthBooking.java`]: javaClass("org.harbour.berthing.booking", "BerthBooking"),
  [`${BOOKING_MAIN}/BerthTariff.java`]: javaClass("org.harbour.berthing.booking", "BerthTariff"),
};

const goFile = (packageName, lines) => [`package ${packageName}`, "", ...lines];

const TIDE_SCHEDULE = "tide-planner/schedule";

const TIDE_BASE = {
  [`${TIDE_SCHEDULE}/slot.go`]: goFile("schedule", ["func SlotHours() int {", "\treturn 6", "}"]),
};

const QUAY_TIDES = "quay-web/src/tides";

const QUAY_BASE = {
  [`${QUAY_TIDES}/tide-table.ts`]: ["export function countHighTides(): number {", "  return 2;", "}"],
};

test("should not send a test folder to the module judge when its tests mirror the folders of the classes they test", () => {
  // given
  const repository = repositoryWith(BOOKING_BASE, {
    [`${BOOKING_TESTS}/BerthBookingTest.java`]: javaTest("org.harbour.berthing.booking", "BerthBookingTest", 8),
    [`${BOOKING_TESTS}/BerthTariffTest.java`]: javaTest("org.harbour.berthing.booking", "BerthTariffTest", 8),
  });

  // when
  const judgeCalls = moduleJudgeCallsAt(extractedFrom(repository), BOOKING_TESTS);

  // then
  assert.deepEqual(judgeCalls, []);
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should not send a folder to the module judge when a Go test is added beside the file it tests", () => {
  // given
  const repository = repositoryWith(TIDE_BASE, {
    [`${TIDE_SCHEDULE}/slot_test.go`]: goFile("schedule", ["import \"testing\"", "", "func TestShouldOpenASixHourSlotWhenTheTideIsHigh(t *testing.T) {", "\tif SlotHours() != 6 {", "\t\tt.Fail()", "\t}", "}"]),
  });

  // when
  const judgeCalls = moduleJudgeCallsAt(extractedFrom(repository), TIDE_SCHEDULE);

  // then
  assert.deepEqual(judgeCalls, []);
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should not send a folder to the module judge when a TypeScript spec is added beside the file it tests", () => {
  // given
  const repository = repositoryWith(QUAY_BASE, {
    [`${QUAY_TIDES}/tide-table.spec.ts`]: ["import { countHighTides } from \"./tide-table\";", "", "it(\"should count two high tides when the day is regular\", () => {", "  expect(countHighTides()).toBe(2);", "});"],
  });

  // when
  const judgeCalls = moduleJudgeCallsAt(extractedFrom(repository), QUAY_TIDES);

  // then
  assert.deepEqual(judgeCalls, []);
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should not send a test folder to the module judge when several test files each name the class and then its behavior", () => {
  // given
  const repository = repositoryWith(BOOKING_BASE, {
    [`${BOOKING_TESTS}/BerthBookingReserveTest.java`]: javaTest("org.harbour.berthing.booking", "BerthBookingReserveTest", 8),
    [`${BOOKING_TESTS}/BerthBookingCancelTest.java`]: javaTest("org.harbour.berthing.booking", "BerthBookingCancelTest", 8),
  });

  // when
  const judgeCalls = moduleJudgeCallsAt(extractedFrom(repository), BOOKING_TESTS);

  // then
  assert.deepEqual(judgeCalls, []);
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should send a test folder to the module judge when a test names no class of the mirrored folder", () => {
  // given
  const repository = repositoryWith(BOOKING_BASE, {
    [`${BOOKING_TESTS}/BerthBookingTest.java`]: javaTest("org.harbour.berthing.booking", "BerthBookingTest", 8),
    [`${BOOKING_TESTS}/PilotBoardingTest.java`]: javaTest("org.harbour.berthing.booking", "PilotBoardingTest", 8),
  });

  // when
  const judgeCalls = moduleJudgeCallsAt(extractedFrom(repository), BOOKING_TESTS);

  // then
  assert.equal(judgeCalls.length, 1);
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should send a test folder to the module judge when a builder lies loose beside its tests", () => {
  // given
  const repository = repositoryWith(BOOKING_BASE, {
    [`${BOOKING_TESTS}/BerthBookingTest.java`]: javaTest("org.harbour.berthing.booking", "BerthBookingTest", 8),
    [`${BOOKING_TESTS}/BerthBookingBuilder.java`]: javaClass("org.harbour.berthing.booking", "BerthBookingBuilder"),
  });

  // when
  const judgeCalls = moduleJudgeCallsAt(extractedFrom(repository), BOOKING_TESTS);

  // then
  assert.equal(judgeCalls.length, 1);
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should not send a test folder to the module judge when its builder sits in a support folder of its own", () => {
  // given
  const repository = repositoryWith(BOOKING_BASE, {
    [`${BOOKING_TESTS}/BerthBookingTest.java`]: javaTest("org.harbour.berthing.booking", "BerthBookingTest", 8),
    [`${BOOKING_TESTS}/support/BerthBookingBuilder.java`]: javaClass("org.harbour.berthing.booking.support", "BerthBookingBuilder"),
  });

  // when
  const judgeCalls = moduleJudgeCallsAt(extractedFrom(repository), BOOKING_TESTS);

  // then
  assert.deepEqual(judgeCalls, []);
  fs.rmSync(repository, { recursive: true, force: true });
});

const TARIFF_BASE = {
  ...BOOKING_BASE,
  [`${BOOKING_TESTS}/BerthBookingTest.java`]: javaTest("org.harbour.berthing.booking", "BerthBookingTest", 8),
};

const TARIFF_MAIN = `${BOOKING_MAIN}/tariff`;

const TARIFF_TESTS = `${BOOKING_TESTS}/tariff`;

test("should not send a test folder to the module judge when it only gains a created subfolder that mirrors the folder of the class it tests", () => {
  // given
  const repository = repositoryWith(TARIFF_BASE, {
    [`${TARIFF_MAIN}/HarbourDues.java`]: javaClass("org.harbour.berthing.booking.tariff", "HarbourDues"),
    [`${TARIFF_TESTS}/HarbourDuesTest.java`]: javaTest("org.harbour.berthing.booking.tariff", "HarbourDuesTest", 8),
  });

  // when
  const judgeCalls = moduleJudgeCallsAt(extractedFrom(repository), BOOKING_TESTS);

  // then
  assert.deepEqual(judgeCalls, []);
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should send a test folder to the module judge when its created subfolder holds a builder loose beside its tests", () => {
  // given
  const repository = repositoryWith(TARIFF_BASE, {
    [`${TARIFF_MAIN}/HarbourDues.java`]: javaClass("org.harbour.berthing.booking.tariff", "HarbourDues"),
    [`${TARIFF_TESTS}/HarbourDuesTest.java`]: javaTest("org.harbour.berthing.booking.tariff", "HarbourDuesTest", 8),
    [`${TARIFF_TESTS}/HarbourDuesBuilder.java`]: javaClass("org.harbour.berthing.booking.tariff", "HarbourDuesBuilder"),
  });

  // when
  const judgeCalls = moduleJudgeCallsAt(extractedFrom(repository), BOOKING_TESTS);

  // then
  assert.equal(judgeCalls.length, 1);
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should send a test folder to the module judge when its created subfolder names no class of the mirrored folder", () => {
  // given
  const repository = repositoryWith(TARIFF_BASE, {
    [`${TARIFF_MAIN}/HarbourDues.java`]: javaClass("org.harbour.berthing.booking.tariff", "HarbourDues"),
    [`${TARIFF_TESTS}/PilotBoardingTest.java`]: javaTest("org.harbour.berthing.booking.tariff", "PilotBoardingTest", 8),
  });

  // when
  const judgeCalls = moduleJudgeCallsAt(extractedFrom(repository), BOOKING_TESTS);

  // then
  assert.equal(judgeCalls.length, 1);
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should not send a test folder to the module judge when the change does not touch it", () => {
  // given
  const repository = repositoryWith(BERTHING_BASE, { [`${MAIN}/BerthBooking.java`]: javaClass("org.harbour.berthing", "BerthBooking") });

  // when
  const judgeCalls = moduleJudgeCallsAt(extractedFrom(repository), `${TESTS}/calendar`);

  // then
  assert.deepEqual(judgeCalls, []);
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should not send a test folder to the module judge when the change only edits the body of a test inside it", () => {
  // given
  const calendar = `${TESTS}/calendar`;
  const repository = repositoryWith(BERTHING_BASE, { [`${calendar}/BerthCalendarTest.java`]: javaTest("org.harbour.berthing.calendar", "BerthCalendarTest", 9) });

  // when
  const judgeCalls = moduleJudgeCallsAt(extractedFrom(repository), calendar);

  // then
  assert.deepEqual(judgeCalls, []);
  fs.rmSync(repository, { recursive: true, force: true });
});

const moduleJudgeFileListAt = (extracted, folder) => moduleJudgeCallsAt(extracted, folder)
  .flatMap(codeUnderReview => codeUnderReview.slice.sections)
  .filter(section => section.section === "fileList" || section.section === "childCount")
  .flatMap(section => section.lines);

test("should leave a test beside the file it tests out of the module judge's view of a production folder", () => {
  // given
  const repository = repositoryWith(QUAY_BASE, {
    [`${QUAY_TIDES}/tide-table.ts`]: ["export function countHighTides(): number {", "  return 3;", "}"],
    [`${QUAY_TIDES}/tide-alarm.ts`]: ["export function soundTheTideAlarm(): string {", "  return \"high tide\";", "}"],
    [`${QUAY_TIDES}/tide-table.spec.ts`]: ["import { countHighTides } from \"./tide-table\";", "", "it(\"should count three high tides when the moon is full\", () => {", "  expect(countHighTides()).toBe(3);", "});"],
  });

  // when
  const fileList = moduleJudgeFileListAt(extractedFrom(repository), QUAY_TIDES);

  // then
  assert.deepEqual(fileList, ["children: 2 · files: 2 · folders: 0", `${QUAY_TIDES}/tide-alarm.ts`, `${QUAY_TIDES}/tide-table.ts`]);
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should keep a test that names no file of its folder in the module judge's view of a production folder", () => {
  // given
  const repository = repositoryWith(QUAY_BASE, {
    [`${QUAY_TIDES}/tide-alarm.ts`]: ["export function soundTheTideAlarm(): string {", "  return \"high tide\";", "}"],
    [`${QUAY_TIDES}/harbour-closing.spec.ts`]: ["import { soundTheTideAlarm } from \"./tide-alarm\";", "", "it(\"should sound the alarm when the harbour closes\", () => {", "  expect(soundTheTideAlarm()).toBe(\"high tide\");", "});"],
  });

  // when
  const fileList = moduleJudgeFileListAt(extractedFrom(repository), QUAY_TIDES);

  // then
  assert.ok(fileList.includes(`${QUAY_TIDES}/harbour-closing.spec.ts`));
  fs.rmSync(repository, { recursive: true, force: true });
});
