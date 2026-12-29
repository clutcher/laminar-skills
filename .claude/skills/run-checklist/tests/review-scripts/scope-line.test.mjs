import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { answerTheRun, runReviewCommand } from "./answered-review-fixture.mjs";
import { scratchChange, removeScratchRepositories, scripts } from "./scratch-change.mjs";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const { createScope, formatScopeLine } = await import(path.join(scripts, "review/render/sections/ScopeLine.mjs"));

const SARIF_CHECK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../scripts/fake-run/sarif-check.mjs");

const FERRY = "ferry/src/main/java/org/harbour/ferry";
const BOOKING = `${FERRY}/booking`;
const CREW = `${FERRY}/crew`;

const FARE_TABLE = [
  "package org.harbour.ferry.booking;",
  "",
  "public class FareTable {",
  "",
  "    public int fareCentsFor(String routeCode) {",
  "        if (routeCode.equals(\"KH-OS-NIGHT\")) {",
  "            return 2400;",
  "        }",
  "        return 1850;",
  "    }",
  "}",
];

const SEAT_ALLOCATOR = [
  "package org.harbour.ferry.booking;",
  "",
  "public class SeatAllocator {",
  "",
  "    public int freeSeatsOn(int deckCapacity, int bookedSeats) {",
  "        int freeSeats = deckCapacity - bookedSeats;",
  "        return Math.max(0, freeSeats);",
  "    }",
  "}",
];

const CREW_ROSTER = [
  "package org.harbour.ferry.crew;",
  "",
  "public class CrewRoster {",
  "",
  "    public int deckhandsFor(int passengerCount) {",
  "        return passengerCount / 75 + 1;",
  "    }",
  "}",
];

const FERRY_CHANGE = {
  [`${BOOKING}/FareTable.java`]: FARE_TABLE,
  [`${BOOKING}/SeatAllocator.java`]: SEAT_ALLOCATOR,
  [`${CREW}/CrewRoster.java`]: CREW_ROSTER,
};

const THE_CHANGE_SUMMARY = "The change created module `ferry/src/main/java/org/harbour/ferry/booking` and module `ferry/src/main/java/org/harbour/ferry/crew`. It changed no other abstraction, in 3 files.";

test.after(removeScratchRepositories);

const reviewedFerryChange = async (...filtersOfThePlans) => {
  const { repository } = scratchChange({ "README.md": ["# Ferry"] }, FERRY_CHANGE);
  const runFolder = path.join(createTemporaryFolder("laminar-scope-line-"), "run");
  await runReviewCommand(["extract", "--repo", repository, "--range", "main...change", "--run", runFolder], repository);
  for (const filterWords of filtersOfThePlans) await runReviewCommand(["plan", "--run", runFolder, ...filterWords], repository);
  const { review, evidence, sarif, given } = await answerTheRun(runFolder);
  const readPlan = name => fs.existsSync(path.join(runFolder, name)) ? JSON.parse(fs.readFileSync(path.join(runFolder, name), "utf8")) : null;
  return { runFolder, review, evidence, sarif, runFacts: given.runFacts, plan: readPlan("cost-plan.json"), fullPlan: readPlan("cost-plan-full.json") };
};

const EVERY_JUDGED_SCALE = ["APPLICATION", "MODULE", "CLASS", "METHOD", "VARIABLE"];

const paragraphsOf = text => text.split("\n\n");

test("should say under the run banner which part of the plan ran when the review was filtered with no question at the cost check", async () => {
  // given
  const filtered = ["--scales", "module,class", "--judges", "correctness-prevention,simplicity-method", "--paths", BOOKING];

  // when
  const run = await reviewedFerryChange([], filtered);

  // then
  const [banner, scope, verdict] = paragraphsOf(run.review);
  assert.match(banner, /^\*\*Run\*\* · /);
  assert.equal(scope, `**Scope** · filtered when the review was started · scales: module, class · left out: application 0, method 0, variable 0 · judges: correctness-prevention, simplicity-method · paths: ${BOOKING} · ${run.fullPlan.upTo.judgeCalls} judge calls planned, ${run.plan.upTo.judgeCalls} in this run`);
  assert.equal(verdict, THE_CHANGE_SUMMARY);
  assert.ok(run.fullPlan.upTo.judgeCalls > run.plan.upTo.judgeCalls);
});

test("should keep the whole plan when the first prepare of the run folder was already filtered", async () => {
  // given
  const filteredFirst = ["--judges", "correctness-prevention"];

  // when
  const run = await reviewedFerryChange(filteredFirst);

  // then
  const whole = await reviewedFerryChange([]);
  assert.equal(run.fullPlan.filter, null);
  assert.equal(run.fullPlan.upTo.judgeCalls, whole.plan.upTo.judgeCalls);
  assert.equal(paragraphsOf(run.review)[1], `**Scope** · filtered when the review was started · judges: correctness-prevention · ${whole.plan.upTo.judgeCalls} judge calls planned, ${run.plan.upTo.judgeCalls} in this run`);
});

test("should carry the same scope line under the banner of the evidence file", async () => {
  // given
  const filtered = ["--paths", CREW];

  // when
  const run = await reviewedFerryChange([], filtered);

  // then
  const scope = paragraphsOf(run.review)[1];
  assert.match(scope, new RegExp(`^\\*\\*Scope\\*\\* · filtered when the review was started · paths: ${CREW} · \\d+ judge calls planned, \\d+ in this run$`));
  assert.equal(paragraphsOf(run.evidence)[1], scope);
  assert.equal(paragraphsOf(run.evidence)[2], `## The change`);
});

