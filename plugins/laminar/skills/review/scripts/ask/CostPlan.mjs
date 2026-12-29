import { MAXIMUM_STAGES_THAT_ASK_A_CALL } from "./AnswerFolder.mjs";
import { DOLLARS_PER_MILLION_TOKENS_BY_MODEL_MAP, readPricesOfTheModel } from "./TokenPrices.mjs";

export const MIXED_MODELS = "mixed";

export const NO_MODEL = "none";

export const MAXIMUM_AGENTS_OF_A_WORKFLOW = 1_000;

export const MAXIMUM_ASKS_OF_A_CALL = 2;

export const MAXIMUM_CALLS_OF_A_STAGE = MAXIMUM_AGENTS_OF_A_WORKFLOW / MAXIMUM_ASKS_OF_A_CALL;

const MAXIMUM_AGENTS_OF_A_PLANNED_CALL = MAXIMUM_ASKS_OF_A_CALL * MAXIMUM_STAGES_THAT_ASK_A_CALL;

// Measured by the cache probe of 2026-12-24 on Haiku at low effort with an agent per question, 2 questions with 3 or 4 calls each; the first call of a question, which writes its whole prompt to the cache, is left out.
export const STARTING_QUESTION_AVERAGES = Object.freeze({ newTokens: 1_750, outputTokens: 620, cacheReadTokens: 1_740 });

// A judge on Sonnet reads and writes more than a small question, so its calls are counted with the averages measured on the class judge of the code review.
const AVERAGES_BY_MODEL_MAP = Object.freeze({ haiku: STARTING_QUESTION_AVERAGES, sonnet: Object.freeze({ newTokens: 4_620, outputTokens: 560, cacheReadTokens: 21_190 }) });

// A model that nobody measured is counted with the dearest that is known, so a plan never names too little.
const MODEL_OF_THE_DEAREST_AVERAGES = "sonnet";

const DEAREST_PRICED_MODEL = "opus";

// Measured on 2026-12-26 on 36 stored runs over documents of 176 to 307 lines: the largest question stage held 1.4 to 3.1 calls for each stated part, and 2.1 in the median.
export const STARTING_CALLS_OF_A_STAGE_FOR_A_STATED_PART = 2.1;

const TOKENS_PER_MILLION = 1_000_000;

const DOLLAR_DIGITS = 2;

const countWorkflowsOfAStage = callCount => Math.ceil(callCount / MAXIMUM_CALLS_OF_A_STAGE);

export function estimateDollarsOfACall(model, averages) {
  const prices = readPricesOfTheModel(model);
  const writtenTokens = averages.newTokens - averages.outputTokens;
  return (writtenTokens * prices.cacheWrite + averages.outputTokens * prices.output + averages.cacheReadTokens * prices.cacheRead) / TOKENS_PER_MILLION;
}

export function listWarningsOnTheSize(statedPartCount) {
  const callsOfTheLargestStage = Math.round(statedPartCount * STARTING_CALLS_OF_A_STAGE_FOR_A_STATED_PART);
  if (callsOfTheLargestStage <= MAXIMUM_CALLS_OF_A_STAGE) return [];
  return [`warning: the document is long, ${statedPartCount} stated parts, so 1 question stage may need about ${callsOfTheLargestStage} calls; 1 workflow asks at most ${MAXIMUM_CALLS_OF_A_STAGE} calls, so that stage runs in about ${countWorkflowsOfAStage(callsOfTheLargestStage)} workflows, 1 after the other, and the cost grows with the calls; to pay for 1 part of the document only, give that part as its own file`];
}

function estimateStageCost(stage, callCountByModelMap) {
  const countsByModel = Object.entries(callCountByModelMap).filter(([, callCount]) => callCount > 0);
  const calls = countsByModel.reduce((total, [, callCount]) => total + callCount, 0);

  const dollars = countsByModel.reduce((total, [model, callCount]) => total + callCount * estimateDollarsOfAPlannedCall(model), 0);
  const model = countsByModel.length > 1 ? MIXED_MODELS : (countsByModel[0]?.[0] ?? NO_MODEL);
  const modelsWithoutAverages = countsByModel.map(([name]) => name).filter(name => !Object.hasOwn(AVERAGES_BY_MODEL_MAP, name));
  return { stage, calls, dollars, model, ...(modelsWithoutAverages.length === 0 ? {} : { modelsWithoutAverages }) };
}

function estimateDollarsOfAPlannedCall(model) {
  const pricedModel = Object.hasOwn(DOLLARS_PER_MILLION_TOKENS_BY_MODEL_MAP, model) ? model : DEAREST_PRICED_MODEL;
  return estimateDollarsOfACall(pricedModel, AVERAGES_BY_MODEL_MAP[model] ?? AVERAGES_BY_MODEL_MAP[MODEL_OF_THE_DEAREST_AVERAGES]);
}

export function estimateStageCosts(callsByStage) {
  return callsByStage.map(({ stage, callCountByModelMap }) => estimateStageCost(stage, callCountByModelMap));
}

const addUp = numbers => numbers.reduce((total, number) => total + number, 0);

export function addUpStageCosts(stageCosts) {
  const calls = addUp(stageCosts.map(cost => cost.calls));
  const dollars = addUp(stageCosts.map(cost => cost.dollars));
  return { calls, dollars, mostCalls: calls * MAXIMUM_AGENTS_OF_A_PLANNED_CALL, mostDollars: dollars * MAXIMUM_AGENTS_OF_A_PLANNED_CALL };
}

export const formatDollars = dollars => `$${dollars.toFixed(DOLLAR_DIGITS)}`;

function formatTheFilter({ checkIds, idPrefixes }) {
  const parts = [];
  if (checkIds.length) parts.push(`--checks ${checkIds.join(",")}`);
  if (idPrefixes.length) parts.push(`--under ${idPrefixes.join(",")}`);
  return parts.length === 0 ? "" : `, filtered by ${parts.join(" ")}`;
}

function formatTheWorkflows(callCount) {
  const workflowCount = countWorkflowsOfAStage(callCount);
  return workflowCount > 1 ? `, in ${workflowCount} workflows, 1 after the other` : "";
}

function formatTheModelsWithoutAverages(stageCosts) {
  const models = [...new Set(stageCosts.flatMap(({ modelsWithoutAverages = [] }) => modelsWithoutAverages))];
  return models.length === 0 ? [] : [`no averages are measured for ${models.join(", ")}: those calls are counted with the dearest measured averages`];
}

export function formatCostLine(stageCosts, filter) {
  const stageLines = stageCosts.map(cost => `stage ${cost.stage}: ${cost.calls} calls on ${cost.model}, ${formatDollars(cost.dollars)}${formatTheWorkflows(cost.calls)}`);
  const { dollars, mostDollars } = addUpStageCosts(stageCosts);
  return [...stageLines, ...formatTheModelsWithoutAverages(stageCosts), `total: ${formatDollars(dollars)}, and at most ${formatDollars(mostDollars)} where calls are asked again${formatTheFilter(filter)}`].join("\n");
}
