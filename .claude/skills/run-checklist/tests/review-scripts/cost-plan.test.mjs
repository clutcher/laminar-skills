import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { IoRuleCache } = await import(path.join(scripts, "review/prepare/io/IoRuleCache.mjs"));
const { ReviewFilter, FilterStop } = await import(path.join(scripts, "review/prepare/selection/ReviewFilter.mjs"));
const { buildCostPlan, formatCostPlanLine, readConcurrentAgentCalls, estimateDollarsOfACall, readModelOfTheRole, DOLLARS_PER_MILLION_TOKENS_BY_MODEL_MAP, REFUTER_FIT, VERIFIER_CALL_FIT, SCALES_OF_THE_SCALES_RUN } = await import(path.join(scripts, "review/prepare/agents/CostPlan.mjs"));
const { JUDGE_TYPES } = await import(path.join(scripts, "review/prepare/selection/ReviewFilter.mjs"));

const FERRY = "ferry/src/main/java/org/harbour/ferry";
const BOOKING = `${FERRY}/booking`;
const CREW = `${FERRY}/crew`;
const API = `${FERRY}/api`;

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

const CROSSING_CONTROLLER = [
  "package org.harbour.ferry.api;",
  "",
  "@RestController",
  "public class CrossingController {",
  "",
  "    public String nextCrossing(String harbourCode) {",
  "        return harbourCode + \" 17:40\";",
  "    }",
  "}",
];

const README = ["# Ferry"];

const FERRY_CHANGE = {
  [`${BOOKING}/FareTable.java`]: FARE_TABLE,
  [`${BOOKING}/SeatAllocator.java`]: SEAT_ALLOCATOR,
  [`${CREW}/CrewRoster.java`]: CREW_ROSTER,
  [`${API}/CrossingController.java`]: CROSSING_CONTROLLER,
};

const scratchFolder = prefix => createTemporaryFolder(prefix);

const scratchFolders = [];

const scratch = prefix => {
  const folder = scratchFolder(prefix);
  scratchFolders.push(folder);
  return folder;
};

test.after(() => {
  removeScratchRepositories();
  for (const folder of scratchFolders) fs.rmSync(folder, { recursive: true, force: true });
});

const ferryChange = () => scratchChange({ "README.md": README }, FERRY_CHANGE);

const extractedOf = repository => {
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  return step.writeTo(scratch("laminar-cost-plan-extract-"), step.run());
};

const ferryExtracted = extractedOf(ferryChange().repository);

const preparedWith = (filter = new ReviewFilter()) => new PrepareStep(ferryExtracted, {
  ruleCache: new IoRuleCache(scratch("laminar-cost-plan-rules-")),
  filter,
}).run();

const judgeTypesOf = prepared => [...new Set(prepared.codeUnderReview.map(codeUnderReview => codeUnderReview.judgeType))].sort();

const countsByJudgeTypeOf = prepared => prepared.codeUnderReview.reduce((counts, codeUnderReview) => ({ ...counts, [codeUnderReview.judgeType]: (counts[codeUnderReview.judgeType] || 0) + 1 }), {});

const planCountsOf = plan => Object.fromEntries(plan.byJudgeType.map(costLine => [costLine.judgeType, costLine.judgeCalls]));

const methodCodeUnderReview = number => ({ id: `U${number}`, abstractionId: `A${number}`, judgeType: "judge-simplicity-method", scale: "METHOD", path: `${BOOKING}/FareTable.java`, isTest: false, checks: [{ id: "S2", fields: [] }, { id: "S5", fields: [] }] });

const preventionCodeUnderReview = (number, checks) => ({ id: `U${number}`, abstractionId: `A${number}`, judgeType: "judge-correctness-prevention", scale: "CLASS", path: `${BOOKING}/FareTable.java`, isTest: false, checks });

const performanceCodeUnderReview = number => ({ id: `U${number}`, abstractionId: `A${number}`, judgeType: "judge-performance-abstraction", scale: "METHOD", path: `${BOOKING}/SeatAllocator.java`, isTest: false, checks: [{ id: "P2", fields: ["repeatsWork", "callsOutsideProcess"] }, { id: "P3", fields: ["callsOutsideProcess"] }, { id: "P4", fields: ["createsReusableResource"] }] });

const SCREENED_PREVENTION_CHECKS = [{ id: "CP1", fields: ["encodesCaseAsPrimitiveOrFallback"] }, { id: "CP3", fields: ["changesStateBeyondTheCall"] }];