test("should record the filter in the run properties of a SARIF file that stays valid", async () => {
  // given
  const filtered = ["--scales", "class", "--judges", "correctness-prevention"];

  // when
  const run = await reviewedFerryChange([], filtered);

  // then
  const checked = execFileSync("node", [SARIF_CHECK, path.join(run.runFolder, "review.sarif")], { encoding: "utf8" });
  assert.match(checked, /^PASS/);
  assert.deepEqual(run.sarif.runs[0].properties, {
    scope: {
      askedAtTheCostCheck: false,
      judges: ["judge-correctness-prevention"],
      scales: ["CLASS"],
      leftOut: { APPLICATION: 0, MODULE: 0, METHOD: 0, VARIABLE: 0 },
      judgeCallsPlanned: run.fullPlan.upTo.judgeCalls,
      judgeCallsInThisRun: run.plan.upTo.judgeCalls,
    },
  });
});

test("should print no scope line and record every judged scale when prepare ran again without a filter after a filtered prepare", async () => {
  // given
  const filteredThenWhole = [["--scales", "application,module,class"], []];

  // when
  const run = await reviewedFerryChange(...filteredThenWhole);

  // then
  const [banner, verdict] = paragraphsOf(run.review);
  assert.match(banner, /^\*\*Run\*\* · /);
  assert.equal(verdict, THE_CHANGE_SUMMARY);
  assert.equal(paragraphsOf(run.evidence)[1].startsWith("## The change"), true);
  assert.deepEqual(run.sarif.runs[0].properties, { scope: { scales: EVERY_JUDGED_SCALE } });
  assert.equal(run.fullPlan, null);
  assert.deepEqual(run.runFacts.filter, { judges: [], paths: [], scales: [] });
});

test("should record every judged scale in a SARIF file that stays valid when the review ran with no filter", async () => {
  // given
  const noFilter = [];

  // when
  const run = await reviewedFerryChange(noFilter);

  // then
  const checked = execFileSync("node", [SARIF_CHECK, path.join(run.runFolder, "review.sarif")], { encoding: "utf8" });
  assert.match(checked, /^PASS/);
  assert.equal(paragraphsOf(run.review)[1], THE_CHANGE_SUMMARY);
  assert.deepEqual(run.sarif.runs[0].properties, { scope: { scales: EVERY_JUDGED_SCALE } });
});

test("should record every judged scale beside the judges when the filter names no scale", async () => {
  // given
  const judgesOnly = ["--judges", "correctness-prevention"];

  // when
  const run = await reviewedFerryChange(judgesOnly);

  // then
  const scope = run.sarif.runs[0].properties.scope;
  assert.deepEqual(scope.scales, EVERY_JUDGED_SCALE);
  assert.deepEqual(scope.judges, ["judge-correctness-prevention"]);
});

test("should say the review was filtered at the cost check when the whole plan was above the threshold", () => {
  // given
  const prepared = { filter: { judges: ["judge-simplicity-module"], paths: [], scales: [] } };
  const wholePlanAboveTheThreshold = { passesThreshold: true, upTo: { judgeCalls: 812 } };
  const filteredPlan = { passesThreshold: false, upTo: { judgeCalls: 40 } };

  // when
  const scopeLine = formatScopeLine(createScope(prepared, { costPlan: filteredPlan, fullCostPlan: wholePlanAboveTheThreshold, leftOutCountByScaleMap: null }));

  // then
  assert.equal(scopeLine, "**Scope** · filtered at the cost check · judges: simplicity-module · 812 judge calls planned, 40 in this run");
});

const countCallsOfTheModuleJudge = ({ runFacts }) => runFacts.judgeCalls.filter(({ judgeType }) => judgeType === "judge-simplicity-module").length;

test("should name the folders a file path leaves out of the review in the prepare return and on the scope line", async () => {
  // given
  const fareTableOnly = ["--paths", `${BOOKING}/FareTable.java`];

  // when
  const run = await reviewedFerryChange(fareTableOnly);

  // then
  assert.deepEqual(run.runFacts.leftOutByThePaths, { MODULE: 1 });
  assert.equal(countCallsOfTheModuleJudge(run), 0);
  assert.match(paragraphsOf(run.review)[1], new RegExp(` · paths: ${BOOKING}/FareTable\\.java · left out: module 1 · `));
  assert.deepEqual(run.sarif.runs[0].properties.scope.leftOutByThePaths, { MODULE: 1 });
});

test("should name a file once and without its methods on the scope line when the paths name methods of it", () => {
  // given
  const runFacts = { filter: { judges: [], paths: [`${BOOKING}/FareTable.java#findFare`, `${BOOKING}/FareTable.java#listFares`], scales: [] } };

  // when
  const { paths } = createScope(runFacts, { costPlan: null, fullCostPlan: null, leftOutCountByScaleMap: null });

  // then
  assert.deepEqual(paths, [`${BOOKING}/FareTable.java`]);
});

test("should leave no folder out of the review when the path names the folder", async () => {
  // given
  const bookingFolder = ["--paths", BOOKING];

  // when
  const run = await reviewedFerryChange(bookingFolder);

  // then
  assert.equal(run.runFacts.leftOutByThePaths, undefined);
  assert.equal(countCallsOfTheModuleJudge(run), 1);
});
