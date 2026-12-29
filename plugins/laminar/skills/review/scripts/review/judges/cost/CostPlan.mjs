import fs from "node:fs";
import os from "node:os";
import { Scale } from "../../../code/index.mjs";
import { DOLLARS_PER_MILLION_TOKENS_BY_MODEL_MAP } from "../../../ask/TokenPrices.mjs";
import { readFolderPath } from "../../../files/paths.mjs";
import { findAgentFile } from "../../../checks/CheckText.mjs";
import { getOrReadAndRemember } from "../../../collections/memos.mjs";

export const COST_PLAN_FILE = "cost-plan.json";

export const FULL_COST_PLAN_FILE = "cost-plan-full.json";

export const THRESHOLD = Object.freeze({ judgeCalls: 750, newTokens: 2_000_000 });

export const AVERAGES_MEASURED = "new tokens, output tokens and cache reads per agent call from the review runs of 2026-10-12 to 2026-10-17, the mean of the runs on fictional code and the runs on a real repository; wall seconds per judge call from earlier measured runs; possible findings per judge call before refutation, pooled over the first full review of each of 15 changes of a real repository from 2026-09-22 to 2026-10-17, for the judge types with at least 30 judge calls over at least 2 of those reviews, and 0.35 for every other judge type; for the module judge and the 2 judges of the inner abstractions, output tokens, cache reads and wall seconds from test runs on 2026-12-24, 321 calls of the module judge, 358 calls on folders and 263 calls on classes, with the new input of the first judge of the same scale, and the possible findings per judge call of that first judge; for the answer finder, 2 calls on documents on 2026-12-26, and its calls per judge call from 1 run of each of 476 eval cases";

export const DOLLARS_LEAVE_OUT = "the session that runs the review, the calls started again, a model or effort given to the workflow call, and the uncached input, which is counted at the cache write price";

const MEASURED_BY_JUDGE_TYPE_MAP = Object.freeze({
  "judge-simplicity-variable": { newTokens: 3_450, outputTokens: 420, cacheReadTokens: 12_760, wallSeconds: 8 },
  "judge-simplicity-method": { newTokens: 3_460, outputTokens: 470, cacheReadTokens: 21_130, wallSeconds: 6 },
  "judge-simplicity-class": { newTokens: 4_620, outputTokens: 560, cacheReadTokens: 21_190, wallSeconds: 9 },
  "judge-simplicity-class-inner-abstractions": { newTokens: 4_790, outputTokens: 730, cacheReadTokens: 9_190, wallSeconds: 5 },
  "judge-simplicity-module": { newTokens: 5_750, outputTokens: 1_760, cacheReadTokens: 22_870, wallSeconds: 10 },
  "judge-simplicity-module-inner-abstractions": { newTokens: 5_530, outputTokens: 1_540, cacheReadTokens: 10_000, wallSeconds: 9 },
  "judge-simplicity-decision": { newTokens: 4_260, outputTokens: 470, cacheReadTokens: 22_110, wallSeconds: 9 },
  "judge-simplicity-comment": { newTokens: 4_150, outputTokens: 380, cacheReadTokens: 10_490, wallSeconds: 6 },
  "judge-correctness-prevention": { newTokens: 4_420, outputTokens: 440, cacheReadTokens: 17_100, wallSeconds: 7 },
  "judge-correctness-validate-at-the-boundary": { newTokens: 4_270, outputTokens: 320, cacheReadTokens: 11_230, wallSeconds: 7 },
  "judge-correctness-simplicity-test-method": { newTokens: 5_000, outputTokens: 450, cacheReadTokens: 16_450, wallSeconds: 8 },
  "judge-correctness-test-plan": { newTokens: 32_790, outputTokens: 3_790, cacheReadTokens: 68_000, wallSeconds: 17 },
  "judge-performance-abstraction": { newTokens: 3_900, outputTokens: 280, cacheReadTokens: 11_570, wallSeconds: 5 },
  "judge-performance-io-paths": { newTokens: 5_860, outputTokens: 730, cacheReadTokens: 17_360, wallSeconds: 5 },
  "judge-design-over-extraction": { newTokens: 9_050, outputTokens: 700, cacheReadTokens: 11_000, wallSeconds: 9 },
  "judge-design-scoped-parameters": { newTokens: 9_190, outputTokens: 890, cacheReadTokens: 11_750, wallSeconds: 9 },
  "judge-design-leaked-details": { newTokens: 5_190, outputTokens: 380, cacheReadTokens: 14_100, wallSeconds: 9 },
  "judge-design-entry-boundary": { newTokens: 6_540, outputTokens: 750, cacheReadTokens: 14_670, wallSeconds: 9 },
  "judge-design-missing-boundary": { newTokens: 6_480, outputTokens: 740, cacheReadTokens: 15_410, wallSeconds: 9 },
  "judge-design-type-per-variant": { newTokens: 6_480, outputTokens: 740, cacheReadTokens: 15_410, wallSeconds: 9 },
});

