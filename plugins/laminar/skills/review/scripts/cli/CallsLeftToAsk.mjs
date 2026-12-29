import { estimateStageCosts } from "../ask/CostPlan.mjs";
import { isAStageOfThePreparation } from "../ask/Preparation.mjs";
import { createSendings } from "../ask/Sendings.mjs";
import { listStepsOfThePair, StepState } from "../ask/StageCalls.mjs";

const sumByModel = (left, right) => Object.fromEntries([...new Set([...Object.keys(left), ...Object.keys(right)])].map(model => [model, (left[model] ?? 0) + (right[model] ?? 0)]));

const takeAwayByModel = (most, taken) => Object.fromEntries(Object.entries(most).map(([model, count]) => [model, Math.max(0, count - (taken[model] ?? 0))]));

const countSendings = calls => Object.fromEntries([...Map.groupBy(createSendings(calls), ({ model }) => model)].map(([model, sendings]) => [model, sendings.length]));

// What a plan still has to ask where its run folder holds answers from before. A later call is known only once the answers before it are, so a pair that is not finished counts with the most calls that it can make.
export class CallsLeftToAsk {
  #plannedRun;
  #callsByStageMap;
  #steps;

  constructor(plannedRun) {
    this.#plannedRun = plannedRun;
    this.#callsByStageMap = new Map(plannedRun.listStages().map(stage => [stage, plannedRun.createCalls(stage)]));
    this.#steps = plannedRun.listPreparedPairs().map(pair => ({ pair, steps: [...listStepsOfThePair(pair, plannedRun.findAnswerByHash).entries()].map(([stepName, step]) => ({ stepName, ...step })) }));
  }

  get answeredCount() {
    return [...this.#callsByStageMap.values()].flatMap(calls => this.#listAnswered(calls)).length;
  }

  // The steps of the checks that wait for an answer, each with the agent that gives it and the ids of its target.
  listOpenSteps() {
    return this.#steps.flatMap(({ pair, steps }) => steps.filter(({ state }) => state === StepState.UNANSWERED)
      .map(({ stepName }) => ({ agent: pair.check.steps[stepName].agent, target: pair.target })));
  }

  countOpenSendings(stage) {
    return createSendings(this.#listOpen(stage)).length;
  }

  waitsForThePreparation() {
    return [...this.#callsByStageMap.keys()].filter(isAStageOfThePreparation).some(stage => this.countOpenSendings(stage) > 0);
  }

  estimateCosts() {
    const unfinishedPairs = this.#steps.filter(({ steps }) => steps.some(({ state }) => state === StepState.UNANSWERED)).map(({ pair }) => pair);
    const mostByStageMap = new Map(this.#plannedRun.countTheMostCallsByStage(unfinishedPairs).map(({ stage, callCountByModelMap }) => [stage, callCountByModelMap]));
    const answeredOfThePairs = new Set(this.#steps.filter(({ pair }) => unfinishedPairs.includes(pair)).flatMap(({ steps }) => steps.flatMap(({ calls }) => calls.map(({ callHash }) => callHash))));
    return estimateStageCosts([...this.#callsByStageMap.keys()].map(stage => {
      const open = countSendings(this.#listOpen(stage));
      if (isAStageOfThePreparation(stage)) return { stage, callCountByModelMap: open };
      if (!Number.isInteger(stage)) return { stage, callCountByModelMap: sumByModel(mostByStageMap.get(stage) ?? {}, open) };
      const answered = this.#listAnswered(this.#callsByStageMap.get(stage)).filter(({ callHash }) => answeredOfThePairs.has(callHash));
      return { stage, callCountByModelMap: takeAwayByModel(mostByStageMap.get(stage) ?? {}, countSendings(answered)) };
    }));
  }

  #listAnswered(calls) {
    return calls.filter(({ callHash }) => this.#plannedRun.findAnswerByHash(callHash) !== undefined);
  }

  #listOpen(stage) {
    return this.#callsByStageMap.has(stage) ? this.#plannedRun.createCallsWithNoAnswer(stage) : [];
  }
}
