import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { planTheReviewOfTheRepository } from "./review-of-a-change-fixture.mjs";
import { listCodeUnderReview } from "./code-under-review-of-a-review.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { listChangedMethods, listLinesOfATestPlan, listTestPlansOfTheApplication, readApplicationOf } = await import(path.join(scripts, "review/judges/TestPlans.mjs"));
const { listScreenFields } = await import(path.join(scripts, "review/judges/ScreenGates.mjs"));
const { formatSliceLine } = await import(path.join(scripts, "review/judges/messages/SliceSections.mjs"));
const { JudgedAbstraction } = await import(path.join(scripts, "review/judges/JudgedAbstraction.mjs"));
const { TargetAbstractionIds } = await import(path.join(scripts, "abstractions/TargetAbstractionIds.mjs"));
const { readLanguageFamily } = await import(path.join(scripts, "code/inputs/source/drivers/LanguageRegistry.mjs"));

const FERRY_MAIN = "ferry/src/main/java/com/example/ferry";
const FERRY_TESTS = "ferry/src/test/java/com/example/ferry";
const FARE_TABLE = `${FERRY_MAIN}/booking/FareTable.java`;
const SEAT_ALLOCATOR = `${FERRY_MAIN}/booking/SeatAllocator.java`;
const CROSSING = `${FERRY_MAIN}/booking/Crossing.java`;
const CROSSING_DESK_TEST = `${FERRY_TESTS}/booking/CrossingDeskTest.java`;
const SEAT_ALLOCATOR_TEST = `${FERRY_TESTS}/booking/SeatAllocatorTest.java`;
const FARE_BADGE = "ferry-web/src/fareBadge.ts";

const FARE_TABLE_BEFORE = [
  "package com.example.ferry.booking;",
  "",
  "public class FareTable {",
  "",
  "    public String routeNameOf(String routeCode) {",
  "        return \"Kelmar Harbour to Ostvik\";",
  "    }",
  "",
  "    public int fareCentsFor(String routeCode) {",
  "        return 1850;",
  "    }",
  "}",
];

const FARE_TABLE_AFTER = [
  "package com.example.ferry.booking;",
  "",
  "public class FareTable {",
  "",
  "    public String routeNameOf(String routeCode) {",
  "        return \"Kelmar Harbour to Ostvik\";",
  "    }",
  "",
  "    public int fareCentsFor(String routeCode) {",
  "        if (routeCode.equals(\"KH-OS-NIGHT\")) {",
  "            return 2400;",
  "        }",
  "        return 1850;",
  "    }",
  "}",
];

const SEAT_ALLOCATOR_LINES = [
  "package com.example.ferry.booking;",
  "",
  "public class SeatAllocator {",
  "",
  "    public int lowestFreeSeatOf(int seatsLeft, int capacity) {",
  "        if (seatsLeft == 0) {",
  "            throw new IllegalStateException(\"the crossing is full\");",
  "        }",
  "        return capacity - seatsLeft + 1;",
  "    }",
  "}",
];

const CROSSING_LINES = [
  "package com.example.ferry.booking;",
  "",
  "public record Crossing(String routeCode, String departure, int seatsLeft) {",
  "}",
];

const crossingDeskTestLines = extraTests => [
  "package com.example.ferry.booking;",
  "",
  "class CrossingDeskTest {",
  "",
  "    private final SeatAllocator seatAllocator = new SeatAllocator();",
  "    private final FareTable fareTable = new FareTable();",
  "",
  "    void shouldChargeTheDayFareOfTheRoute() {",
  "        assertThat(fareTable.fareCentsFor(\"KH-OS\")).isEqualTo(1850);",
  "    }",
  ...extraTests,
  "}",
];

const NIGHT_FARE_TEST = [
  "",
  "    void shouldChargeTheNightFareWhenTheCrossingLeavesAfterMidnight() {",
  "        assertThat(fareTable.fareCentsFor(\"KH-OS-NIGHT\")).isEqualTo(2400);",
  "    }",
];

const SEAT_ALLOCATOR_TEST_LINES = [
  "package com.example.ferry.booking;",
  "",
  "class SeatAllocatorTest {",
  "",
  "    void shouldGiveTheLowestFreeSeatWhenSeatsAreLeft() {",
  "        assertThat(new SeatAllocator().lowestFreeSeatOf(3, 40)).isEqualTo(38);",
  "    }",
  "}",
];

const FARE_BADGE_BEFORE = [
  "export class FareBadge {",
  "  labelOf(fareCents: number): string {",
  "    return `${fareCents / 100} EUR`;",
  "  }",
  "}",
];