export const FALLBACK_JUDGE_TYPE = "judge-correctness-prevention";

export const SCREEN_FIT = Object.freeze({ newTokensAtZeroBytes: 5_369, newTokensPerKilobyte: 578, outputShare: 0.1, cacheReadTokens: 9_500, wallSeconds: 18 });

export const SCREEN_ROLE_BY_KIND_MAP = Object.freeze({ presence: "screen-presence", ioRules: "screen-io" });

export const REFUTER_EFFORT = "medium";

export const REFUTER_FIT = Object.freeze({ newTokens: 8_320, outputTokens: 730, cacheReadTokens: 11_030, wallSeconds: 45, effort: REFUTER_EFFORT });

export const VERIFIER_CALL_FIT = Object.freeze({ newTokens: 9_660, outputTokens: 950, cacheReadTokens: 18_740, wallSeconds: 60 });

export const FINDER_ROLE = "answer-finder";

export const FINDER_CALL_FIT = Object.freeze({ newTokens: 16_100, outputTokens: 1_730, cacheReadTokens: 14_060, wallSeconds: 15 });

export const FINDER_CALLS_PER_JUDGE_CALL_BY_JUDGE_TYPE_MAP = Object.freeze({
  "judge-correctness-prevention": 0.03,
  "judge-simplicity-decision": 0.06,
  "judge-design-entry-boundary": 0.3,
});

export const REFUTED_SHARE = 0.25;

export const EXCLUDED_FROM_REFUTATION = Object.freeze(["judge-correctness-test-plan", "judge-performance-io-paths"]);

export const COVERED_PATHS_PER_TEST_PLAN_CALL = 2.2;

export const POSSIBLE_FINDINGS_PER_JUDGE_CALL_OF_ALL_TYPES = 0.35;

export const POSSIBLE_FINDINGS_PER_JUDGE_CALL_BY_JUDGE_TYPE = Object.freeze({
  "judge-simplicity-variable": 0.34,
  "judge-simplicity-method": 0.23,
  "judge-simplicity-class": 0.17,
  "judge-simplicity-class-inner-abstractions": 0.17,
  "judge-simplicity-module": 0.06,
  "judge-simplicity-module-inner-abstractions": 0.06,
  "judge-simplicity-decision": 0.16,
  "judge-correctness-prevention": 0.23,
  "judge-correctness-simplicity-test-method": 0.32,
  "judge-performance-abstraction": 0.01,
});

export const SCREEN_EMPTIED_SHARE_BY_JUDGE_TYPE_MAP = Object.freeze({
  "judge-correctness-prevention": 0.302,
  "judge-performance-abstraction": 0.841,
});

export const MAX_CONCURRENT_AGENT_CALLS = 16;

export const CPUS_LEFT_FREE = 2;

export const CONCURRENT_AGENT_CALLS_SETTING = "CLAUDE_CODE_WORKFLOW_MAX_CONCURRENT_AGENTS";

export function readConcurrentAgentCalls(environment = process.env, cpuCount = os.cpus().length) {
  const setting = Number.parseInt(environment[CONCURRENT_AGENT_CALLS_SETTING], 10);
  if (setting > 0) return setting;
  return Math.max(1, Math.min(MAX_CONCURRENT_AGENT_CALLS, cpuCount - CPUS_LEFT_FREE));
}

