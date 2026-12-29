import { findDeployableFolder, readApplicationName } from "../../code/index.mjs";
import { Finding } from "../../results/Finding.mjs";
import { listEntryBoundaries } from "./EntryBoundaries.mjs";
import { readFactsOfTheRun } from "./FactsOfTheRun.mjs";
import { JudgedCode } from "./JudgedCode.mjs";
import { listCodesInTheOrderOfTheAnswers } from "./OrderOfTheAnswers.mjs";
import { readReportedCoveredPath, readReportedFinding } from "./ReportedFinding.mjs";
import { sortInTheOrderOfTheScripts } from "./ScriptChecks.mjs";
import { listMatchingKeyPlaces } from "./SearchedWords.mjs";
import { CallersOfTheBoundary } from "./groups/CallersOfTheBoundary.mjs";
import { createFixGroups } from "./groups/FixGroups.mjs";
import { splitSetsFoldedIntoAUse } from "./groups/FoldedSets.mjs";
import { splitByWhatTheScriptSettled } from "./groups/SettledByTheScript.mjs";
import { TypesOfTheSchema } from "./groups/TypesOfTheSchema.mjs";
import { isACopyInAnotherApplication } from "./marks/Considerations.mjs";

function sortInTheOrderOfTheAnswers(results, codeByCallIdMap) {
  const rankByCallIdMap = new Map(listCodesInTheOrderOfTheAnswers(codeByCallIdMap.values()).map(({ judgeCall }, rank) => [judgeCall.id, rank]));
  return [...results].sort((left, right) => rankByCallIdMap.get(left.judgeCallId) - rankByCallIdMap.get(right.judgeCallId) || left.position - right.position);
}

export const isRaisedByTheScript = ({ scriptCheck }) => scriptCheck !== undefined;

export const isSettledByTheScript = ({ findings }) => findings.every(isRaisedByTheScript);

const COUNTED_IDS = /^[A-Z]+(\d+)$/;

const readNumber = id => Number(COUNTED_IDS.exec(id)[1]);

function addTheApplicationsOfItsPlaces(finding, applicationRoots) {
  if (finding.alsoAt === undefined) return finding;
  const ownFolder = findDeployableFolder(finding.file, applicationRoots);
  const alsoAt = finding.alsoAt.map(place => {
    const application = readApplicationName(place.file, applicationRoots);
    if (!application) return place;
    return { ...place, application, ...(findDeployableFolder(place.file, applicationRoots) === ownFolder ? { isInItsOwnApplication: true } : {}) };
  });
  return { ...finding, alsoAt };
}

const markTheCopyInAnotherApplication = (finding, codeByCallIdMap, applicationRoots) => ({ ...finding, isACopyInAnotherApplication: isACopyInAnotherApplication(finding, codeByCallIdMap.get(finding.judgeCallId), applicationRoots) });

function numberTheFindings(groups) {
  let number = 0;
  return groups.map(group => (isSettledByTheScript(group) ? group : { ...group, findings: group.findings.map(finding => ({ ...finding, number: ++number })) }));
}

const listFindingsOfTheResults = ({ checkResults }) => checkResults.flatMap(({ findings }) => findings).map(finding => new Finding(finding));

// The findings of 1 run as the report and the second look show them: folded, grouped by the fix that they need, and numbered. The covered paths go on from the last number.
// - results: the content of results.json, or the check results before the second look;
// - given: { runFolder, abstractionsFile, enrichments, runFacts }, as the engine gives it to decide.
export function groupTheFindingsOfTheRun(results, given) {
  const { runFacts } = given;
  const run = readFactsOfTheRun(given);
  const judgeCallByIdMap = new Map(runFacts.judgeCalls.map(judgeCall => [judgeCall.id, judgeCall]));
  const codeByCallIdMap = new Map(runFacts.judgeCalls.map(judgeCall => [judgeCall.id, new JudgedCode(judgeCall, given)]));
  const reported = listFindingsOfTheResults(results).map(finding => readReportedFinding(finding, { given, names: run.names, judgeCallByIdMap }));
  const foundByTheScript = sortInTheOrderOfTheScripts(reported.filter(isRaisedByTheScript), runFacts.judgedOrder);
  const ofTheJudges = sortInTheOrderOfTheAnswers(reported.filter(finding => !isRaisedByTheScript(finding)), codeByCallIdMap)
    .map(finding => markTheCopyInAnotherApplication(finding, codeByCallIdMap, run.applicationRoots));

  const splitByTheScript = splitByWhatTheScriptSettled(ofTheJudges, foundByTheScript);
  const splitBySets = splitSetsFoldedIntoAUse(splitByTheScript.kept);
  const findings = [...splitBySets.kept, ...foundByTheScript.filter(({ leftOutByTheProject }) => leftOutByTheProject === undefined)];
  const callersOfTheBoundary = new CallersOfTheBoundary(listEntryBoundaries(given));
  const typesOfTheSchema = new TypesOfTheSchema(given);
  const grouped = createFixGroups(findings, {
    applicationOf: file => findDeployableFolder(file, run.applicationRoots) || "",
    matchingKeyPlacesOf: judgeCallId => (codeByCallIdMap.has(judgeCallId) ? listMatchingKeyPlaces(codeByCallIdMap.get(judgeCallId)) : []),
  }).map(group => ({ ...group, findings: group.findings.map(finding => addTheApplicationsOfItsPlaces(finding, run.applicationRoots)) }));
  const groups = numberTheFindings(grouped.map(group => typesOfTheSchema.addTheTypeTo(callersOfTheBoundary.addTheCallersTo(group))));
  const findingCount = groups.flatMap(group => group.findings).filter(({ number }) => number !== undefined).length;
  const everyCoveredPath = results.checkResults.flatMap(checkResult => checkResult.coveredPaths ?? []).map(coveredPath => ({ ...readReportedCoveredPath(coveredPath, { judgeCallByIdMap }), position: readNumber(coveredPath.id) }));
  return {
    groups,
    coveredPaths: sortInTheOrderOfTheAnswers(everyCoveredPath, codeByCallIdMap).map(({ position, ...coveredPath }, index) => ({ ...coveredPath, number: findingCount + index + 1 })),
    foundByTheScript,
    foldedIntoTheScript: splitByTheScript.folded,
    foldedIntoAUse: splitBySets.folded,
    leftOutByTheProject: [...foundByTheScript.filter(({ leftOutByTheProject }) => leftOutByTheProject !== undefined), ...splitByTheScript.leftOutByTheProject],
  };
}
