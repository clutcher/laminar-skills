import { formatConstantsNotRead, formatConstantsWithNoValue, formatLeftOutByThePaths, formatTestBodiesLeftOut } from "./ScopeLine.mjs";

const countNames = constants => ({ count: constants.length, names: constants.map(({ name }) => name) });

const formatWhereThereAreAny = (constants = [], format) => (constants.length === 0 ? [] : [format(countNames(constants))]);

const listNoteLines = ({ reason, classes }) => [reason, ...classes.map(({ name, path }) => `- ${name}, ${path}`)];

// What the user reads of a plan beside its cost: how much is judged, and what is left out and why.
export function formatSummaryOfThePlan({ judgeCalls, leftOutByThePaths, testBodiesLeftOut, constantsWithNoValue, constantsNotRead, notAnswered = [] }) {
  return [
    `${judgeCalls.length} judge call(s), ${judgeCalls.reduce((sum, { checkIds }) => sum + checkIds.length, 0)} check(s)`,
    ...(leftOutByThePaths ? [formatLeftOutByThePaths(leftOutByThePaths)] : []),
    ...(testBodiesLeftOut ? [formatTestBodiesLeftOut(testBodiesLeftOut)] : []),
    ...formatWhereThereAreAny(constantsWithNoValue, formatConstantsWithNoValue),
    ...formatWhereThereAreAny(constantsNotRead, formatConstantsNotRead),
    ...notAnswered.flatMap(listNoteLines),
  ].map(line => `plan: ${line}`);
}
