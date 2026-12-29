import { CHANGE_MODES } from "../../../code/index.mjs";
import { ReviewFilter } from "../../prepare/ReviewFilter.mjs";

const JUDGE_TYPE_PREFIX_PATTERN = /^judge-/;

const formatCount = number => Number(number).toLocaleString("en-US");

const findJudgeCalls = plan => plan && plan.upTo ? plan.upTo.judgeCalls : null;

const wasAskedAtTheCostCheck = fullPlan => Boolean(fullPlan && fullPlan.passesThreshold);

const markAShapeRun = ({ mode }) => (mode === CHANGE_MODES.SHAPE ? true : null);

const namesNothing = ({ judges, paths, scales }) => !judges.length && !paths.length && !scales.length;

const countConstants = constants => (constants?.length ? { count: constants.length, names: constants.map(({ name }) => name) } : null);

const buildTheScopeOfTheWholeFilesOnly = wholeFiles => ({
  askedAtTheCostCheck: null,
  judges: [],
  paths: [],
  scales: [],
  leftOut: null,
  leftOutByThePaths: null,
  testBodiesLeftOut: null,
  constantsWithNoValue: null,
  constantsNotRead: null,
  judgeCallsPlanned: null,
  judgeCallsInThisRun: null,
  shapeRun: null,
  wholeFiles,
});

// What the filter of the run left out, or null where the run has none and judges no file whole.
export function createScope(runFacts, { costPlan, fullCostPlan, leftOutCountByScaleMap }) {
  const { filter, wholeFiles = null } = runFacts;
  if (namesNothing(filter)) return wholeFiles ? buildTheScopeOfTheWholeFilesOnly(wholeFiles) : null;
  return {
    askedAtTheCostCheck: wasAskedAtTheCostCheck(fullCostPlan),
    judges: filter.judges,
    paths: new ReviewFilter(filter).paths,
    scales: filter.scales,
    leftOut: leftOutCountByScaleMap,
    leftOutByThePaths: runFacts.leftOutByThePaths ?? null,
    testBodiesLeftOut: runFacts.testBodiesLeftOut ?? null,
    constantsWithNoValue: countConstants(runFacts.constantsWithNoValue),
    constantsNotRead: countConstants(runFacts.constantsNotRead),
    judgeCallsPlanned: findJudgeCalls(fullCostPlan),
    judgeCallsInThisRun: findJudgeCalls(costPlan),
    shapeRun: markAShapeRun(runFacts),
    wholeFiles,
  };
}

const isSet = value => value !== null && !(Array.isArray(value) && !value.length);

export const selectScopeProperties = scope => Object.fromEntries(Object.entries(scope).filter(([, value]) => isSet(value)));

const formatLeftOutPhrase = leftOutCountByScaleMap => Object.entries(leftOutCountByScaleMap || {}).map(([scale, count]) => `${scale.toLowerCase()} ${formatCount(count)}`).join(", ");

const formatScalesPhrase = ({ scales, leftOut }) => {
  if (!scales.length) return "";
  const leftOutPhrase = formatLeftOutPhrase(leftOut);
  return `scales: ${scales.map(scale => scale.toLowerCase()).join(", ")}${leftOutPhrase ? ` · left out: ${leftOutPhrase}` : ""}`;
};

const formatJudgesPhrase = ({ judges }) => judges.length ? `judges: ${judges.map(judgeType => judgeType.replace(JUDGE_TYPE_PREFIX_PATTERN, "")).join(", ")}` : "";

export const formatLeftOutByThePaths = leftOutByThePaths => `a path names a file, so the folders that hold it are not judged · left out: ${formatLeftOutPhrase(leftOutByThePaths)}`;

const formatPathsPhrase = ({ paths, leftOutByThePaths }) => {
  if (!paths.length) return "";
  const leftOutPhrase = formatLeftOutPhrase(leftOutByThePaths);
  return `paths: ${paths.join(", ")}${leftOutPhrase ? ` · left out: ${leftOutPhrase}` : ""}`;
};

const formatJudgeCallsPhrase = ({ judgeCallsPlanned, judgeCallsInThisRun }) => {
  if (judgeCallsInThisRun === null) return "";
  if (judgeCallsPlanned === null) return `${formatCount(judgeCallsInThisRun)} judge calls in this run`;
  return `${formatCount(judgeCallsPlanned)} judge calls planned, ${formatCount(judgeCallsInThisRun)} in this run`;
};

const formatCounted = (count, one, many) => `${formatCount(count)} ${count === 1 ? one : many}`;

export const formatTestBodiesLeftOut = ({ count, methods }) => `a shape run has no test method judge, so the bodies of ${formatCounted(count, "test method", "test methods")} are not judged: ${methods.join(", ")}`;

const formatTestBodiesPhrase = ({ testBodiesLeftOut }) => (testBodiesLeftOut ? `test bodies left out: ${formatCount(testBodiesLeftOut.count)} (${testBodiesLeftOut.methods.join(", ")})` : "");

export const formatConstantsWithNoValue = ({ count, names }) => `the shape model and the repository hold no value of ${formatCounted(count, "constant", "constants")}, so the name is not judged: ${names.join(", ")}`;

const formatConstantsWithNoValuePhrase = ({ constantsWithNoValue }) => (constantsWithNoValue ? `constants with no value left out: ${formatCount(constantsWithNoValue.count)} (${constantsWithNoValue.names.join(", ")})` : "");

export const formatConstantsNotRead = ({ count, names }) => `the repository names ${formatCounted(count, "constant", "constants")} whose value could not be read, so the name is not judged: ${names.join(", ")}`;

const formatConstantsNotReadPhrase = ({ constantsNotRead }) => (constantsNotRead ? `constants whose value was not read left out: ${formatCount(constantsNotRead.count)} (${constantsNotRead.names.join(", ")})` : "");

export function formatAcrossApplicationsLine(counts) {
  if (!counts) return "";
  const judged = [`${formatCount(counts.judged)} judged`, `${formatCount(counts.noCaller)} with no caller found`, ...(counts.notJudged ? [`${formatCount(counts.notJudged)} not judged`] : [])].join(", ");
  return `**Across applications** · ${formatCounted(counts.boundaries, "entry boundary", "entry boundaries")} in ${formatCounted(counts.applications, "application", "applications")} · ${judged} · callers are searched in this repository only, and callers in other repositories are not seen`;
}

const FILTERED_AT_THE_COST_CHECK = "filtered at the cost check";

const FILTERED_WHEN_THE_REVIEW_STARTED = "filtered when the review was started";

const formatFilterPhrase = ({ askedAtTheCostCheck }) => {
  if (askedAtTheCostCheck === null) return "";
  return askedAtTheCostCheck ? FILTERED_AT_THE_COST_CHECK : FILTERED_WHEN_THE_REVIEW_STARTED;
};

const formatFilesJudgedWholePhrase = ({ wholeFiles }) => (wholeFiles
  ? `judged whole: ${formatCount(wholeFiles.paths.length)} file(s) at module and class scale, with the design relations of their methods, ${formatCount(wholeFiles.renamed.length)} renamed file(s) at every scale`
  : "");

export function formatScopeLine(scope) {
  if (!scope) return "";
  return ["**Scope**", formatFilterPhrase(scope), formatScalesPhrase(scope), formatJudgesPhrase(scope), formatPathsPhrase(scope), formatTestBodiesPhrase(scope), formatConstantsWithNoValuePhrase(scope), formatConstantsNotReadPhrase(scope), formatFilesJudgedWholePhrase(scope), formatJudgeCallsPhrase(scope)].filter(Boolean).join(" · ");
}
