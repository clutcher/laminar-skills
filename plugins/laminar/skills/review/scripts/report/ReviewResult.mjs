import { AbstractionsFile } from "../abstractions/file/AbstractionsFile.mjs";
import fs from "node:fs";
import path from "node:path";
import { readJsonFileIfPresent, writeJsonFile } from "../files/jsonFile.mjs";
import { createPlaceKey } from "../abstractions/SourcePlace.mjs";
import { readLinesOfThePlace } from "../abstractions/StatedTextMatch.mjs";
import { CheckState } from "../checks/check-result/CheckState.mjs";
import { NotCheckedCause } from "../checks/check-result/NotCheckedReason.mjs";
import { CoverageStatus, COVERAGE_JSON_FILE } from "../document/extract/CoverageReport.mjs";
import { settleByTheDecisions } from "../results/decided/FindingSettling.mjs";
import { listCheckResultsAsRuled, listStandingFindings } from "../results/StandingFindings.mjs";
import { readVerdictByResultIdMap, VerdictRuling } from "../results/Verdict.mjs";
import { AbstractionPaths } from "./AbstractionPaths.mjs";
import { holdsAFoundFile, writeCountsIntoTheFoundFile } from "./FoundFileCounts.mjs";
import { RenderStop } from "./RenderStop.mjs";
import { formatReport } from "./ReportText.mjs";
import { ShownFindings } from "./ShownFindings.mjs";

export const REVIEW_RESULT_VERSION = 5;

export const REPORT_FILE = "report.md";

export const FINDINGS_FILE = "findings.json";

const SOURCE_SEPARATOR = ", ";

export const FINDING_KEYS = Object.freeze(["abstractionId", "abstractionPath", "failure", "checkId", "why", "places", "joinedAbstractionIds"]);

export const CONSIDERATION_KEYS = Object.freeze(["abstractionId", "abstractionPath", "failure", "checkId", "consider", "places", "joinedAbstractionIds"]);

export const DECIDED_FINDING_RESULT_KEYS = Object.freeze(["finding", "decision"]);

export const DECIDED_CONSIDERATION_RESULT_KEYS = Object.freeze(["consideration", "decision"]);

// A finding holds one of these only where its check or the second look gave it.
const OPTIONAL_KEYS_OF_A_FINDING = Object.freeze(["confidence", "whatWouldConfirm", "checkIds", "undecidedCheckIds", "missingLooks"]);

export const REVIEW_RESULT_KEYS = Object.freeze(["version", "source", "findings", "considerations", "decidedFindings", "decidedConsiderations", "leftOutByANarrowing", "checksNotAsked", "coverage", "notRead", "stageCosts"]);

// The result holds this list only where the second look rejected a finding.
export const REJECTED_FINDINGS_KEY = "rejectedFindings";

export const REJECTED_FINDING_RESULT_KEYS = Object.freeze(["finding", "fact"]);

function createPlaceWithItsText({ source, fromLine, toLine }, sourceTextByPathMap) {
  const lines = readLinesOfThePlace(sourceTextByPathMap.get(source) ?? [], { fromLine, toLine });
  if (lines === undefined) throw new RenderStop(`the source "${source}" holds no lines ${fromLine}-${toLine}, which a finding or a consideration cites`);
  return { source, fromLine, toLine, text: lines.map(line => line.trim()).join("\n") };
}

const listGivenEntries = entries => Object.fromEntries(Object.entries(entries).filter(([, value]) => value !== undefined));

export function createFinding(finding, abstractionPaths, sourceTextByPathMap, missingLooks = []) {
  const placeByKeyMap = new Map(finding.citations.map(({ place }) => [createPlaceKey(place), place]));
  const { recordId, shownName } = finding.reportedAt;
  return {
    abstractionId: recordId,
    abstractionPath: recordId === undefined ? shownName : abstractionPaths.createAbstractionPath(recordId),
    failure: finding.failure,
    checkId: finding.checkId,
    ...(finding.state === CheckState.TO_CONSIDER ? { consider: finding.claim } : { why: finding.claim }),
    places: [...placeByKeyMap.values()].map(place => createPlaceWithItsText(place, sourceTextByPathMap)),
    joinedAbstractionIds: finding.joinedRecordIds,
    ...listGivenEntries({
      confidence: finding.confidence,
      whatWouldConfirm: finding.whatWouldConfirm,
      checkIds: finding.checkIds,
      undecidedCheckIds: finding.undecidedCheckIds,
      missingLooks: missingLooks.length === 0 ? undefined : missingLooks.map(({ slot }) => slot),
    }),
  };
}

function stopOnAKeyOutsideTheForm(object, allowedKeys, where) {
  const unknownKeys = Object.keys(object).filter(key => !allowedKeys.includes(key));
  if (unknownKeys.length) throw new RenderStop(`${where} holds the unknown key ${unknownKeys.map(key => `"${key}"`).join(", ")}; the form names only ${allowedKeys.map(key => `"${key}"`).join(", ")}`);
}

