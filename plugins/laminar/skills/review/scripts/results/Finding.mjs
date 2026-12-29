import { TargetAbstractionIds } from "../abstractions/TargetAbstractionIds.mjs";
import { FindingState } from "../checks/check-result/FindingState.mjs";
import { Citation } from "./Citation.mjs";

const ID_START_OF_A_FINDING = "F";

export function createIdsOfTheFindings() {
  let lastNumber = 0;
  return () => `${ID_START_OF_A_FINDING}${++lastNumber}`;
}

export const readNumberOfTheFindingId = id => Number(id.slice(ID_START_OF_A_FINDING.length));

// alsoAt holds the further places that the report prints beside the finding. A finding of a script has no judgeAnswer: scriptCheck names the script check, and leftOutByTheProject the project rule that turned it off.
// openQuestion is what the answer finder left open of a question.
// A line of a finding is { name, text, citations }, and what the report shows as evidence is { sentence?, byLineNumberAlone?, rank?, citations? }.
export class Finding {
  constructor({ id, checkId, failure, target, reportedAt, state, claim, citations, lines, shownEvidence, keeper, confidence, inChange, joinedInto, joinedRecordIds = [], judgeAnswer, claimWhenProved, whatWouldConfirm, openQuestion, checkIds, undecidedCheckIds, alsoAt, scriptCheck, leftOutByTheProject }) {
    this.id = id;
    this.checkId = checkId;
    this.failure = failure;
    this.target = new TargetAbstractionIds(target.ids);
    this.reportedAt = reportedAt;
    this.state = state;
    this.claim = claim;
    this.citations = citations.map(citation => new Citation(citation));
    this.lines = lines;
    this.shownEvidence = shownEvidence;
    this.keeper = keeper;
    this.confidence = confidence;
    this.inChange = inChange;
    this.joinedInto = joinedInto;
    this.joinedRecordIds = joinedRecordIds;
    this.judgeAnswer = judgeAnswer;
    this.claimWhenProved = claimWhenProved;
    this.whatWouldConfirm = whatWouldConfirm;
    this.openQuestion = openQuestion;
    this.checkIds = checkIds;
    this.undecidedCheckIds = undecidedCheckIds;
    this.alsoAt = alsoAt;
    this.scriptCheck = scriptCheck;
    this.leftOutByTheProject = leftOutByTheProject;
  }

  isAQuestion() {
    return this.state === FindingState.TO_CONSIDER;
  }

  collectCitationKeys() {
    return new Set(this.citations.map(citation => citation.createKey()));
  }

  sharesACitation(otherFinding) {
    return !this.collectCitationKeys().isDisjointFrom(otherFinding.collectCitationKeys());
  }

  createFindingWithItsId(id) {
    return new Finding({ ...this, id });
  }

  createFindingWithItsJoin(standingFindingId) {
    return new Finding({ ...this, joinedInto: standingFindingId });
  }
}