const NO_SCREENS = { presence: [], ioRules: [] };

const numberedCodeUnderReview = (count, codeUnderReviewOf) => Array.from({ length: count }, (_, index) => codeUnderReviewOf(index + 1));

test("should count the judge calls of the plan per judge type exactly as prepare scheduled them", () => {
  // given
  const prepared = preparedWith();

  // when
  const plan = prepared.createCostPlan();

  // then
  assert.deepEqual(planCountsOf(plan), countsByJudgeTypeOf(prepared));
  assert.equal(plan.upTo.judgeCalls, prepared.codeUnderReview.length);
});

test("should split the judge calls of the plan by the folders below the part every reviewed path shares", () => {
  // given
  const prepared = preparedWith();

  // when
  const plan = prepared.createCostPlan();

  // then
  const abstractionFolders = plan.byFolder.map(costLine => costLine.folder).filter(folder => folder.startsWith(FERRY)).sort();
  assert.deepEqual(abstractionFolders, [API, BOOKING, CREW]);
  assert.equal(plan.byFolder.reduce((total, costLine) => total + costLine.judgeCalls, 0), plan.upTo.judgeCalls);
});

test("should split the judge calls of the plan by scale", () => {
  // given
  const prepared = preparedWith();

  // when
  const plan = prepared.createCostPlan();

  // then
  const methodJudgeCalls = prepared.codeUnderReview.filter(codeUnderReview => codeUnderReview.scale === "METHOD").length;
  assert.equal(plan.byScale.find(costLine => costLine.scale === "METHOD").judgeCalls, methodJudgeCalls);
  assert.equal(plan.byScale.reduce((total, costLine) => total + costLine.judgeCalls, 0), plan.upTo.judgeCalls);
});

test("should leave out the prevention judges the presence screen is measured to empty when the plan counts after the screen", () => {
  // given
  const tenPreventionCodeUnderReview = numberedCodeUnderReview(10, number => preventionCodeUnderReview(number, SCREENED_PREVENTION_CHECKS));

  // when
  const plan = buildCostPlan({ codeUnderReview: tenPreventionCodeUnderReview, screens: NO_SCREENS });

  // then
  assert.equal(plan.upTo.judgeCalls, 10);
  assert.equal(plan.afterScreen.judgeCalls, 7);
});

test("should leave out most performance judges after the screen because the screen empties about 5 of 6", () => {
  // given
  const twelvePerformanceCodeUnderReview = numberedCodeUnderReview(12, performanceCodeUnderReview);

  // when
  const plan = buildCostPlan({ codeUnderReview: twelvePerformanceCodeUnderReview, screens: NO_SCREENS });

  // then
  assert.equal(plan.afterScreen.judgeCalls, 2);
});

test("should keep a prevention judge after the screen when one of its checks needs no screen answer", () => {
  // given
  const hiddenDependencyCodeUnderReview = preventionCodeUnderReview(1, [...SCREENED_PREVENTION_CHECKS, { id: "CP5", fields: [] }]);

  // when
  const plan = buildCostPlan({ codeUnderReview: [hiddenDependencyCodeUnderReview], screens: NO_SCREENS });

  // then
  assert.equal(plan.afterScreen.judgeCalls, 1);
});

test("should list each I/O paths call with the end method, its reaching calls, its loops and its end calls the prepared data gives it", () => {
  // given
  const ioPathsCodeUnderReview = {
    id: "U9", abstractionId: `io-paths:${BOOKING}/FareStore.java:10`, judgeType: "judge-performance-io-paths", scale: "METHOD", path: `${BOOKING}/FareStore.java`, displayName: "FareStore#fareOf", isTest: false,
    checks: [{ id: "P1", fields: [] }, { id: "P2", fields: [] }],
    end: { id: "E4", path: `${BOOKING}/FareStore.java`, from: 10, to: 14, method: "FareStore#fareOf" },
    calls: [{ id: "E4.1" }, { id: "E4.2" }],
    reachingCalls: [{ loops: [{}, {}] }, { loops: [{}] }],
  };

  // when
  const plan = buildCostPlan({ codeUnderReview: [ioPathsCodeUnderReview], screens: NO_SCREENS });

  // then
  assert.deepEqual(plan.ioPaths, [{ id: "U9", endMethod: "E4", displayName: "FareStore#fareOf", path: `${BOOKING}/FareStore.java`, reachingCalls: 2, loops: 3, endCalls: 2 }]);
});

