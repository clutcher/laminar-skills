import { findDataWithoutOneOwner, isQuotedFrom } from "./DataWithoutOneOwner.mjs";

const STEP_THAT_FINDS_THE_KEEPER = "whereItIsKept";

const SUFFIX_OF_A_STEP = "WhereItIsKept";

const NAME_OF_THE_STEP = /^answers\.([A-Za-z0-9]+)\./;

export const isKeptInAnotherAbstraction = ({ possibleKeepers = [] }) => possibleKeepers.length > 0;

const findKeeper = (answer, { possibleKeepers = [] }) => possibleKeepers.find(({ number }) => number === answer?.keeper);

export function findFieldsOfTheKeptData(answer, fields) {
  const chosenKeeper = findKeeper(answer, fields);
  if (chosenKeeper === undefined) return undefined;

  const { keeper, fieldsOfTheKeptData } = chosenKeeper;
  const isProved = fields.textsOnTheData.some(({ text, namedKeepers, headingId }) => (namedKeepers.includes(keeper) || headingId === keeper) && isQuotedFrom([text], answer.words));
  return isProved ? fieldsOfTheKeptData : undefined;
}

const addTheSuffix = stepName => `${stepName}${SUFFIX_OF_A_STEP}`;

const readAnswersWhereItIsKept = answers => Object.fromEntries(Object.entries(answers).filter(([stepName]) => stepName.endsWith(SUFFIX_OF_A_STEP)).map(([stepName, answer]) => [stepName.slice(0, -SUFFIX_OF_A_STEP.length), answer]));

const createStepWhereItIsKept = step => ({
  ...step,
  after: [STEP_THAT_FINDS_THE_KEEPER, ...(step.after ?? []).map(addTheSuffix)],
  sees: step.sees.map(seen => seen.replace(NAME_OF_THE_STEP, (seenAnswer, stepName) => `answers.${addTheSuffix(stepName)}.`)),
  when: (answers, fields) => {
    const fieldsOfTheKeptData = findFieldsOfTheKeptData(answers[STEP_THAT_FINDS_THE_KEEPER], fields);
    return fieldsOfTheKeptData !== undefined && step.when(readAnswersWhereItIsKept(answers), fieldsOfTheKeptData);
  },
  fieldsToShow: (answers, fields) => findFieldsOfTheKeptData(answers[STEP_THAT_FINDS_THE_KEEPER], fields),
});

export const createStepsWhereItIsKept = steps => Object.fromEntries(Object.entries(steps).map(([stepName, step]) => [addTheSuffix(stepName), createStepWhereItIsKept(step)]));

export function findChangeInSeveralPlaces(answers, fields) {
  if (!isKeptInAnotherAbstraction(fields)) return findDataWithoutOneOwner(answers, fields);

  const fieldsOfTheKeptData = findFieldsOfTheKeptData(answers[STEP_THAT_FINDS_THE_KEEPER], fields);
  if (fieldsOfTheKeptData === undefined) return undefined;

  const decision = findDataWithoutOneOwner(readAnswersWhereItIsKept(answers), fieldsOfTheKeptData);
  if (decision === undefined) return undefined;
  return { ...decision, fieldsOfTheCites: fieldsOfTheKeptData, keptIn: findKeeper(answers[STEP_THAT_FINDS_THE_KEEPER], fields).keeper };
}
