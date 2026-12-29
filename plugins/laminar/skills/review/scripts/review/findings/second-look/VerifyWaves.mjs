// Each refuter call can bring a verifier call, and both stay under the 1000 agent calls of 1 workflow.
export const MAX_REFUTER_CALLS_PER_WAVE = 450;

// Whole lists stay in 1 wave, and a list over the cap takes a wave of its own.
export function splitIntoVerifyWaves(lists, countRefuterCalls, cap = MAX_REFUTER_CALLS_PER_WAVE) {
  const waves = [[]];
  let refuterCalls = 0;
  for (const list of lists) {
    const calls = countRefuterCalls(list);
    if (waves.at(-1).length && refuterCalls + calls > cap) {
      waves.push([]);
      refuterCalls = 0;
    }
    waves.at(-1).push(list);
    refuterCalls += calls;
  }
  return waves;
}