export const SCALES_OF_THE_SCALES_RUN = Object.freeze([Scale.APPLICATION.name, Scale.MODULE.name, Scale.CLASS.name]);

const FOLDER_SEGMENTS = 2;

const MODEL_LINE_PATTERN = /^model:\s*(\S+)\s*$/m;

const modelByRoleMemo = new Map();

const readModelOfTheAgentFile = role => {
  const model = (MODEL_LINE_PATTERN.exec(fs.readFileSync(findAgentFile(role), "utf8")) || [])[1];
  if (!DOLLARS_PER_MILLION_TOKENS_BY_MODEL_MAP[model]) throw new Error(`no price is known for model "${model}" of the agent ${role}; add it to DOLLARS_PER_MILLION_TOKENS_BY_MODEL_MAP`);
  return model;
};

export const readModelOfTheRole = role => getOrReadAndRemember(modelByRoleMemo, role, () => readModelOfTheAgentFile(role));

export const estimateDollarsOfACall = (role, call) => {
  const prices = DOLLARS_PER_MILLION_TOKENS_BY_MODEL_MAP[readModelOfTheRole(role)];
  const writtenTokens = call.newTokens - call.outputTokens;
  return (writtenTokens * prices.cacheWrite + call.outputTokens * prices.output + call.cacheReadTokens * prices.cacheRead) / 1_000_000;
};

const readJudgeRole = judgeType => (MEASURED_BY_JUDGE_TYPE_MAP[judgeType] ? judgeType : FALLBACK_JUDGE_TYPE);

const readMeasured = judgeType => MEASURED_BY_JUDGE_TYPE_MAP[readJudgeRole(judgeType)];

const readNewTokens = judgeType => readMeasured(judgeType).newTokens;

const readWallSeconds = judgeType => readMeasured(judgeType).wallSeconds;

const readDollars = judgeType => estimateDollarsOfACall(readJudgeRole(judgeType), readMeasured(judgeType));

const readRefuterCallsPerJudgeCall = judgeType => {
  if (judgeType === "judge-correctness-test-plan") return COVERED_PATHS_PER_TEST_PLAN_CALL;
  if (EXCLUDED_FROM_REFUTATION.includes(judgeType)) return 0;
  return POSSIBLE_FINDINGS_PER_JUDGE_CALL_BY_JUDGE_TYPE[judgeType] ?? POSSIBLE_FINDINGS_PER_JUDGE_CALL_OF_ALL_TYPES;
};

const estimateByFit = (fit, bytes) => fit.newTokensAtZeroBytes + fit.newTokensPerKilobyte * bytes / 1_024;

const estimateScreenCall = bytes => {
  const newTokens = estimateByFit(SCREEN_FIT, bytes);
  return { newTokens, outputTokens: SCREEN_FIT.outputShare * newTokens, cacheReadTokens: SCREEN_FIT.cacheReadTokens };
};

const shareKeptAfterTheScreen = call => call.canBeClosedByTheScreen
  ? 1 - (SCREEN_EMPTIED_SHARE_BY_JUDGE_TYPE_MAP[call.judgeType] ?? 0)
  : 1;

const holdsAFolder = call => call.scale === Scale.MODULE.name || call.scale === Scale.APPLICATION.name;

const splitIntoSegments = folder => folder.split("/").filter(Boolean);

const findSharedSegments = folders => folders.map(splitIntoSegments).reduce((shared, segments) => {
  let length = 0;
  while (length < shared.length && length < segments.length && shared[length] === segments[length]) length++;
  return shared.slice(0, length);
});

const readFolderOfTheCall = call => holdsAFolder(call) ? String(call.path || "") : readFolderPath(call.path || "");

const readFolderBelowTheSharedPrefix = (folder, sharedLength) => splitIntoSegments(folder).slice(0, sharedLength + FOLDER_SEGMENTS).join("/") || ".";

const isAboutAnApplication = call => call.scale === Scale.APPLICATION.name;

