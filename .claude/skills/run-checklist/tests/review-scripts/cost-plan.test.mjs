import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createPlannedReview, FILE, FOLDER, scripts } from "./planned-review-fixture.mjs";

const {
  buildCostPlan, estimateDollarsOfACall, formatCostPlanLine, readConcurrentAgentCalls, readModelOfTheRole, REFUTER_FIT, SCALES_OF_THE_SCALES_RUN, VERIFIER_CALL_FIT,
} = await import(path.join(scripts, "review/judges/cost/CostPlan.mjs"));
const { DOLLARS_PER_MILLION_TOKENS_BY_MODEL_MAP } = await import(path.join(scripts, "ask/TokenPrices.mjs"));
const { chooseJudgeCalls } = await import(path.join(scripts, "review/judges/ChoiceOfTheJudgeCalls.mjs"));
const { writeCostPlanOfTheReview } = await import(path.join(scripts, "review/judges/CostOfTheReview.mjs"));
const { numberTheJudgeCalls } = await import(path.join(scripts, "review/judges/JudgeCalls.mjs"));
const { FilterStop, JUDGE_TYPES, ReviewFilter } = await import(path.join(scripts, "review/prepare/ReviewFilter.mjs"));

const BOOKING = "ferry/src/main/java/org/harbour/ferry/booking";

const NO_SCREENS = { presence: [], ioRules: [] };

const createMethodCall = () => ({ judgeType: "judge-simplicity-method", scale: "METHOD", path: `${BOOKING}/FareTable.java`, canBeClosedByTheScreen: false });

const createPreventionCall = ({ canBeClosedByTheScreen = true } = {}) => ({ judgeType: "judge-correctness-prevention", scale: "CLASS", path: `${BOOKING}/FareTable.java`, canBeClosedByTheScreen });

const createPerformanceCall = () => ({ judgeType: "judge-performance-abstraction", scale: "METHOD", path: `${BOOKING}/SeatAllocator.java`, canBeClosedByTheScreen: true });

const createTestPlanCall = () => ({ judgeType: "judge-correctness-test-plan", scale: "APPLICATION", path: "fleet", canBeClosedByTheScreen: false });

const createIoPathsCall = () => ({ judgeType: "judge-performance-io-paths", scale: "METHOD", path: `${BOOKING}/FareStore.java`, canBeClosedByTheScreen: false });

const createCalls = (count, createCall) => Array.from({ length: count }, () => createCall());

function writePlanOf(filter, runFolder = createTemporaryFolder("laminar-cost-plan-")) {
  const { contentOfTheFile, given } = createPlannedReview({ filter });
  const { judgeCalls } = chooseJudgeCalls({ abstractionsFile: contentOfTheFile, enrichments: given.enrichments, runFacts: given.runFacts }, { read: () => null });
  const written = writeCostPlanOfTheReview(runFolder, { abstractionsFile: contentOfTheFile, enrichments: given.enrichments, runFacts: { ...given.runFacts, judgeCalls: numberTheJudgeCalls(judgeCalls, given.runFacts.judgedOrder) } });
  const read = name => (fs.existsSync(path.join(runFolder, name)) ? JSON.parse(fs.readFileSync(path.join(runFolder, name), "utf8")) : undefined);
  return { runFolder, written, plan: read("cost-plan.json"), fullPlan: read("cost-plan-full.json") };
}

test("should write the plan of a run with no filter by judge, scale and folder, with the calls of the screen", () => {
  // when
  const { written, plan, fullPlan } = writePlanOf({});

  // then
  assert.deepEqual([plan.upTo.judgeCalls, plan.screens, plan.filter], [11, { presence: 1, ioRules: 0 }, null]);
  assert.deepEqual(plan.byScale.map(({ scale, judgeCalls }) => [scale, judgeCalls]), [["CLASS", 4], ["METHOD", 3], ["MODULE", 3], ["APPLICATION", 1]]);
  assert.deepEqual(plan.byFolder.map(({ folder, judgeCalls }) => [folder, judgeCalls]), [[FOLDER, 10], [".", 1]]);
  assert.equal(fullPlan, undefined);
  assert.deepEqual(written, { lines: [formatCostPlanLine(plan)], costPlan: formatCostPlanLine(plan) });
});

