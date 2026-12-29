import { convertToIdSegment } from "../../abstractions/AbstractionIds.mjs";
import { AbstractionsFile } from "../../abstractions/file/AbstractionsFile.mjs";

export const DecidedScope = Object.freeze({
  ABSTRACTION: "abstraction",
  NAME: "name",
  SECTION: "section",
});

export class DecisionMatcher {
  constructor(decisions, abstractions) {
    this.decisions = decisions;
    this.indexedFile = new AbstractionsFile({ abstractions });
  }

  // A finding that was made of several stays open until each of their checks is decided. The decision of its own check is the one shown.
  listDecidedFindings(standingFindings, everyFinding) {
    const membersByStandingIdMap = Map.groupBy(everyFinding, ({ joinedInto }) => joinedInto);
    return standingFindings.flatMap(finding => {
      const checkIds = new Set([finding.checkId, ...(membersByStandingIdMap.get(finding.id) ?? []).map(member => member.checkId)]);
      const decisions = [...checkIds].map(checkId => this.findDecision(finding, checkId));
      return decisions.includes(undefined) ? [] : [{ resultId: finding.id, decision: decisions[0] }];
    });
  }

  // A combined finding stays open while 1 of its checks is not decided, and it says which where another one is.
  readUndecidedCheckIdsByResultIdMap(standingFindings) {
    const entries = standingFindings.flatMap(finding => {
      const checkIds = finding.checkIds ?? [];
      const undecidedCheckIds = checkIds.filter(checkId => this.findDecision(finding, checkId) === undefined);
      const isPartlyDecided = undecidedCheckIds.length > 0 && undecidedCheckIds.length < checkIds.length;
      return isPartlyDecided ? [[finding.id, undecidedCheckIds]] : [];
    });
    return new Map(entries);
  }

  findDecision(finding, checkId) {
    return this.decisions.find(decision => decision.checkId === checkId && this.answersTheFinding(decision, finding));
  }

  answersTheFinding(decision, finding) {

    const abstractionIds = [finding.reportedAt.recordId, ...finding.joinedRecordIds];
    return this.coversAnyAbstraction(decision, abstractionIds);
  }

  coversAnyAbstraction(decision, abstractionIds) {
    if (decision.scope === DecidedScope.NAME) return abstractionIds.some(abstractionId => this.haveTheSameName(decision.abstractionId, abstractionId));
    return abstractionIds.includes(decision.abstractionId);
  }

  haveTheSameName(abstractionId, otherAbstractionId) {
    const abstraction = this.indexedFile.findAbstractionOrDecision(abstractionId);
    const otherAbstraction = this.indexedFile.findAbstractionOrDecision(otherAbstractionId);
    if (abstraction === undefined || otherAbstraction === undefined) return false;

    return convertToIdSegment(abstraction.name) === convertToIdSegment(otherAbstraction.name);
  }
}