test("should not pass the threshold when a review of a change schedules a few dozen judges", () => {
  // given
  const fortyMethodCodeUnderReview = numberedCodeUnderReview(40, methodCodeUnderReview);

  // when
  const plan = buildCostPlan({ codeUnderReview: fortyMethodCodeUnderReview, screens: NO_SCREENS });

  // then
  assert.equal(plan.passesThreshold, false);
});

test("should pass the threshold when the plan schedules more than 500 judge calls", () => {
  // given
  const manyCheapCodeUnderReview = numberedCodeUnderReview(501, methodCodeUnderReview);

  // when
  const plan = buildCostPlan({ codeUnderReview: manyCheapCodeUnderReview, screens: NO_SCREENS });

  // then
  assert.equal(plan.passesThreshold, true);
});

test("should pass the threshold on new tokens when fewer than 500 judge calls cost more than 2M new tokens", () => {
  // given
  const fourHundredFortyMethodCodeUnderReview = numberedCodeUnderReview(440, methodCodeUnderReview);

  // when
  const plan = buildCostPlan({ codeUnderReview: fourHundredFortyMethodCodeUnderReview, screens: NO_SCREENS });

  // then
  assert.ok(plan.upTo.judgeCalls < 500);
  assert.ok(plan.upTo.newTokens > 2_000_000);
  assert.equal(plan.passesThreshold, true);
});

test("should not pass the threshold when 200 judge calls with their refuter and verifier calls stay under 2M new tokens", () => {
  // given
  const twoHundredMethodCodeUnderReview = numberedCodeUnderReview(200, methodCodeUnderReview);

  // when
  const plan = buildCostPlan({ codeUnderReview: twoHundredMethodCodeUnderReview, screens: NO_SCREENS });

  // then
  assert.ok(plan.upTo.refuterCalls > 0);
  assert.equal(plan.passesThreshold, false);
});

test("should pass the threshold when the refuter and verifier calls carry 350 judge calls past 2M new tokens", () => {
  // given
  const threeHundredFiftyMethodCodeUnderReview = numberedCodeUnderReview(350, methodCodeUnderReview);

  // when
  const plan = buildCostPlan({ codeUnderReview: threeHundredFiftyMethodCodeUnderReview, screens: NO_SCREENS });

  // then
  assert.ok(plan.byJudgeType.reduce((total, costLine) => total + costLine.newTokens, 0) < 2_000_000);
  assert.equal(plan.passesThreshold, true);
});

const testPlanCodeUnderReview = number => ({ id: `U${number}`, abstractionId: `application:fleet-${number}`, judgeType: "judge-correctness-test-plan", scale: "APPLICATION", path: `fleet-${number}`, isTest: false, checks: [{ id: "CD4", fields: [] }] });

const ioPathsCodeUnderReviewOf = number => ({ id: `U${number}`, abstractionId: `io-paths:${BOOKING}/FareStore.java:${number}`, judgeType: "judge-performance-io-paths", scale: "METHOD", path: `${BOOKING}/FareStore.java`, isTest: false, checks: [{ id: "P1", fields: [] }], end: { id: `E${number}` }, calls: [], reachingCalls: [] });

test("should plan about 23 refuter calls and a quarter as many verifier calls for 100 method judge calls", () => {
  // given
  const hundredMethodCodeUnderReview = numberedCodeUnderReview(100, methodCodeUnderReview);

  // when
  const plan = buildCostPlan({ codeUnderReview: hundredMethodCodeUnderReview, screens: NO_SCREENS });

  // then
  assert.equal(plan.upTo.refuterCalls, 23);
  assert.equal(plan.upTo.verifierCalls, 6);
  assert.deepEqual(plan.refute, { refuterCallsUpTo: 23, refuterCallsAfterScreen: 23, verifierCalls: 6, excludedJudgeCalls: 0, refuterEffort: "medium" });
});

test("should plan refuter calls for the covered paths of a test plan call and none for the I/O paths judges", () => {
  // given
  const testPlanAndIoPathsCodeUnderReview = [testPlanCodeUnderReview(1), ioPathsCodeUnderReviewOf(2), ioPathsCodeUnderReviewOf(3)];

  // when
  const plan = buildCostPlan({ codeUnderReview: testPlanAndIoPathsCodeUnderReview, screens: NO_SCREENS });

  // then
  assert.equal(plan.upTo.refuterCalls, 2);
  assert.equal(plan.upTo.verifierCalls, 1);
  assert.equal(plan.refute.excludedJudgeCalls, 3);
});