export function collectFolderKeys(plannedCalls) {
  const folders = plannedCalls.filter(call => !isAboutAnApplication(call)).map(readFolderOfTheCall);
  const sharedLength = folders.length ? findSharedSegments(folders).length : 0;
  const readFolderKey = call => isAboutAnApplication(call)
    ? String(call.path || "") || "."
    : call.moduleRoot || readFolderBelowTheSharedPrefix(readFolderOfTheCall(call), sharedLength);
  return new Map(plannedCalls.map(call => [call, readFolderKey(call)]));
}

const estimateCostOfJudgeCall = call => {
  const kept = shareKeptAfterTheScreen(call);
  return {
    judgeCalls: 1,
    judgeCallsAfterScreen: kept,
    newTokens: readNewTokens(call.judgeType),
    newTokensAfterScreen: kept * readNewTokens(call.judgeType),
    dollars: readDollars(call.judgeType),
    dollarsAfterScreen: kept * readDollars(call.judgeType),
    wallSeconds: readWallSeconds(call.judgeType),
    wallSecondsAfterScreen: kept * readWallSeconds(call.judgeType),
  };
};

const estimateRefuterCallsOfJudgeCall = call => {
  const refuterCalls = readRefuterCallsPerJudgeCall(call.judgeType);
  return { upTo: refuterCalls, afterScreen: shareKeptAfterTheScreen(call) * refuterCalls };
};

const NO_COST = Object.freeze({ judgeCalls: 0, judgeCallsAfterScreen: 0, newTokens: 0, newTokensAfterScreen: 0, dollars: 0, dollarsAfterScreen: 0, wallSeconds: 0, wallSecondsAfterScreen: 0 });

const addCosts = (left, right) => Object.fromEntries(Object.keys(NO_COST).map(field => [field, left[field] + right[field]]));

const readFinderCallsPerJudgeCall = call => FINDER_CALLS_PER_JUDGE_CALL_BY_JUDGE_TYPE_MAP[call.judgeType] ?? 0;

const NO_OPEN_CALLS = Object.freeze({ refuterCalls: 0, verifierCalls: 0, finderCalls: 0 });

const estimateFinderStage = finderCalls => {
  const calls = Math.round(finderCalls);
  return { finderCalls: calls, newTokens: calls * FINDER_CALL_FIT.newTokens, dollars: calls * estimateDollarsOfACall(FINDER_ROLE, FINDER_CALL_FIT) };
};

const estimateFinderStages = (plannedCalls, openFinderCalls) => ({
  upTo: estimateFinderStage(openFinderCalls + plannedCalls.reduce((total, call) => total + readFinderCallsPerJudgeCall(call), 0)),
  afterScreen: estimateFinderStage(openFinderCalls + plannedCalls.reduce((total, call) => total + shareKeptAfterTheScreen(call) * readFinderCallsPerJudgeCall(call), 0)),
});

const countFinderCalls = finderStage => (finderStage.finderCalls ? { finderCalls: finderStage.finderCalls } : {});

const roundToCents = dollars => Math.round(dollars * 100) / 100;

const roundCost = cost => ({
  judgeCalls: cost.judgeCalls,
  judgeCallsAfterScreen: Math.round(cost.judgeCallsAfterScreen),
  newTokens: Math.round(cost.newTokens),
  newTokensAfterScreen: Math.round(cost.newTokensAfterScreen),
  dollars: roundToCents(cost.dollars),
  dollarsAfterScreen: roundToCents(cost.dollarsAfterScreen),
});

const groupCosts = (plannedCalls, keyOf, keyName) => {
  const costByKeyMap = new Map();
  for (const call of plannedCalls) {
    const key = keyOf(call);
    costByKeyMap.set(key, addCosts(costByKeyMap.get(key) || NO_COST, estimateCostOfJudgeCall(call)));
  }
  return [...costByKeyMap].map(([key, cost]) => ({ [keyName]: key, ...roundCost(cost) }))
    .sort((left, right) => right.judgeCalls - left.judgeCalls || String(left[keyName]).localeCompare(String(right[keyName])));
};