const FARE_BADGE_AFTER = [
  "export class FareBadge {",
  "  labelOf(fareCents: number): string {",
  "    if (fareCents === 0) {",
  "      return \"free crossing\";",
  "    }",
  "    return `${fareCents / 100} EUR`;",
  "  }",
  "}",
];

const BUILD_FILES = {
  "ferry/pom.xml": ["<project><artifactId>ferry</artifactId></project>"],
  "ferry-web/package.json": ["{ \"name\": \"ferry-web\", \"scripts\": { \"test\": \"vitest\" } }"],
};

const FERRY_BASE = {
  [FARE_TABLE]: FARE_TABLE_BEFORE,
  [CROSSING_DESK_TEST]: crossingDeskTestLines([]),
  [FARE_BADGE]: FARE_BADGE_BEFORE,
};

const FERRY_CHANGE = {
  [FARE_TABLE]: FARE_TABLE_AFTER,
  [SEAT_ALLOCATOR]: SEAT_ALLOCATOR_LINES,
  [CROSSING]: CROSSING_LINES,
  [CROSSING_DESK_TEST]: crossingDeskTestLines(NIGHT_FARE_TEST),
  [SEAT_ALLOCATOR_TEST]: SEAT_ALLOCATOR_TEST_LINES,
  [FARE_BADGE]: FARE_BADGE_AFTER,
};

const writeAll = (repository, files) => {
  for (const [given, lines] of Object.entries(files)) {
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  }
};

const foldersToRemove = [];

test.after(() => {
  for (const folder of foldersToRemove) fs.rmSync(folder, { recursive: true, force: true });
});

const repositoryOf = (base, change) => {
  const repository = createTemporaryFolder("laminar-test-plan-");
  foldersToRemove.push(repository);
  const git = (...args) => execFileSync("git",
    ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com", ...args],
    { cwd: repository, stdio: ["ignore", "pipe", "pipe"] });
  git("init", "--quiet", "--initial-branch=main");
  writeAll(repository, base);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the base state");
  git("checkout", "--quiet", "-b", "change");
  writeAll(repository, change);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the change under review");
  return repository;
};

// The lines of 1 class as the message of its test plan shows them, without the instruction of the plan itself.
const createBoundary = (id, index, text, given) => {
  const judged = new JudgedAbstraction(new TargetAbstractionIds([id]), given);
  const mark = `B${index + 1}`;
  const block = text.slice(text.indexOf(`#### ${mark} · class `)).split("\n#### ")[0];
  const testMarks = /^Tests: (.*)$/m.exec(block)[1].split(", ");
  return {
    displayName: judged.shownName,
    mark,
    testMarks,
    sliceLines: listLinesOfATestPlan(judged, given).map(line => formatSliceLine(line, "ownLines", judged.path)),
    methods: listChangedMethods(judged, given).map(({ name, changeWord }) => ({ name, changeKind: changeWord })),
  };
};

const createTestPlan = (codeUnderReview, { given }) => {
  const { judgeCall, abstractionIds } = codeUnderReview;
  const testPlansOfTheApplication = listTestPlansOfTheApplication(judgeCall.judgeCall, given);
  const application = readApplicationOf(new JudgedAbstraction(new TargetAbstractionIds([abstractionIds[0]]), given), given);
  return {
    id: codeUnderReview.id,
    checks: codeUnderReview.checks,
    text: codeUnderReview.text,
    application: {
      key: application.key,
      foundByBuildFile: application.isFoundByItsBuildFile,
      boundaryGroup: testPlansOfTheApplication.findIndex(({ id }) => id === codeUnderReview.id) + 1,
      boundaryGroups: testPlansOfTheApplication.length,
    },
    boundaries: abstractionIds.map((id, index) => createBoundary(id, index, codeUnderReview.text, given)),
  };
};

const reviewOf = repository => {
  const review = planTheReviewOfTheRepository(repository);
  return { review, codeUnderReview: listCodeUnderReview(review) };
};

const testPlansOf = ({ review, codeUnderReview }) => codeUnderReview
  .filter(each => each.judgeType === "judge-correctness-test-plan")
  .map(each => createTestPlan(each, review));

const testPlanHolding = (review, displayName) => testPlansOf(review)
  .find(testPlan => testPlan.boundaries.some(boundary => boundary.displayName === displayName));

const boundaryNamed = (testPlan, displayName) => testPlan.boundaries.find(boundary => boundary.displayName === displayName);

const writtenFile = (review, testPlan) => testPlan.text;

const inlineListOf = (review, testPlan, head) => {
  const text = writtenFile(review, testPlan);
  const from = text.indexOf(`\n${head}\n`) + 1;
  return text.slice(from, text.indexOf("\n\n", from) + 1);
};

