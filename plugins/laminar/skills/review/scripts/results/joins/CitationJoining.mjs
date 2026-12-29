import { Citation } from "../Citation.mjs";

const CLAIM_SEPARATOR = " ";

export const sharesTheProblem = (finding, otherFinding, joiningCheckIds) =>
  joiningCheckIds.has(finding.checkId) && finding.checkId === otherFinding.checkId && finding.sharesACitation(otherFinding);

function regroupWithFinding(groups, finding, joiningCheckIds) {
  const groupsOfItsProblem = groups.filter(group => group.some(member => sharesTheProblem(finding, member, joiningCheckIds)));
  const otherGroups = groups.filter(group => !groupsOfItsProblem.includes(group));
  return [...otherGroups, [...groupsOfItsProblem.flat(), finding]];
}

// A group stands where its last member stands, and its members keep the order of the findings.
function groupByProblem(findings, joiningCheckIds) {
  const groups = findings.reduce((earlierGroups, finding) => regroupWithFinding(earlierGroups, finding, joiningCheckIds), []);
  return groups.map(group => findings.filter(finding => group.includes(finding)));
}

function listClaimsThatNameEveryCitation(members, firstRecordId) {
  const countCitations = member => member.collectCitationKeys().size;
  const findPosition = ({ reportedAt }) => (reportedAt.recordId === firstRecordId ? 0 : 1);
  const mostTellingFirst = [...members].sort((left, right) => countCitations(right) - countCitations(left) || findPosition(left) - findPosition(right));

  const claims = [];
  let namedKeys = new Set();
  for (const member of mostTellingFirst) {
    const keys = member.collectCitationKeys();
    if (keys.isSubsetOf(namedKeys)) continue;

    claims.push(member.claim);
    namedKeys = namedKeys.union(keys);
  }
  return claims;
}

function keepTheLowestRank(members) {
  const ranks = members.map(({ shownEvidence }) => shownEvidence?.rank).filter(rank => rank !== undefined);
  return ranks.length === 0 ? members[0].shownEvidence : { rank: Math.min(...ranks) };
}

function joinUnderTheFirstPlace(members, joinedFindings, sourcePaths) {
  const citations = Citation.listEachOnceInPlaceOrder(members.flatMap(member => member.citations), sourcePaths);
  if (citations.length === 0) return members[0];

  const [{ checkId, reportedAt }] = members;
  const recordId = citations.find(citation => joinedFindings.canReportAt(checkId, citation.recordId))?.recordId ?? reportedAt.recordId;
  return joinedFindings.joinTheMembers(members, {
    recordId,
    claim: listClaimsThatNameEveryCitation(members, recordId).join(CLAIM_SEPARATOR),
    citations,
    shownEvidence: keepTheLowestRank(members),
    coveredRecordIds: [...citations.map(citation => citation.recordId), ...members.map(({ reportedAt }) => reportedAt.recordId)],
  });
}

export function joinFindingsThatShareACitation(findings, joinedFindings, { joiningCheckIds, sourcePaths }) {
  return groupByProblem(findings, joiningCheckIds).map(members =>
    (joiningCheckIds.has(members[0].checkId) ? joinUnderTheFirstPlace(members, joinedFindings, sourcePaths) : members[0]));
}
