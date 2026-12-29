import { Citation } from "../Citation.mjs";

const CLAIM_SEPARATOR = " ";

export const createKeeperKey = ({ checkId, keeper, reportedAt }) => `${checkId}\n${keeper ?? reportedAt.recordId}`;

export const isJoinedByKeeper = members => members.some(({ keeper }) => keeper !== undefined) && new Set(members.map(createKeeperKey)).size === 1;

function joinUnderTheKeeper(members, keeper, joinedFindings, sourcePaths) {
  const [firstMember] = members;
  return joinedFindings.joinTheMembers(members, {
    recordId: joinedFindings.canReportAt(firstMember.checkId, keeper) ? keeper : firstMember.reportedAt.recordId,
    claim: [...new Set(members.map(({ claim }) => claim))].join(CLAIM_SEPARATOR),
    citations: Citation.listEachOnceInPlaceOrder(members.flatMap(({ citations }) => citations), sourcePaths),
    shownEvidence: firstMember.shownEvidence,
    coveredRecordIds: members.map(({ reportedAt }) => reportedAt.recordId),
  });
}

export function joinFindingsOfOneKeeper(findings, joinedFindings, sourcePaths) {
  const findingsByKeeperMap = Map.groupBy(findings, createKeeperKey);
  return [...findingsByKeeperMap.values()].flatMap(members => {
    const keeper = members.find(member => member.keeper !== undefined)?.keeper;
    return keeper === undefined ? members : [joinUnderTheKeeper(members, keeper, joinedFindings, sourcePaths)];
  });
}