const estimateScreenCallsOfAKind = (kind, batches) => batches.map(bytes => {
  const call = estimateScreenCall(bytes);
  return { newTokens: call.newTokens, dollars: estimateDollarsOfACall(SCREEN_ROLE_BY_KIND_MAP[kind], call) };
});

const estimateScreenCost = screens => {
  const everyCall = Object.entries(screens).flatMap(([kind, batches]) => estimateScreenCallsOfAKind(kind, batches));
  return {
    screenCalls: everyCall.length,
    newTokens: everyCall.reduce((total, call) => total + call.newTokens, 0),
    dollars: everyCall.reduce((total, call) => total + call.dollars, 0),
    wallSeconds: everyCall.length * SCREEN_FIT.wallSeconds,
  };
};

const estimateRefuteStage = (refuterCalls, openVerifierCalls) => {
  const verifierCalls = Math.round(refuterCalls * REFUTED_SHARE) + openVerifierCalls;
  return {
    refuterCalls,
    verifierCalls,
    newTokens: refuterCalls * REFUTER_FIT.newTokens + verifierCalls * VERIFIER_CALL_FIT.newTokens,
    dollars: refuterCalls * estimateDollarsOfACall("refuter", REFUTER_FIT) + verifierCalls * estimateDollarsOfACall("verifier", VERIFIER_CALL_FIT),
    agentSeconds: refuterCalls * REFUTER_FIT.wallSeconds + verifierCalls * VERIFIER_CALL_FIT.wallSeconds,
  };
};

export function estimateRefuterCalls(plannedCalls) {
  const estimates = plannedCalls.map(estimateRefuterCallsOfJudgeCall);
  return {
    upTo: Math.round(estimates.reduce((total, estimate) => total + estimate.upTo, 0)),
    afterScreen: Math.round(estimates.reduce((total, estimate) => total + estimate.afterScreen, 0)),
  };
}

const estimateStageWall = (calls, secondsPerCall, concurrentAgentCalls) => (calls ? Math.max(secondsPerCall, calls * secondsPerCall / concurrentAgentCalls) : 0);

const estimateWall = (agentSeconds, screening, finderStage, refuteStage, concurrentAgentCalls) => Math.round(agentSeconds / concurrentAgentCalls
  + (screening.screenCalls ? SCREEN_FIT.wallSeconds : 0)
  + estimateStageWall(finderStage.finderCalls, FINDER_CALL_FIT.wallSeconds, concurrentAgentCalls)
  + estimateStageWall(refuteStage.refuterCalls, REFUTER_FIT.wallSeconds, concurrentAgentCalls)
  + estimateStageWall(refuteStage.verifierCalls, VERIFIER_CALL_FIT.wallSeconds, concurrentAgentCalls));

// A planned call is { judgeType, scale, path, canBeClosedByTheScreen, moduleRoot?, ioPaths? }, and screens holds the bytes that each call of a screen reads. openCalls counts the calls of the second look that a run started before still waits for.
export function estimateCostTotals(plannedCalls, screens, concurrentAgentCalls = readConcurrentAgentCalls(), openCalls = NO_OPEN_CALLS) {
  const judges = plannedCalls.map(estimateCostOfJudgeCall).reduce(addCosts, NO_COST);
  const screening = estimateScreenCost(screens);
  const refuterCalls = estimateRefuterCalls(plannedCalls);
  const finderStages = estimateFinderStages(plannedCalls, openCalls.finderCalls);
  const refuteStageUpTo = estimateRefuteStage(refuterCalls.upTo + openCalls.refuterCalls, openCalls.verifierCalls);
  const refuteStageAfterScreen = estimateRefuteStage(refuterCalls.afterScreen + openCalls.refuterCalls, openCalls.verifierCalls);
  return {
    upTo: {
      judgeCalls: judges.judgeCalls,
      screenCalls: screening.screenCalls,
      refuterCalls: refuteStageUpTo.refuterCalls,
      verifierCalls: refuteStageUpTo.verifierCalls,
      ...countFinderCalls(finderStages.upTo),
      newTokens: Math.round(judges.newTokens + screening.newTokens + finderStages.upTo.newTokens + refuteStageUpTo.newTokens),
      dollars: roundToCents(judges.dollars + screening.dollars + finderStages.upTo.dollars + refuteStageUpTo.dollars),
      wallSeconds: estimateWall(judges.wallSeconds + screening.wallSeconds, screening, finderStages.upTo, refuteStageUpTo, concurrentAgentCalls),
    },
    afterScreen: {
      judgeCalls: Math.round(judges.judgeCallsAfterScreen),
      screenCalls: screening.screenCalls,
      refuterCalls: refuteStageAfterScreen.refuterCalls,
      verifierCalls: refuteStageAfterScreen.verifierCalls,
      ...countFinderCalls(finderStages.afterScreen),
      newTokens: Math.round(judges.newTokensAfterScreen + screening.newTokens + finderStages.afterScreen.newTokens + refuteStageAfterScreen.newTokens),
      dollars: roundToCents(judges.dollarsAfterScreen + screening.dollars + finderStages.afterScreen.dollars + refuteStageAfterScreen.dollars),
      wallSeconds: estimateWall(judges.wallSecondsAfterScreen + screening.wallSeconds, screening, finderStages.afterScreen, refuteStageAfterScreen, concurrentAgentCalls),
    },
  };
}