test("should show what the larger scales alone would cost, and leave that out where the filter keeps no other scale", () => {
  // when
  const { plan } = writePlanOf({ paths: [FILE] });
  const { plan: planOfTheClasses } = writePlanOf({ scales: ["CLASS"] });

  // then
  assert.deepEqual([plan.upTo.judgeCalls, plan.scalesRun.upTo.judgeCalls], [8, 5]);
  assert.equal(planOfTheClasses.scalesRun, null);
});

test("should write the plan of the whole run beside the one of a filter", () => {
  // when
  const { plan, fullPlan } = writePlanOf({ judges: ["judge-simplicity-class"] });

  // then
  assert.deepEqual([plan.upTo.judgeCalls, plan.screens.presence, plan.filter.judges], [1, 0, ["judge-simplicity-class"]]);
  assert.deepEqual([fullPlan.upTo.judgeCalls, fullPlan.filter], [11, null]);
});

test("should leave no plan of the whole run where the run is planned again with no filter", () => {
  // given
  const { runFolder } = writePlanOf({ judges: ["judge-simplicity-class"] });

  // when
  const { fullPlan } = writePlanOf({}, runFolder);

  // then
  assert.equal(fullPlan, undefined);
});

test("should stop on a judge and on a scale that the review does not know, and name the known ones", () => {
  // when
  const nameAJudge = () => new ReviewFilter({ judges: ["judge-taste"] });
  const nameAScale = () => new ReviewFilter({ scales: ["paragraph"] });

  // then
  assert.throws(nameAJudge, error => error instanceof FilterStop && error.message.includes("judge-simplicity-method"));
  assert.throws(nameAScale, error => error instanceof FilterStop && error.message.includes("variable, method, class, module, application"));
});

test("should read a folder of the filter as a whole name and not as the start of a longer one", () => {
  // given
  const filter = new ReviewFilter({ paths: ["ferry/crew"] });

  // when
  const kept = ["ferry/crew/Roster.java", "ferry/crewing/Shift.java"].map(file => filter.keepsPath(file));

  // then
  assert.deepEqual(kept, [true, false]);
});

test("should leave out the prevention judges the presence screen is measured to empty when the plan counts after the screen", () => {
  // given
  const tenPreventionCalls = createCalls(10, createPreventionCall);

  // when
  const plan = buildCostPlan({ plannedCalls: tenPreventionCalls, screens: NO_SCREENS });

  // then
  assert.equal(plan.upTo.judgeCalls, 10);
  assert.equal(plan.afterScreen.judgeCalls, 7);
});

test("should leave out most performance judges after the screen because the screen empties about 5 of 6", () => {
  // given
  const twelvePerformanceCalls = createCalls(12, createPerformanceCall);

  // when
  const plan = buildCostPlan({ plannedCalls: twelvePerformanceCalls, screens: NO_SCREENS });

  // then
  assert.equal(plan.afterScreen.judgeCalls, 2);
});

test("should list each I/O paths call as it is given", () => {
  // given
  const ioPaths = { id: "U9", endMethod: "E4", displayName: "FareStore#fareOf", path: `${BOOKING}/FareStore.java`, reachingCalls: 2, loops: 3, endCalls: 2 };

  // when
  const plan = buildCostPlan({ plannedCalls: [{ ...createIoPathsCall(), ioPaths }, createMethodCall()], screens: NO_SCREENS });

  // then
  assert.deepEqual(plan.ioPaths, [ioPaths]);
});

test("should not pass the threshold when a review of a change schedules a few dozen judges", () => {
  // given
  const fortyMethodCalls = createCalls(40, createMethodCall);

  // when
  const plan = buildCostPlan({ plannedCalls: fortyMethodCalls, screens: NO_SCREENS });

  // then
  assert.equal(plan.passesThreshold, false);
});