test("should plan fewer refuter calls after the screen where the screen is measured to empty most performance judges", () => {
  // given
  const sixHundredPerformanceCodeUnderReview = numberedCodeUnderReview(600, performanceCodeUnderReview);

  // when
  const plan = buildCostPlan({ codeUnderReview: sixHundredPerformanceCodeUnderReview, screens: NO_SCREENS });

  // then
  assert.equal(plan.refute.refuterCallsUpTo, 6);
  assert.equal(plan.refute.refuterCallsAfterScreen, 1);
});

test("should add the new tokens of every refuter call and every verifier call to the new tokens of the judges", () => {
  // given
  const hundredMethodCodeUnderReview = numberedCodeUnderReview(100, methodCodeUnderReview);

  // when
  const plan = buildCostPlan({ codeUnderReview: hundredMethodCodeUnderReview, screens: NO_SCREENS });

  // then
  const judgeNewTokens = plan.byJudgeType.reduce((total, costLine) => total + costLine.newTokens, 0);
  assert.equal(plan.upTo.newTokens, judgeNewTokens + 23 * REFUTER_FIT.newTokens + 6 * VERIFIER_CALL_FIT.newTokens);
});

test("should spread the refuter and verifier calls over the agents that run at once when the plan counts the wall time", () => {
  // given
  const hundredMethodCodeUnderReview = numberedCodeUnderReview(100, methodCodeUnderReview);

  // when
  const onALaptop = buildCostPlan({ codeUnderReview: hundredMethodCodeUnderReview, screens: NO_SCREENS, concurrentAgentCalls: 6 });
  const onAWorkstation = buildCostPlan({ codeUnderReview: hundredMethodCodeUnderReview, screens: NO_SCREENS, concurrentAgentCalls: 14 });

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
  const hundredMethodCodeUnderReview = numberedCodeUnderReview(100, methodCodeUnderReview);
  const plan = buildCostPlan({ codeUnderReview: hundredMethodCodeUnderReview, screens: NO_SCREENS, concurrentAgentCalls: 14 });

  // when
  const line = formatCostPlanLine(plan);

  // then
  assert.match(line, /^cost plan: judge calls 100 up to · 100 after the screen · refuter calls 23 up to · verifier calls 6 up to · new tokens \S+ up to · \S+ after the screen · dollars about \$\S+ up to · \$\S+ after the screen · wall \d+ min up to · judge workflow waves 1 · /);
  assert.ok(line.endsWith("above the threshold of 750 calls or 2.0M new tokens: no"));
});

test("should keep only the judge types the filter names", () => {
  // given
  const filter = new ReviewFilter({ judges: ["correctness-prevention", "judge-simplicity-method"] });

  // when
  const prepared = preparedWith(filter);

  // then
  assert.deepEqual(judgeTypesOf(prepared), ["judge-correctness-prevention", "judge-simplicity-method"]);
  assert.equal(prepared.codeUnderReview.length, preparedWith().codeUnderReview.filter(codeUnderReview => codeUnderReview.judgeType === "judge-correctness-prevention" || codeUnderReview.judgeType === "judge-simplicity-method").length);
});

test("should send to the presence screen only the abstractions a judge type the filter keeps needs", () => {
  // given
  const filter = new ReviewFilter({ judges: ["simplicity-method"] });

  // when
  const prepared = preparedWith(filter);

  // then
  assert.equal(prepared.screenBatches.length, 0);
});

test("should stop on a judge type the plugin does not have", () => {
  // given
  const unknownJudgeType = ["judge-security"];

  // when
  const building = () => new ReviewFilter({ judges: unknownJudgeType });

  // then
  assert.throws(building, FilterStop);
});

test("should keep only the abstractions under the folder the filter names", () => {
  // given
  const filter = new ReviewFilter({ paths: [`${BOOKING}/`] });

  // when
  const prepared = preparedWith(filter);

  // then
  const abstractionPaths = prepared.codeUnderReview.filter(codeUnderReview => codeUnderReview.scale !== "APPLICATION").map(codeUnderReview => codeUnderReview.path);
  assert.ok(abstractionPaths.length > 0);
  assert.ok(abstractionPaths.every(given => given === BOOKING || given.startsWith(`${BOOKING}/`)));
});