const countExcludedJudgeCalls = plannedCalls => plannedCalls.filter(call => EXCLUDED_FROM_REFUTATION.includes(call.judgeType)).length;

const summarizeRefuteStage = (plannedCalls, totals) => ({
  refuterCallsUpTo: totals.upTo.refuterCalls,
  refuterCallsAfterScreen: totals.afterScreen.refuterCalls,
  verifierCalls: totals.upTo.verifierCalls,
  excludedJudgeCalls: countExcludedJudgeCalls(plannedCalls),
  refuterEffort: REFUTER_EFFORT,
});

const readDollarsPerNewTokenOfAMethodJudgeCall = () => readDollars("judge-simplicity-method") / readNewTokens("judge-simplicity-method");

const estimateThresholdDollars = upTo => roundToCents(THRESHOLD.newTokens * (upTo.newTokens ? upTo.dollars / upTo.newTokens : readDollarsPerNewTokenOfAMethodJudgeCall()));

export const passesThreshold = upTo => upTo.judgeCalls > THRESHOLD.judgeCalls || upTo.newTokens > THRESHOLD.newTokens;

const VARIABLE_JUDGE = "judge-simplicity-variable";

const NO_SCREENS = Object.freeze({ presence: [], ioRules: [] });

export function estimateVariableJudgeCost(plannedCalls, concurrentAgentCalls = readConcurrentAgentCalls()) {
  const variableJudgeCalls = plannedCalls.filter(call => call.judgeType === VARIABLE_JUDGE);
  if (!variableJudgeCalls.length) return null;
  const { upTo } = estimateCostTotals(variableJudgeCalls, NO_SCREENS, concurrentAgentCalls);
  return { judgeCalls: upTo.judgeCalls, dollars: upTo.dollars };
}

export function estimateFilesJudgedWholeCost(wholeFiles, callsOfTheWholeFiles, concurrentAgentCalls = readConcurrentAgentCalls()) {
  const { upTo } = estimateCostTotals(callsOfTheWholeFiles, NO_SCREENS, concurrentAgentCalls);
  return { files: wholeFiles.paths.length + wholeFiles.renamed.length, renamed: wholeFiles.renamed.length, judgeCalls: upTo.judgeCalls, dollars: upTo.dollars };
}