test("should pass the threshold when the plan schedules more than 500 judge calls", () => {
  // given
  const manyCheapCalls = createCalls(501, createMethodCall);

  // when
  const plan = buildCostPlan({ plannedCalls: manyCheapCalls, screens: NO_SCREENS });

  // then
  assert.equal(plan.passesThreshold, true);
});

test("should pass the threshold on new tokens when fewer than 500 judge calls cost more than 2M new tokens", () => {
  // given
  const fourHundredFortyMethodCalls = createCalls(440, createMethodCall);

  // when
  const plan = buildCostPlan({ plannedCalls: fourHundredFortyMethodCalls, screens: NO_SCREENS });

  // then
  assert.ok(plan.upTo.judgeCalls < 500);
  assert.ok(plan.upTo.newTokens > 2_000_000);
  assert.equal(plan.passesThreshold, true);
});

test("should not pass the threshold when 200 judge calls with their refuter and verifier calls stay under 2M new tokens", () => {
  // given
  const twoHundredMethodCalls = createCalls(200, createMethodCall);

  // when
  const plan = buildCostPlan({ plannedCalls: twoHundredMethodCalls, screens: NO_SCREENS });

  // then
  assert.ok(plan.upTo.refuterCalls > 0);
  assert.equal(plan.passesThreshold, false);
});

test("should pass the threshold when the refuter and verifier calls carry 350 judge calls past 2M new tokens", () => {
  // given
  const threeHundredFiftyMethodCalls = createCalls(350, createMethodCall);

  // when
  const plan = buildCostPlan({ plannedCalls: threeHundredFiftyMethodCalls, screens: NO_SCREENS });

  // then
  assert.ok(plan.byJudgeType.reduce((total, costLine) => total + costLine.newTokens, 0) < 2_000_000);
  assert.equal(plan.passesThreshold, true);
});

test("should plan about 23 refuter calls and a quarter as many verifier calls for 100 method judge calls", () => {
  // given
  const hundredMethodCalls = createCalls(100, createMethodCall);

  // when
  const plan = buildCostPlan({ plannedCalls: hundredMethodCalls, screens: NO_SCREENS });

  // then
  assert.equal(plan.upTo.refuterCalls, 23);
  assert.equal(plan.upTo.verifierCalls, 6);
  assert.deepEqual(plan.refute, { refuterCallsUpTo: 23, refuterCallsAfterScreen: 23, verifierCalls: 6, excludedJudgeCalls: 0, refuterEffort: "medium" });
});

test("should count about 3 answer finder calls with their dollars and name them in the cost line when 100 prevention judge calls are planned", () => {
  // given
  const hundredPreventionCalls = createCalls(100, () => createPreventionCall({ canBeClosedByTheScreen: false }));

  // when
  const plan = buildCostPlan({ plannedCalls: hundredPreventionCalls, screens: NO_SCREENS });

  // then
  assert.equal(plan.upTo.finderCalls, 3);
  assert.match(formatCostPlanLine(plan), / · verifier calls \d+ up to · answer finder calls 3 up to · new tokens /);
});

test("should name no answer finder call when the planned judges ask almost no question", () => {
  // when
  const plan = buildCostPlan({ plannedCalls: createCalls(100, createMethodCall), screens: NO_SCREENS });

  // then
  assert.ok(!("finderCalls" in plan.upTo));
  assert.ok(!formatCostPlanLine(plan).includes("answer finder"));
});

test("should plan refuter calls for the covered paths of a test plan call and none for the I/O paths judges", () => {
  // given
  const testPlanAndIoPathsCalls = [createTestPlanCall(), createIoPathsCall(), createIoPathsCall()];

  // when
  const plan = buildCostPlan({ plannedCalls: testPlanAndIoPathsCalls, screens: NO_SCREENS });

  // then
  assert.equal(plan.upTo.refuterCalls, 2);
  assert.equal(plan.upTo.verifierCalls, 1);
  assert.equal(plan.refute.excludedJudgeCalls, 3);
});

