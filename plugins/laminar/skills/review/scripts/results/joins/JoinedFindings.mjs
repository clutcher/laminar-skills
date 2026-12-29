import { Finding } from "../Finding.mjs";
import { createReportedPlaceAt } from "../ReportedPlace.mjs";

const CONFIDENCES_FROM_THE_LOWEST = Object.freeze(["low", "moderate", "high"]);

const findLowestConfidence = members => CONFIDENCES_FROM_THE_LOWEST.find(confidence => members.some(member => member.confidence === confidence));

const holdsTheSame = (value, otherValue) => JSON.stringify(value) === JSON.stringify(otherValue);

export class JoinedFindings {
  constructor(findings, { indexedFile, judgedRecords, createNextId }) {
    this.indexedFile = indexedFile;
    this.judgedRecords = judgedRecords;
    this.createNextId = createNextId;
    this.findingByIdMap = new Map(findings.map(finding => [finding.id, finding]));
    this.joinedIds = [];
  }

  joinTheMembers(members, { recordId, claim, citations, shownEvidence, coveredRecordIds }) {
    const [firstMember] = members;
    const joinedRecordIds = [...new Set(coveredRecordIds)].filter(coveredRecordId => coveredRecordId !== recordId && coveredRecordId !== undefined);
    const saysNothingElse = members.length === 1
      && holdsTheSame(
        [recordId, joinedRecordIds, citations, shownEvidence],
        [firstMember.reportedAt.recordId, firstMember.joinedRecordIds, firstMember.citations, firstMember.shownEvidence],
      );
    if (saysNothingElse) return firstMember;

    const { checkId, failure, state, target, lines } = firstMember;
    const reportedAt = recordId === undefined ? firstMember.reportedAt : createReportedPlaceAt(recordId, this.indexedFile);
    const confidence = findLowestConfidence(members);
    const joinedFinding = new Finding({ id: this.createNextId(), checkId, failure, target, reportedAt, state, claim, citations, lines, shownEvidence, confidence, joinedRecordIds });
    this.findingByIdMap.set(joinedFinding.id, joinedFinding);
    this.joinedIds.push(joinedFinding.id);
    for (const member of members) this.takeIn(member, joinedFinding);
    return joinedFinding;
  }

  takeIn(member, standingFinding) {
    this.findingByIdMap.set(member.id, this.findingByIdMap.get(member.id).createFindingWithItsJoin(standingFinding.id));
  }

  canReportAt(checkId, recordId) {
    return this.judgedRecords.isJudged(checkId, recordId);
  }

  listJoinedFindings() {
    return this.joinedIds.map(id => this.findingByIdMap.get(id));
  }
}