export function stopOnAResultOutsideItsForm(result) {
  stopOnAKeyOutsideTheForm(result, [...REVIEW_RESULT_KEYS, REJECTED_FINDINGS_KEY], "the findings file");
  (result[REJECTED_FINDINGS_KEY] ?? []).forEach((entry, index) => {
    stopOnAKeyOutsideTheForm(entry, REJECTED_FINDING_RESULT_KEYS, `${REJECTED_FINDINGS_KEY}[${index}]`);
    stopOnAKeyOutsideTheForm(entry.finding, [...FINDING_KEYS, ...CONSIDERATION_KEYS, ...OPTIONAL_KEYS_OF_A_FINDING], `${REJECTED_FINDINGS_KEY}[${index}].finding`);
  });
  result.findings.forEach((finding, index) => stopOnAKeyOutsideTheForm(finding, [...FINDING_KEYS, ...OPTIONAL_KEYS_OF_A_FINDING], `findings[${index}]`));
  result.decidedFindings.forEach((entry, index) => {
    stopOnAKeyOutsideTheForm(entry, DECIDED_FINDING_RESULT_KEYS, `decidedFindings[${index}]`);
    stopOnAKeyOutsideTheForm(entry.finding, [...FINDING_KEYS, ...OPTIONAL_KEYS_OF_A_FINDING], `decidedFindings[${index}].finding`);
  });
  result.considerations.forEach((consideration, index) => stopOnAKeyOutsideTheForm(consideration, [...CONSIDERATION_KEYS, ...OPTIONAL_KEYS_OF_A_FINDING], `considerations[${index}]`));
  result.decidedConsiderations.forEach((entry, index) => {
    stopOnAKeyOutsideTheForm(entry, DECIDED_CONSIDERATION_RESULT_KEYS, `decidedConsiderations[${index}]`);
    stopOnAKeyOutsideTheForm(entry.consideration, [...CONSIDERATION_KEYS, ...OPTIONAL_KEYS_OF_A_FINDING], `decidedConsiderations[${index}].consideration`);
  });
}

const readCoverageFile = runFolder => readJsonFileIfPresent(path.join(runFolder, COVERAGE_JSON_FILE), undefined);

function createCoverageCounts(coverageFile, abstractionsFile) {
  if (coverageFile === undefined) return { entered: new AbstractionsFile(abstractionsFile).listAbstractionsAndDecisions().length, readAndNothingFound: 0, notRead: 0, droppedBySpanCheck: 0, leftOutByTheScript: 0 };
  const counts = coverageFile.countsByStatus ?? {};
  return {
    entered: counts[CoverageStatus.ENTERED] ?? 0,
    readAndNothingFound: counts[CoverageStatus.READ_AND_NOTHING_FOUND] ?? 0,
    notRead: counts[CoverageStatus.NOT_READ] ?? 0,
    droppedBySpanCheck: counts[CoverageStatus.DROPPED_BY_THE_QUOTED_NAME_CHECK] ?? 0,
    leftOutByTheScript: counts[CoverageStatus.LEFT_OUT_BY_THE_SCRIPT] ?? 0,
  };
}

function listFailuresNotAsked(failuresOfTheReview, checks) {
  const askedFailures = new Set(checks.map(check => check.failure));
  return failuresOfTheReview.filter(failure => !askedFailures.has(failure));
}

const listPairsLeftOutByANarrowing = checkResults => checkResults
  .filter(({ notCheckedReason }) => notCheckedReason?.cause === NotCheckedCause.NARROWED_BY_THE_PROJECT)
  .map(({ target: { ids: [abstractionId] }, checkId, notCheckedReason: { cause, narrowedAt } }) =>
    ({ abstractionId, checkId, reason: cause, conventionsFile: narrowedAt.place.source, conventionsLine: narrowedAt.text }));

function listChecksThatRan(checks, checkResults) {
  const checkIds = new Set(checkResults.filter(({ state }) => state !== CheckState.NOT_ASKED).map(result => result.checkId));
  return checks.filter(check => checkIds.has(check.id));
}

const listCoveredPaths = ({ checkResults }) => checkResults.flatMap(({ coveredPaths = [] }) => coveredPaths);

// A finding or a covered path that the second look is not complete on stands as the steps before left it. A member of a combine and a rejected finding stand no more, so they are not listed.
function listLooksNotTaken(resultsContent, standingFindings) {
  const resultByIdMap = new Map([...standingFindings, ...listCoveredPaths(resultsContent)].map(result => [result.id, result]));
  return (resultsContent.missingLooks ?? []).flatMap(({ resultId, slot, isNotFilled, leftOutBecause }) => {
    const result = resultByIdMap.get(resultId);
    return result === undefined ? [] : [{ result, slot, isNotFilled, leftOutBecause }];
  });
}

function listPathsFoundNotCovered(resultsContent) {
  const verdictByResultIdMap = readVerdictByResultIdMap(resultsContent.verdicts ?? []);
  return listCoveredPaths(resultsContent).flatMap(coveredPath => {
    const verdict = verdictByResultIdMap.get(coveredPath.id);
    const isNamed = coveredPath.claimWhenRejected === undefined && verdict?.ruling === VerdictRuling.REJECT;
    return isNamed ? [{ coveredPath, fact: verdict.fact }] : [];
  });
}