test("should plan fewer refuter calls after the screen where the screen is measured to empty most performance judges", () => {
  // given
  const sixHundredPerformanceCalls = createCalls(600, createPerformanceCall);

  // when
  const plan = buildCostPlan({ plannedCalls: sixHundredPerformanceCalls, screens: NO_SCREENS });

  // then
  assert.equal(plan.refute.refuterCallsUpTo, 6);
  assert.equal(plan.refute.refuterCallsAfterScreen, 1);
});

test("should add the new tokens of every refuter call and every verifier call to the new tokens of the judges", () => {
  // given
  const hundredMethodCalls = createCalls(100, createMethodCall);

  // when
  const plan = buildCostPlan({ plannedCalls: hundredMethodCalls, screens: NO_SCREENS });

  // then
  const judgeNewTokens = plan.byJudgeType.reduce((total, costLine) => total + costLine.newTokens, 0);
  assert.equal(plan.upTo.newTokens, judgeNewTokens + 23 * REFUTER_FIT.newTokens + 6 * VERIFIER_CALL_FIT.newTokens);
});

test("should spread the refuter and verifier calls over the agents that run at once when the plan counts the wall time", () => {
  // given
  const hundredMethodCalls = createCalls(100, createMethodCall);

  // when
  const onALaptop = buildCostPlan({ plannedCalls: hundredMethodCalls, screens: NO_SCREENS, concurrentAgentCalls: 6 });
  const onAWorkstation = buildCostPlan({ plannedCalls: hundredMethodCalls, screens: NO_SCREENS, concurrentAgentCalls: 14 });

  // then
  assert.equal(onALaptop.concurrentAgentCalls, 6);
  assert.ok(onALaptop.upTo.wallSeconds > onAWorkstation.upTo.wallSeconds);
});

test("should run as many agents at once as the setting says, else 2 fewer than the processors, and never more than 16", () => {
  // given
  const noSetting = {};

  // when
  const counts = [readConcurrentAgentCalls(noSetting, 8), readConcurrentAgentCalls(noSetting, 32), readConcurrentAgentCalls({ CLAUDE_CODE_WORKFLOW_MAX_CONCURRENT_AGENTS: "24" }, 8), readConcurrentAgentCalls(noSetting, 2)];

  // then
  assert.deepEqual(counts, [6, 16, 24, 1]);
});

test("should name the refuter and verifier calls in the cost plan line and keep the threshold words at its end", () => {
  // given
  const hundredMethodCalls = createCalls(100, createMethodCall);
  const plan = buildCostPlan({ plannedCalls: hundredMethodCalls, screens: NO_SCREENS, concurrentAgentCalls: 14 });

  // when
  const line = formatCostPlanLine(plan);

  // then
  assert.match(line, /^cost plan: judge calls 100 up to · 100 after the screen · refuter calls 23 up to · verifier calls 6 up to · new tokens \S+ up to · \S+ after the screen · dollars about \$\S+ up to · \$\S+ after the screen · wall \d+ min up to · workflows of the judges 1 · /);
  assert.ok(line.endsWith("above the threshold of 750 calls or 2.0M new tokens: no"));
});

test("should print the full run and then the scales run in the cost plan line and decide the threshold on the full run", () => {
  // given
  const sixHundredMethodCalls = createCalls(600, createMethodCall);
  const scalesRun = { scales: SCALES_OF_THE_SCALES_RUN, upTo: { judgeCalls: 40, newTokens: 212_000, dollars: 1.24, wallSeconds: 260 }, afterScreen: { judgeCalls: 31, newTokens: 168_000, dollars: 0.97, wallSeconds: 210 } };

  // when
  const line = formatCostPlanLine(buildCostPlan({ plannedCalls: sixHundredMethodCalls, screens: NO_SCREENS, scalesRun, concurrentAgentCalls: 14 }));

  // then
  assert.match(line, /^cost plan: judge calls 600 up to · 600 after the screen · refuter calls \d+ up to · verifier calls \d+ up to · new tokens \S+ up to · \S+ after the screen · dollars about \$\S+ up to · \$\S+ after the screen · wall \d+ min up to · workflows of the judges 1 · application, module and class only: judge calls 40 up to · 31 after the screen · new tokens 212K up to · 168K after the screen · dollars about \$1\.24 up to · \$0\.97 after the screen · wall 4 min up to · threshold 2\.0M new tokens about \$\S+ · above the threshold of 750 calls or 2\.0M new tokens: yes$/);
});