test("should not read a folder prefix as a prefix of a longer folder name", () => {
  // given
  const filter = new ReviewFilter({ paths: [`${FERRY}/book`] });

  // when
  const prepared = preparedWith(filter);

  // then
  assert.equal(prepared.codeUnderReview.length, 0);
});

test("should keep only the code under review of the scales the filter names", () => {
  // given
  const filter = new ReviewFilter({ scales: ["module", "class"] });

  // when
  const prepared = preparedWith(filter);

  // then
  const scales = [...new Set(prepared.codeUnderReview.map(codeUnderReview => codeUnderReview.scale))].sort();
  assert.deepEqual(scales, ["CLASS", "MODULE"]);
  assert.equal(prepared.codeUnderReview.length, preparedWith().codeUnderReview.filter(codeUnderReview => codeUnderReview.scale === "MODULE" || codeUnderReview.scale === "CLASS").length);
});

test("should number the kept code under review from 1 with no gap when the filter names scales", () => {
  // given
  const filter = new ReviewFilter({ scales: ["class"] });

  // when
  const prepared = preparedWith(filter);

  // then
  const numbers = prepared.codeUnderReview.map(codeUnderReview => Number(codeUnderReview.id.replace(/\D/g, "")));
  assert.ok(numbers.length > 0);
  assert.deepEqual(numbers, numbers.map((_, index) => index + 1));
});

test("should stop on a scale the review does not know and name the known scales", () => {
  // given
  const unknownScale = ["package"];

  // when
  const building = () => new ReviewFilter({ scales: unknownScale });

  // then
  assert.throws(building, error => error instanceof FilterStop && error.message === "unknown scale package, known: variable, method, class, module, application, system");
});

test("should show the cost of the scales run exactly as prepare run again with those scales plans it", () => {
  // given
  const prepared = preparedWith();

  // when
  const plan = prepared.createCostPlan();

  // then
  const scalesRunPlan = preparedWith(new ReviewFilter({ scales: ["application", "module", "class"] })).createCostPlan();
  assert.deepEqual(plan.scalesRun.scales, ["APPLICATION", "MODULE", "CLASS"]);
  assert.deepEqual(plan.scalesRun.upTo, scalesRunPlan.upTo);
  assert.deepEqual(plan.scalesRun.afterScreen, scalesRunPlan.afterScreen);
  assert.ok(scalesRunPlan.upTo.judgeCalls < plan.upTo.judgeCalls);
});

test("should keep the judge types and folders of the filter in the scales run", () => {
  // given
  const filter = new ReviewFilter({ judges: ["correctness-prevention"], paths: [BOOKING] });

  // when
  const plan = preparedWith(filter).createCostPlan();

  // then
  const scalesRunPlan = preparedWith(new ReviewFilter({ judges: ["correctness-prevention"], paths: [BOOKING], scales: SCALES_OF_THE_SCALES_RUN })).createCostPlan();
  assert.deepEqual(plan.scalesRun.upTo, scalesRunPlan.upTo);
});

test("should estimate no scales run when the run already judges only scales of the scales run", () => {
  // given
  const filter = new ReviewFilter({ scales: ["module"] });

  // when
  const plan = preparedWith(filter).createCostPlan();

  // then
  assert.equal(plan.scalesRun, null);
  assert.ok(!formatCostPlanLine(plan).includes(" only: "));
});

test("should print the full run and then the scales run in the cost plan line and decide the threshold on the full run", () => {
  // given
  const sixHundredMethodCodeUnderReview = numberedCodeUnderReview(600, methodCodeUnderReview);
  const scalesRun = { scales: SCALES_OF_THE_SCALES_RUN, upTo: { judgeCalls: 40, newTokens: 212_000, dollars: 1.24, wallSeconds: 260 }, afterScreen: { judgeCalls: 31, newTokens: 168_000, dollars: 0.97, wallSeconds: 210 } };

  // when
  const line = formatCostPlanLine(buildCostPlan({ codeUnderReview: sixHundredMethodCodeUnderReview, screens: NO_SCREENS, scalesRun, concurrentAgentCalls: 14 }));

  // then
  assert.match(line, /^cost plan: judge calls 600 up to · 600 after the screen · refuter calls \d+ up to · verifier calls \d+ up to · new tokens \S+ up to · \S+ after the screen · dollars about \$\S+ up to · \$\S+ after the screen · wall \d+ min up to · judge workflow waves 1 · application, module and class only: judge calls 40 up to · 31 after the screen · new tokens 212K up to · 168K after the screen · dollars about \$1\.24 up to · \$0\.97 after the screen · wall 4 min up to · threshold 2\.0M new tokens about \$\S+ · above the threshold of 750 calls or 2\.0M new tokens: yes$/);
});