function listRejectedFindings(resultsContent) {
  const verdictByResultIdMap = readVerdictByResultIdMap(resultsContent.verdicts ?? []);
  const everyFinding = [...resultsContent.checkResults.flatMap(({ findings }) => findings), ...(resultsContent.joinedFindings ?? [])];
  // A member of a combine stands in the combined finding, whatever a verdict on the member alone says.
  const combinedIds = new Set(everyFinding.filter(({ checkIds }) => checkIds !== undefined).map(({ id }) => id));
  return everyFinding.filter(({ joinedInto }) => !combinedIds.has(joinedInto)).flatMap(finding => {
    const verdict = verdictByResultIdMap.get(finding.id);
    return verdict?.ruling === VerdictRuling.REJECT ? [{ finding, fact: verdict.fact }] : [];
  });
}

export function createReviewResult(runFolder, resultsContent, { checks, failuresOfTheReview, abstractionsFile, sourceTextByPathMap, stageCosts }) {
  const abstractionPaths = new AbstractionPaths(abstractionsFile);
  const standingFindings = listStandingFindings(resultsContent, new AbstractionsFile(abstractionsFile));
  const isAQuestion = finding => finding.state === CheckState.TO_CONSIDER;
  const settledFindings = settleByTheDecisions(standingFindings.filter(finding => !isAQuestion(finding)), resultsContent.decidedFindings);
  const settledConsiderations = settleByTheDecisions(standingFindings.filter(isAQuestion), resultsContent.decidedFindings);
  const missingLooksByResultIdMap = Map.groupBy(resultsContent.missingLooks ?? [], ({ resultId }) => resultId);
  const createFindingOfTheRun = finding => createFinding(finding, abstractionPaths, sourceTextByPathMap, missingLooksByResultIdMap.get(finding.id));
  const rejectedFindings = listRejectedFindings(resultsContent).map(({ finding, fact }) => ({ finding: createFindingOfTheRun(finding), fact }));
  const coverageFile = readCoverageFile(runFolder);
  const result = {
    version: REVIEW_RESULT_VERSION,
    source: resultsContent.sources.join(SOURCE_SEPARATOR),
    findings: settledFindings.open.map(createFindingOfTheRun),
    considerations: settledConsiderations.open.map(createFindingOfTheRun),
    decidedFindings: settledFindings.decided.map(({ finding, decision }) => ({ finding: createFindingOfTheRun(finding), decision })),
    decidedConsiderations: settledConsiderations.decided.map(({ finding: consideration, decision }) => ({ consideration: createFindingOfTheRun(consideration), decision })),
    leftOutByANarrowing: listPairsLeftOutByANarrowing(resultsContent.checkResults),
    checksNotAsked: listFailuresNotAsked(failuresOfTheReview, checks),
    coverage: createCoverageCounts(coverageFile, abstractionsFile),
    notRead: coverageFile?.notRead ?? [],
    stageCosts,
    ...(rejectedFindings.length === 0 ? {} : { [REJECTED_FINDINGS_KEY]: rejectedFindings }),
  };
  const shownFindings = new ShownFindings(abstractionsFile, sourceTextByPathMap, abstractionPaths, checks);
  const createShownFinding = finding => shownFindings.createShownFinding(finding);
  const shown = {
    findings: settledFindings.open.map(createShownFinding),
    considerations: settledConsiderations.open.map(createShownFinding),
    decided: [...settledFindings.decided, ...settledConsiderations.decided].map(({ finding, decision }) => ({ finding: createShownFinding(finding), decision })),
  };
  const resultsAsRuled = listCheckResultsAsRuled(resultsContent);
  const extras = {
    abstractionPaths,
    checksThatRan: listChecksThatRan(checks, resultsContent.checkResults),
    notAsked: resultsContent.checkResults.filter(checkResult => checkResult.state === CheckState.NOT_ASKED),
    hasSeveralSources: abstractionsFile.sources.length > 1,
    sourcePaths: abstractionsFile.sources.map(source => source.path),
    isAFoundFileWritten: holdsAFoundFile(runFolder),
    ownSection: resultsContent.ownSection,
    notJudged: resultsAsRuled.filter(({ state }) => state === CheckState.NOT_JUDGED),
    looksNotTaken: listLooksNotTaken(resultsContent, standingFindings),
    pathsFoundNotCovered: listPathsFoundNotCovered(resultsContent),
    failedBesideADrop: resultsAsRuled.filter(({ state, unusableBecause }) => state === CheckState.FAIL && unusableBecause !== undefined),
  };
  return { result, shown, extras };
}

export function writeFindingsAndReport(runFolder, resultsContent, run) {
  const { result, shown, extras } = createReviewResult(runFolder, resultsContent, run);
  stopOnAResultOutsideItsForm(result);
  fs.writeFileSync(path.join(runFolder, REPORT_FILE), formatReport(result, shown, extras));
  writeJsonFile(path.join(runFolder, FINDINGS_FILE), result);
  if (extras.isAFoundFileWritten) writeCountsIntoTheFoundFile(runFolder, result);
  return result;
}
