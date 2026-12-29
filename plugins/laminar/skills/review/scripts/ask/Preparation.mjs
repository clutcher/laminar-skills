import { TargetAbstractionIds } from "../abstractions/TargetAbstractionIds.mjs";
import { listStagesOfTheCheck } from "../checks/CheckFolder.mjs";
import { createGiven } from "./Given.mjs";
import { createAnswerByStepNameMap, createCallsOfTheStage, formatPairKey, listStepsOfThePair, listUnansweredStepNames, StepState } from "./StageCalls.mjs";

const FIRST_STAGE_OF_THE_PREPARATION = "prepare";

export const isAStageOfThePreparation = stage => String(stage).startsWith(FIRST_STAGE_OF_THE_PREPARATION);

export function listStagesOfThePreparation(preparation) {
  if (preparation === null) return [];
  return listStagesOfTheCheck(preparation).map((stepNames, index) => (index === 0 ? FIRST_STAGE_OF_THE_PREPARATION : `${FIRST_STAGE_OF_THE_PREPARATION}-${index + 1}`));
}

const createPairOfThePreparation = (preparation, source) => ({
  check: preparation,
  target: new TargetAbstractionIds([]),
  judgedIds: [],
  fields: undefined,
  source,
  pairOfTheCheckByIdMap: new Map(),
});

export const listCallsOfThePreparation = (preparation, source, findAnswerByHash) =>
  listStagesOfThePreparation(preparation).flatMap(stage => createCallsOfThePreparation(preparation, source, findAnswerByHash, stage));

export function createCallsOfThePreparation(preparation, source, findAnswerByHash, stage) {
  const round = listStagesOfThePreparation(preparation).indexOf(stage) + 1;
  return createCallsOfTheStage([createPairOfThePreparation(preparation, source)], findAnswerByHash, round);
}

export function countCallsOfThePreparation(preparation) {
  return listStagesOfTheCheck(preparation).map(stepNames => {
    const modelsByMap = Map.groupBy(stepNames, stepName => preparation.steps[stepName].model);
    return Object.fromEntries([...modelsByMap].map(([model, names]) => [model, names.length]));
  });
}

// A step waits only for the enrichments that the preparation names, so 1 that it makes and does not name would be missed without a word.
function stopOnAnEnrichmentThatIsNotNamed(prepared, { enrichmentNames }, createKey) {
  const unnamed = prepared.find(({ name }) => !enrichmentNames.includes(name));
  if (unnamed !== undefined) throw createKey.createStop(`makes the enrichment ${unnamed.name}, which "enrichmentNames" does not name`);
}

// The enrichments are made from the saved answers each time. Where only an early round has an answer, they are made from that one.
function prepareTheEnrichments(preparation, source, findAnswerByHash) {
  const stepByNameMap = listStepsOfThePair(createPairOfThePreparation(preparation, source), findAnswerByHash);
  const isThePreparationComplete = listUnansweredStepNames(stepByNameMap).length === 0;
  const isAnyStepAnswered = [...stepByNameMap.values()].some(step => step.state === StepState.ANSWERED);
  const answers = createAnswerByStepNameMap(stepByNameMap);
  const createKey = preparation.declarationKey.createInnerKey("createEnrichments");
  const prepared = isAnyStepAnswered ? createKey.callTheFunction(() => preparation.createEnrichments(answers, createGiven({ source }, {}))) : [];

  stopOnAnEnrichmentThatIsNotNamed(prepared, preparation, createKey);

  const enrichments = source.enrichments.createFileWithTheChanged(enrichment => enrichment);
  for (const enrichment of prepared) createKey.callTheFunction(() => enrichments.addEnrichment(enrichment));
  return { ...source, enrichments, isThePreparationComplete, owedEnrichmentNames: isThePreparationComplete ? [] : preparation.enrichmentNames };
}

export function addThePreparation(pairs, preparation, findAnswerByHash) {
  if (preparation === null || pairs.length === 0) return pairs;

  const source = prepareTheEnrichments(preparation, pairs[0].source, findAnswerByHash);
  const pairOfTheCheckByIdMapByCheckMap = new Map(pairs.map(pair => [pair.check, new Map()]));
  return pairs.map(pair => {
    const pairOfTheCheckByIdMap = pairOfTheCheckByIdMapByCheckMap.get(pair.check);
    const preparedPair = { ...pair, source, pairOfTheCheckByIdMap };
    pairOfTheCheckByIdMap.set(formatPairKey(pair.target), preparedPair);
    return preparedPair;
  });
}
