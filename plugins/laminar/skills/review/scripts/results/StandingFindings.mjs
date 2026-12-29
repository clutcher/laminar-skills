import { Finding, readNumberOfTheFindingId } from "./Finding.mjs";
import { FindingState } from "../checks/check-result/FindingState.mjs";
import { isALowering, readVerdictByResultIdMap, selectTheLowestConfidence, VerdictRuling } from "./Verdict.mjs";
import { StepState } from "../ask/StageCalls.mjs";
import { CheckState } from "../checks/check-result/CheckState.mjs";
import { NotCheckedCause, NotCheckedReason } from "../checks/check-result/NotCheckedReason.mjs";
import { isJoinedByKeeper } from "./joins/KeeperJoining.mjs";

// The code review asks it in the same words.
const EXISTING_CODE_QUESTION = "The change did not touch this code. Should it change now, in a later change, or stay as it is?";

const compareText = (left, right) => (left < right ? -1 : left > right ? 1 : 0);

export function compareByRecordAndCheck(indexedFile) {
  const indexByRecordIdMap = new Map(indexedFile.listAbstractionsAndDecisions().map((record, index) => [record.id, index]));
  return (left, right) => indexByRecordIdMap.get(left.recordId) - indexByRecordIdMap.get(right.recordId) || compareText(left.checkId, right.checkId);
}

// Where 2 findings stand on 1 record under 1 check, a joined one counts as its first member where they were joined by keeper, else as its last.
function createPositionReading(findings) {
  const membersByStandingIdMap = Map.groupBy(findings.filter(({ joinedInto }) => joinedInto !== undefined), ({ joinedInto }) => joinedInto);
  const readPosition = finding => {
    const members = (membersByStandingIdMap.get(finding.id) ?? []).filter(member => member.state === finding.state);
    if (members.length === 0) return readNumberOfTheFindingId(finding.id);

    const positions = members.map(readPosition);
    return isJoinedByKeeper(members) ? Math.min(...positions) : Math.max(...positions);
  };
  return readPosition;
}

export const listEveryFinding = ({ checkResults, joinedFindings }) => [...checkResults.flatMap(({ findings }) => findings), ...joinedFindings];

const readTheConfidence = (finding, verdict) => (isALowering(verdict) ? selectTheLowestConfidence([finding.confidence, verdict.confidence]) : finding.confidence);

const readWhatWouldConfirm = (finding, verdict) => (isALowering(verdict) && verdict.whatWouldConfirm?.trim()) || finding.whatWouldConfirm;

// A question that no verdict proved is asked in the words of what is still open, where the answer finder gave them.
function createQuestionAsAsked(finding) {
  const stillOpen = finding.openQuestion ?? finding.whatWouldConfirm;
  if (stillOpen === undefined) return finding;
  return new Finding({ ...finding, claim: stillOpen, whatWouldConfirm: undefined, openQuestion: undefined });
}

// A verdict changes no stored finding. A question that a verdict keeps or lowers is proved, so it stands as a failure. A failure on code that the change did not touch is a question, as in the code review.
function createFindingAsRuled(finding, verdict) {
  if (finding.isAQuestion() && verdict === undefined) return createQuestionAsAsked(finding);

  const inChange = verdict?.inChange ?? finding.inChange;
  const isMovedToTheQuestions = inChange === false;
  const confidence = readTheConfidence(finding, verdict);
  const whatWouldConfirm = readWhatWouldConfirm(finding, verdict);
  const isUnchanged = !finding.isAQuestion() && !isMovedToTheQuestions && inChange === finding.inChange && confidence === finding.confidence && whatWouldConfirm === finding.whatWouldConfirm;
  if (isUnchanged) return finding;

  const claim = finding.isAQuestion() ? finding.claimWhenProved ?? finding.claim : finding.claim;
  const ruled = isMovedToTheQuestions ? { state: FindingState.TO_CONSIDER, claim: `${EXISTING_CODE_QUESTION} Found: ${claim}` } : { state: FindingState.FAIL, claim };
  return new Finding({ ...finding, ...ruled, confidence, inChange, whatWouldConfirm });
}