test("should price a judge call at the sonnet list prices of its cache writes, its output and its cache reads", () => {
  // given
  const methodJudgeCall = { newTokens: 3_000, outputTokens: 500, cacheReadTokens: 20_000 };

  // when
  const dollars = estimateDollarsOfACall("judge-simplicity-method", methodJudgeCall);

  // then
  assert.equal(dollars, (2_500 * 2.5 + 500 * 10 + 20_000 * 0.1) / 1_000_000);
});

test("should price a verifier call at the opus list prices when its agent file names opus", () => {
  // given
  const verifierCall = { newTokens: 3_000, outputTokens: 500, cacheReadTokens: 20_000 };

  // when
  const dollars = estimateDollarsOfACall("verifier", verifierCall);

  // then
  assert.equal(readModelOfTheRole("verifier"), "opus");
  assert.equal(dollars, (2_500 * 5 + 500 * 20 + 20_000 * 0.2) / 1_000_000);
});

test("should know the price of the model of every agent the review spawns", () => {
  // given
  const everyRole = [...JUDGE_TYPES, "screen-presence", "screen-io", "refuter", "verifier"];

  // when
  const models = everyRole.map(readModelOfTheRole);

  // then
  assert.ok(models.every(model => DOLLARS_PER_MILLION_TOKENS_BY_MODEL_MAP[model]));
});

test("should add the dollars of the judge calls, the refuter calls and the verifier calls of the plan", () => {
  // given
  const hundredMethodCalls = createCalls(100, createMethodCall);

  // when
  const plan = buildCostPlan({ plannedCalls: hundredMethodCalls, screens: NO_SCREENS });

  // then
  const judgeDollars = plan.byJudgeType.reduce((total, costLine) => total + costLine.dollars, 0);
  const refuteStageDollars = 23 * estimateDollarsOfACall("refuter", REFUTER_FIT) + 6 * estimateDollarsOfACall("verifier", VERIFIER_CALL_FIT);
  assert.ok(Math.abs(plan.upTo.dollars - (judgeDollars + refuteStageDollars)) < 0.01);
});

test("should cost fewer dollars after the screen where the screen is measured to empty most performance judges", () => {
  // given
  const fortyPerformanceCalls = createCalls(40, createPerformanceCall);

  // when
  const plan = buildCostPlan({ plannedCalls: fortyPerformanceCalls, screens: NO_SCREENS });

  // then
  assert.ok(plan.afterScreen.dollars < plan.upTo.dollars / 3);
});

test("should price the threshold of 2M new tokens at the dollars per new token of the plan", () => {
  // given
  const sixHundredMethodCalls = createCalls(600, createMethodCall);

  // when
  const plan = buildCostPlan({ plannedCalls: sixHundredMethodCalls, screens: NO_SCREENS });

  // then
  assert.ok(Math.abs(plan.thresholdDollars - 2_000_000 * plan.upTo.dollars / plan.upTo.newTokens) < 0.01);
  assert.match(formatCostPlanLine(plan), / · threshold 2\.0M new tokens about \$\d+(\.\d\d)? · above the threshold of 750 calls or 2\.0M new tokens: yes$/);
});

test("should print dollars under 10 with cents and dollars from 10 up as whole dollars", () => {
  // given
  const fewMethodCalls = createCalls(10, createMethodCall);
  const manyMethodCalls = createCalls(600, createMethodCall);

  // when
  const fewLine = formatCostPlanLine(buildCostPlan({ plannedCalls: fewMethodCalls, screens: NO_SCREENS }));
  const manyLine = formatCostPlanLine(buildCostPlan({ plannedCalls: manyMethodCalls, screens: NO_SCREENS }));

  // then
  assert.match(fewLine, / · dollars about \$\d\.\d\d up to · /);
  assert.match(manyLine, / · dollars about \$\d{2,} up to · /);
});
