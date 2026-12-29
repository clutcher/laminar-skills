const createPrices = (modelIds, prices) => Object.freeze({ modelIds: Object.freeze(modelIds), ...prices });

// The list prices of https://platform.claude.com/docs/en/about-claude/pricing, read on 2026-12-29. The versions 5.5 and 5.6 of a model have 1 price there.
export const DOLLARS_PER_MILLION_TOKENS_BY_MODEL_MAP = Object.freeze({
  opus: createPrices(["claude-opus-5-6", "claude-opus-5-5"], { input: 4, cacheWrite: 5, cacheWriteForAnHour: 8, cacheRead: 0.2, output: 20 }),
  sonnet: createPrices(["claude-sonnet-5-6", "claude-sonnet-5-5"], { input: 2, cacheWrite: 2.5, cacheWriteForAnHour: 4, cacheRead: 0.1, output: 10 }),
  haiku: createPrices(["claude-haiku-5-5"], { input: 0.1, cacheWrite: 0.125, cacheWriteForAnHour: 0.2, cacheRead: 0.01, output: 0.5 }),
});

export function readPricesOfTheModel(model) {
  const prices = DOLLARS_PER_MILLION_TOKENS_BY_MODEL_MAP[model];
  if (prices === undefined) throw new Error(`no price is known for the model "${model}"; add its prices to DOLLARS_PER_MILLION_TOKENS_BY_MODEL_MAP`);
  return prices;
}

// A transcript names the model of a request by its full id.
export function readPricesOfTheRequest({ model, requestId }) {
  const prices = Object.values(DOLLARS_PER_MILLION_TOKENS_BY_MODEL_MAP).find(({ modelIds }) => modelIds.includes(model));
  if (prices === undefined) throw new Error(`no price is known for the model "${model}" of the request ${requestId}; add its id to DOLLARS_PER_MILLION_TOKENS_BY_MODEL_MAP`);
  return prices;
}