// A rejected finding takes its members with it. A question that the join took into it stays, because the fact of the reject speaks only of the failure.
function createReadingOfTheRejected(verdictByResultIdMap) {
  const isRejected = id => verdictByResultIdMap.get(id)?.ruling === VerdictRuling.REJECT;
  return {
    isStanding: finding => !isRejected(finding.id) && (finding.joinedInto === undefined || (finding.isAQuestion() && isRejected(finding.joinedInto))),
    isRejectedOrTakenByOne: finding => (finding.joinedInto === undefined ? isRejected(finding.id) : !finding.isAQuestion() && isRejected(finding.joinedInto)),
  };
}

const listStepNamesWithNoAnswer = (steps = {}) => Object.entries(steps).filter(([, { state }]) => state === StepState.UNANSWERED).map(([stepName]) => stepName);

function findAnswerThatIsMissingBesideTheFindings({ unusableBecause, unansweredTargets, steps }) {
  const unansweredStepNames = listStepNamesWithNoAnswer(steps);
  if (unansweredStepNames.length > 0) return new NotCheckedReason({ cause: NotCheckedCause.ANSWER_IS_MISSING, unansweredStepNames });
  if (unansweredTargets !== undefined) return new NotCheckedReason({ cause: NotCheckedCause.ANSWER_ON_ANOTHER_TARGET_IS_MISSING, unansweredTargets });
  return unusableBecause === undefined ? undefined : new NotCheckedReason({ cause: NotCheckedCause.ANSWER_COULD_NOT_BE_USED, unusableBecause });
}

// Where no finding is left of a check that also missed an answer or had an unusable one, the check is not judged, because such an answer never reads as a pass.
function createResultWithNoFindingLeft(checkResult) {
  if (checkResult.state !== CheckState.FAIL && checkResult.state !== CheckState.TO_CONSIDER) return { ...checkResult, findings: [] };
  const notCheckedReason = findAnswerThatIsMissingBesideTheFindings(checkResult);
  return { ...checkResult, findings: [], state: notCheckedReason?.determineState() ?? CheckState.PASS, notCheckedReason };
}

function createResultAsRuled(checkResult, findings) {
  if (findings.length === 0) return createResultWithNoFindingLeft(checkResult);
  return { ...checkResult, findings, state: findings.some(finding => !finding.isAQuestion()) ? CheckState.FAIL : CheckState.TO_CONSIDER };
}

// The results of the checks as a reader of a run counts them: a rejected finding is not found, and each other one stands as ruled.
export function listCheckResultsAsRuled({ checkResults, verdicts = [] }) {
  const verdictByResultIdMap = readVerdictByResultIdMap(verdicts);
  const { isRejectedOrTakenByOne } = createReadingOfTheRejected(verdictByResultIdMap);
  return checkResults.map(checkResult => {
    const storedFindings = checkResult.findings.map(finding => new Finding(finding));
    const keptFindings = storedFindings.filter(finding => !isRejectedOrTakenByOne(finding));
    const findings = keptFindings.map(finding => createFindingAsRuled(finding, verdictByResultIdMap.get(finding.id)));
    const isAsStored = findings.length === storedFindings.length && findings.every((finding, index) => finding === storedFindings[index]);
    return isAsStored ? checkResult : createResultAsRuled(checkResult, findings);
  });
}

function sortByRecordAndPosition(findings, everyFinding, indexedFile) {
  const readPosition = createPositionReading(everyFinding);
  const compare = compareByRecordAndCheck(indexedFile);
  const createSortKey = finding => ({ finding, recordId: finding.reportedAt.recordId ?? finding.target.ids[0], checkId: finding.checkId, position: readPosition(finding) });
  return findings
    .map(createSortKey)
    .sort((left, right) => compare(left, right) || left.position - right.position)
    .map(({ finding }) => finding);
}

// What the second look is asked about: the findings as the checks and the join left them.
export function listFindingsBeforeTheSecondLook(resultsContent, indexedFile) {
  const findings = listEveryFinding(resultsContent);
  return sortByRecordAndPosition(findings.filter(({ joinedInto }) => joinedInto === undefined), findings, indexedFile);
}

export function listStandingFindings(resultsContent, indexedFile) {
  const findings = listEveryFinding(resultsContent).map(finding => new Finding(finding));
  const verdictByResultIdMap = readVerdictByResultIdMap(resultsContent.verdicts ?? []);
  const { isStanding } = createReadingOfTheRejected(verdictByResultIdMap);
  return sortByRecordAndPosition(findings.filter(isStanding), findings, indexedFile).map(finding => createFindingAsRuled(finding, verdictByResultIdMap.get(finding.id)));
}