const ferry = reviewOf(repositoryOf({ ...BUILD_FILES, ...FERRY_BASE }, FERRY_CHANGE));

const ferryWithNoBuildFile = reviewOf(repositoryOf(FERRY_BASE, FERRY_CHANGE));

const ferryPlan = testPlanHolding(ferry, "FareTable");

test("should make 1 test plan call per application where the repository holds 2 build files", () => {
  // given
  const testPlans = testPlansOf(ferry);

  // when
  const applications = testPlans.map(testPlan => [testPlan.application.key, testPlan.application.foundByBuildFile, testPlan.boundaries.map(boundary => boundary.displayName)]);

  // then
  assert.deepEqual(applications, [
    ["ferry", true, ["FareTable", "SeatAllocator"]],
    ["ferry-web", true, ["FareBadge"]],
  ]);
  assert.ok(writtenFile(ferry, ferryPlan).startsWith(`### ${ferryPlan.id} · application \`ferry\`\nApplication: ferry · Language family: jvm\n`));
});

test("should make 1 test plan call per language family where the repository holds no build file", () => {
  // given
  const testPlans = testPlansOf(ferryWithNoBuildFile);

  // when
  const applications = testPlans.map(testPlan => [testPlan.application.key, testPlan.application.foundByBuildFile]);

  // then
  assert.deepEqual(applications, [[readLanguageFamily(FARE_BADGE), false], [readLanguageFamily(FARE_TABLE), false]]);
  assert.ok(writtenFile(ferryWithNoBuildFile, testPlanHolding(ferryWithNoBuildFile, "FareTable")).includes("\nApplication: none found · Language family: jvm\n"));
});

test("should never schedule Test Span or Test Obligation and gate no detection check behind the screen", () => {
  // given
  const selected = ferry.codeUnderReview.flatMap(codeUnderReview => codeUnderReview.checks.map(check => check.id));

  // when
  const gated = ferry.codeUnderReview.flatMap(({ judgeCall }) => judgeCall.checkIds.filter(checkId => listScreenFields(checkId, judgeCall.judgeCall, ferry.review.given).length > 0));

  // then
  assert.ok(!selected.includes("CD1"));
  assert.ok(!selected.includes("CD3"));
  assert.deepEqual(ferryPlan.checks.map(check => check.id), ["CD4", "CD5", "CD6", "CD7"]);
  assert.deepEqual(gated.filter(check => check.startsWith("CD")), []);
});

test("should give a test class no detection call and send each changed test method with its Simplicity questions and Test Behavior to 1 judge", () => {
  // given
  const everyCodeUnderReview = ferry.codeUnderReview;

  // when
  const onTheTestClass = everyCodeUnderReview.filter(codeUnderReview => codeUnderReview.displayName === "SeatAllocatorTest").map(codeUnderReview => [codeUnderReview.judgeType, codeUnderReview.checks.map(check => check.id)]);
  const onTheTestMethod = everyCodeUnderReview.filter(codeUnderReview => codeUnderReview.displayName === "CrossingDeskTest#shouldChargeTheNightFareWhenTheCrossingLeavesAfterMidnight")
    .map(codeUnderReview => [codeUnderReview.judgeType, codeUnderReview.checks.map(check => check.id)]);

  // then
  assert.deepEqual(onTheTestClass, [["judge-simplicity-class", ["S2", "S5"]], ["judge-simplicity-class-inner-abstractions", ["S5"]]]);
  assert.deepEqual(onTheTestMethod, [["judge-correctness-simplicity-test-method", ["S2", "S5", "CD2"]]]);
});

test("should leave out of the test plan a class that declares no method of its own", () => {
  // given
  const displayNames = ferryPlan.boundaries.map(boundary => boundary.displayName);

  // when
  const crossing = displayNames.includes("Crossing");

  // then
  assert.equal(crossing, false);
});

test("should give an existing class only the line that declares it, the lines of its changed methods and the branches on its changed lines", () => {
  // given
  const fareTable = boundaryNamed(ferryPlan, "FareTable");

  // when
  const text = writtenFile(ferry, ferryPlan);

  // then
  assert.ok(fareTable.sliceLines.includes("10:         if (routeCode.equals(\"KH-OS-NIGHT\")) {"));
  assert.ok(!fareTable.sliceLines.some(line => line.includes("routeNameOf")));
  assert.deepEqual(fareTable.methods, [{ name: "fareCentsFor", changeKind: "INTERNALS_CHANGED" }]);
  assert.ok(text.includes(`#### B1 · class \`FareTable\` · the internals of the abstraction changed\nBranches on changed lines: 1 of 1 · lines: 10\nMethods: \`fareCentsFor\` the internals of the abstraction changed\n`));
  assert.ok(text.includes(`path: ${FARE_TABLE}\nSlice:\n\`\`\`\n3: public class FareTable {\n9:     public int fareCentsFor(String routeCode) {\n`));
});

