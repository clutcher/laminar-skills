import { Citation } from "../Citation.mjs";
import { Finding } from "../Finding.mjs";
import { FindingState } from "../../checks/check-result/FindingState.mjs";
import { selectTheLowestConfidence } from "../Verdict.mjs";
import { collapseWhitespace } from "../../abstractions/StatedLines.mjs";

const FEWEST_MEMBERS = 2;

export const NotHoldingCombine = Object.freeze({
  NO_SUMMARY: "the combine gives no summary, so each finding stays on its own",
  TOO_FEW_FAILURES: "the combine names fewer than 2 failures of its list that no earlier combine took, so each finding stays on its own",
});

const sortByCheck = (findings, checkIds) => [...findings].sort((left, right) => checkIds.indexOf(left.checkId) - checkIds.indexOf(right.checkId));

const sortInTheOrderOfTheResults = (verdicts, results) => {
  const rankByIdMap = new Map(results.map(({ id }, rank) => [id, rank]));
  return [...verdicts].sort((left, right) => rankByIdMap.get(left.resultId) - rankByIdMap.get(right.resultId));
};

function listNamedFailures({ resultId, checkIds = [], memberIds }, { results, failures }) {
  if (memberIds !== undefined) return failures.filter(({ id }) => id === resultId || memberIds.includes(id));

  const namedCheckIds = [results.find(({ id }) => id === resultId).checkId, ...checkIds];
  return failures.filter(({ checkId }) => namedCheckIds.includes(checkId));
}

// As the merge of the code review does it: a combine names its checks and the check of the finding of its verdict, or its members. The first combine that names a failure, by the order of the results in the list that the verifier read, takes it, and a second one holds only with 2 or more failures that are left for it.
export function chooseMembersOfTheCombines(verdicts, { results, failures, checkIds }) {
  const takenIds = new Set();
  return sortInTheOrderOfTheResults(verdicts, results).map(verdict => {
    if (!verdict.summary?.trim()) return { verdict, reasonNotToHold: NotHoldingCombine.NO_SUMMARY };

    const members = listNamedFailures(verdict, { results, failures }).filter(({ id }) => !takenIds.has(id));
    if (members.length < FEWEST_MEMBERS) return { verdict, reasonNotToHold: NotHoldingCombine.TOO_FEW_FAILURES };

    for (const { id } of members) takenIds.add(id);
    return { verdict, members: sortByCheck(members, checkIds) };
  });
}

// A combined finding is on code that the change did not touch where each of its members is.
function chooseInChange({ inChange }, members) {
  if (members.every(member => (inChange ?? member.inChange) === false)) return false;
  return inChange === true || members.some(member => member.inChange === true) ? true : undefined;
}

const listRecordIdsOfTheMember = ({ reportedAt, joinedRecordIds }) => [reportedAt.recordId, ...joinedRecordIds];

export function createCombinedFinding({ verdict, members }, { id, sourcePaths }) {
  const [lead] = members;
  const { checkId, failure, target, reportedAt } = lead;
  const joinedRecordIds = [...new Set(members.flatMap(listRecordIdsOfTheMember))].filter(recordId => recordId !== undefined && recordId !== reportedAt.recordId);
  const confidence = selectTheLowestConfidence([verdict.confidence, ...members.map(member => member.confidence)]);
  const isLeftToConfirm = confidence !== undefined && confidence !== "high";
  return new Finding({
    id,
    checkId,
    checkIds: [...new Set(members.map(member => member.checkId))],
    whatWouldConfirm: isLeftToConfirm ? verdict.whatWouldConfirm?.trim() || undefined : undefined,
    failure,
    target,
    reportedAt,
    state: FindingState.FAIL,
    claim: collapseWhitespace(verdict.summary),
    citations: Citation.listEachOnceInPlaceOrder(members.flatMap(member => member.citations), sourcePaths),
    confidence,
    inChange: chooseInChange(verdict, members),
    joinedRecordIds,
  });
}