export function buildCostPlan({ plannedCalls, screens, filter = null, scalesRun = null, waves: waveCount = 1, concurrentAgentCalls = readConcurrentAgentCalls(), variableJudge = null, wholeFiles = null, openCalls = NO_OPEN_CALLS }) {
  const totals = estimateCostTotals(plannedCalls, screens, concurrentAgentCalls, openCalls);
  const folderByCallMap = collectFolderKeys(plannedCalls);
  return {
    filter,
    threshold: THRESHOLD,
    passesThreshold: passesThreshold(totals.upTo),
    thresholdDollars: estimateThresholdDollars(totals.upTo),
    averagesMeasured: AVERAGES_MEASURED,
    dollarsLeaveOut: DOLLARS_LEAVE_OUT,
    concurrentAgentCalls,
    ...totals,
    waves: waveCount,
    refute: summarizeRefuteStage(plannedCalls, totals),
    screens: Object.fromEntries(Object.entries(screens).map(([kind, batches]) => [kind, batches.length])),
    byJudgeType: groupCosts(plannedCalls, call => call.judgeType, "judgeType"),
    byScale: groupCosts(plannedCalls, call => call.scale, "scale"),
    byFolder: groupCosts(plannedCalls, call => folderByCallMap.get(call), "folder"),
    ioPaths: plannedCalls.map(({ ioPaths }) => ioPaths).filter(ioPaths => ioPaths !== undefined),
    scalesRun,
    ...(variableJudge ? { variableJudge } : {}),
    ...(wholeFiles ? { wholeFiles } : {}),
  };
}

const formatThousands = count => count >= 1_000_000 ? `${(count / 1_000_000).toFixed(1)}M` : count >= 1_000 ? `${Math.round(count / 1_000)}K` : String(count);

const formatMinutes = seconds => `${Math.max(1, Math.round(seconds / 60))} min`;

const formatScaleNames = scales => {
  const names = scales.map(scale => scale.toLowerCase());
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names.join("");
};

const formatDollars = dollars => (dollars >= 10 ? `$${Math.round(dollars)}` : `$${dollars.toFixed(2)}`);

const formatRunPhrase = run => `new tokens ${formatThousands(run.upTo.newTokens)} up to · ${formatThousands(run.afterScreen.newTokens)} after the screen · dollars about ${formatDollars(run.upTo.dollars)} up to · ${formatDollars(run.afterScreen.dollars)} after the screen · wall ${formatMinutes(run.upTo.wallSeconds)} up to`;

const formatVariableJudgePhrase = variableJudge => (variableJudge
  ? ` · variable judge: judge calls ${variableJudge.judgeCalls} up to · dollars about ${formatDollars(variableJudge.dollars)} up to`
  : "");

const formatFilesJudgedWholePhrase = wholeFiles => (wholeFiles
  ? ` · judged whole: ${wholeFiles.files} file(s), ${wholeFiles.renamed} renamed, ${wholeFiles.judgeCalls} judge calls about ${formatDollars(wholeFiles.dollars)}`
  : "");

const formatScalesRunPhrase = scalesRun => scalesRun
  ? ` · ${formatScaleNames(scalesRun.scales)} only: judge calls ${scalesRun.upTo.judgeCalls} up to · ${scalesRun.afterScreen.judgeCalls} after the screen · ${formatRunPhrase(scalesRun)}`
  : "";

const formatFinderCallsPhrase = upTo => (upTo.finderCalls ? ` · answer finder calls ${upTo.finderCalls} up to` : "");

const formatAnsweredPhrase = answeredCount => (answeredCount > 0 ? ` · only what is left to ask, because ${answeredCount} call(s) of this run folder have their answer` : "");

export const formatCostPlanLine = (plan, answeredCount = 0) =>
  `cost plan: judge calls ${plan.upTo.judgeCalls} up to · ${plan.afterScreen.judgeCalls} after the screen · refuter calls ${plan.upTo.refuterCalls} up to · verifier calls ${plan.upTo.verifierCalls} up to${formatFinderCallsPhrase(plan.upTo)} · ${formatRunPhrase(plan)} · workflows of the judges ${plan.waves}${formatScalesRunPhrase(plan.scalesRun)}${formatVariableJudgePhrase(plan.variableJudge)}${formatFilesJudgedWholePhrase(plan.wholeFiles)}${formatAnsweredPhrase(answeredCount)} · threshold ${formatThousands(THRESHOLD.newTokens)} new tokens about ${formatDollars(plan.thresholdDollars)} · above the threshold of ${THRESHOLD.judgeCalls} calls or ${formatThousands(THRESHOLD.newTokens)} new tokens: ${plan.passesThreshold ? "yes" : "no"}${plan.filter ? " · filtered" : ""}`;