test("should write the cost plan beside the prepare return and leave no file of an earlier unfiltered prepare", () => {
  // given
  const { repository } = ferryChange();
  const runFolder = scratch("laminar-cost-plan-run-");
  const review = (...args) => execFileSync("node", [path.join(scripts, "runReview.mjs"), ...args, "--run", runFolder], { encoding: "utf8" });
  review("extract", "--repo", repository, "--range", "main...change");
  review("prepare");

  // when
  const printed = review("prepare", "--judges", "correctness-prevention");

  // then
  const returned = JSON.parse(printed.split("\n").find(line => line.startsWith("RESULT ")).slice("RESULT ".length));
  const plan = JSON.parse(fs.readFileSync(path.join(runFolder, "cost-plan.json"), "utf8"));
  const written = fs.readdirSync(path.join(runFolder, "code-under-review")).filter(name => !name.includes("-judge-correctness-prevention"));
  assert.match(returned.costPlan, /^cost plan: judge calls \d+ up to/);
  assert.deepEqual(plan.filter.judges, ["judge-correctness-prevention"]);
  assert.deepEqual(plan.byJudgeType.map(costLine => costLine.judgeType), ["judge-correctness-prevention"]);
  assert.deepEqual(Object.keys(plan.scalesRun), ["scales", "upTo", "afterScreen"]);
  assert.ok(returned.costPlan.includes(` · application, module and class only: judge calls ${plan.scalesRun.upTo.judgeCalls} up to · `));
  assert.deepEqual(written, []);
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
  const hundredMethodCodeUnderReview = numberedCodeUnderReview(100, methodCodeUnderReview);

  // when
  const plan = buildCostPlan({ codeUnderReview: hundredMethodCodeUnderReview, screens: NO_SCREENS });

  // then
  const judgeDollars = plan.byJudgeType.reduce((total, costLine) => total + costLine.dollars, 0);
  const refuteStageDollars = 23 * estimateDollarsOfACall("refuter", REFUTER_FIT) + 6 * estimateDollarsOfACall("verifier", VERIFIER_CALL_FIT);
  assert.ok(Math.abs(plan.upTo.dollars - (judgeDollars + refuteStageDollars)) < 0.01);
});

test("should cost fewer dollars after the screen where the screen is measured to empty most performance judges", () => {
  // given
  const fortyPerformanceCodeUnderReview = numberedCodeUnderReview(40, performanceCodeUnderReview);

  // when
  const plan = buildCostPlan({ codeUnderReview: fortyPerformanceCodeUnderReview, screens: NO_SCREENS });

  // then
  assert.ok(plan.afterScreen.dollars < plan.upTo.dollars / 3);
});

test("should price the threshold of 2M new tokens at the dollars per new token of the plan", () => {
  // given
  const sixHundredMethodCodeUnderReview = numberedCodeUnderReview(600, methodCodeUnderReview);

  // when
  const plan = buildCostPlan({ codeUnderReview: sixHundredMethodCodeUnderReview, screens: NO_SCREENS });

  // then
  assert.ok(Math.abs(plan.thresholdDollars - 2_000_000 * plan.upTo.dollars / plan.upTo.newTokens) < 0.01);
  assert.match(formatCostPlanLine(plan), / · threshold 2\.0M new tokens about \$\d+(\.\d\d)? · above the threshold of 750 calls or 2\.0M new tokens: yes$/);
});

test("should print dollars under 10 with cents and dollars from 10 up as whole dollars", () => {
  // given
  const fewMethodCodeUnderReview = numberedCodeUnderReview(10, methodCodeUnderReview);
  const manyMethodCodeUnderReview = numberedCodeUnderReview(600, methodCodeUnderReview);

  // when
  const fewLine = formatCostPlanLine(buildCostPlan({ codeUnderReview: fewMethodCodeUnderReview, screens: NO_SCREENS }));
  const manyLine = formatCostPlanLine(buildCostPlan({ codeUnderReview: manyMethodCodeUnderReview, screens: NO_SCREENS }));

  // then
  assert.match(fewLine, / · dollars about \$\d\.\d\d up to · /);
  assert.match(manyLine, / · dollars about \$\d{2,} up to · /);
});