test("should give a created class the whole of its own lines", () => {
  // given
  const seatAllocator = boundaryNamed(ferryPlan, "SeatAllocator");

  // when
  const numbers = seatAllocator.sliceLines.map(line => Number(line.split(":")[0]));

  // then
  assert.equal(numbers[0], 3);
  assert.ok(numbers.includes(SEAT_ALLOCATOR_LINES.length));
});

test("should mark the tests of the change T and name them by the same marks in the names list", () => {
  // given
  const changeFile = inlineListOf(ferry, ferryPlan, "Tests in the change:").trimEnd().split("\n");

  // when
  const names = inlineListOf(ferry, ferryPlan, "Names from the change file:").trimEnd().split("\n");

  // then
  assert.equal(changeFile[0], "Tests in the change:");
  assert.deepEqual(changeFile.slice(1).map(line => line.split(" · ")[0]), [
    `T1. ${SEAT_ALLOCATOR_TEST}`,
    `T2. ${CROSSING_DESK_TEST}`,
  ]);
  assert.deepEqual(names.filter(line => !line.startsWith("    - ")), [
    "Names from the change file:",
    `T1. ${SEAT_ALLOCATOR_TEST}`,
    `T2. ${CROSSING_DESK_TEST}`,
  ]);
  assert.ok(names.includes("    - shouldChargeTheNightFareWhenTheCrossingLeavesAfterMidnight"));
});

test("should write a test linked from 2 boundaries as 1 line that names both", () => {
  // given
  const changeFile = inlineListOf(ferry, ferryPlan, "Tests in the change:").trimEnd().split("\n");

  // when
  const deskLines = changeFile.filter(line => line.includes(CROSSING_DESK_TEST));

  // then
  assert.equal(deskLines.length, 1);
  assert.ok(deskLines[0].endsWith(" · for: B1, B2"));
  assert.deepEqual(ferryPlan.boundaries.map(boundary => [boundary.mark, boundary.testMarks]), [["B1", ["T2"]], ["B2", ["T1", "T2"]]]);
});

const INSTRUCTION_WORDS = /\bRead (it|with|the)\b|\byou\b|\bmust\b|\bpage by page\b|\bbecause\b|\bopen it\b/i;

test("should write only data into the test plan and its lists, with no instruction outside the code it quotes", () => {
  // given
  const written = [writtenFile(ferry, ferryPlan)];

  // when
  const instructed = written
    .map(text => text.replace(/```[\s\S]*?```/g, ""))
    .flatMap(text => text.split("\n"))
    .filter(line => INSTRUCTION_WORDS.test(line));

  // then
  assert.deepEqual(instructed, []);
});

// The most slice lines that 1 test plan holds before it is split.
const TEST_PLAN_SLICE_LINES = 1000;

const LINES_PER_MODULE = Math.ceil(TEST_PLAN_SLICE_LINES * 0.6);

const LINES_PER_CLASS = Math.ceil(LINES_PER_MODULE / 2);

const longClass = (folder, name, lineCount) => [
  `package com.example.ferry.${folder};`,
  "",
  `public class ${name} {`,
  "",
  "    public int stepsOf(int tide) {",
  ...Array.from({ length: lineCount }, (unused, index) => `        tide = tide + ${index + 1};`),
  "        return tide;",
  "    }",
  "}",
];

const LARGE_CHANGE = {
  [`${FERRY_MAIN}/tides/TideTable.java`]: longClass("tides", "TideTable", LINES_PER_CLASS),
  [`${FERRY_MAIN}/tides/TideForecast.java`]: longClass("tides", "TideForecast", LINES_PER_CLASS),
  [`${FERRY_MAIN}/weather/GaleWarning.java`]: longClass("weather", "GaleWarning", LINES_PER_MODULE),
};

const large = reviewOf(repositoryOf({ "README.md": ["the ferry"] }, LARGE_CHANGE));

test("should split an application past the slice line limit into parts by module and never cut a module in 2", () => {
  // given
  const testPlans = testPlansOf(large);

  // when
  const boundaryGroups = testPlans.map(testPlan => [testPlan.application.boundaryGroup, testPlan.application.boundaryGroups, testPlan.boundaries.map(boundary => boundary.displayName).sort()]);

  // then
  assert.deepEqual(boundaryGroups, [
    [1, 2, ["TideForecast", "TideTable"]],
    [2, 2, ["GaleWarning"]],
  ]);
  assert.ok(writtenFile(large, testPlans[0]).includes("\nBoundary group: 1 of 2 · modules: `"));
});
