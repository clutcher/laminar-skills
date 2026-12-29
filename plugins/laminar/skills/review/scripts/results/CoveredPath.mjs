import { TargetAbstractionIds } from "../abstractions/TargetAbstractionIds.mjs";
import { Citation } from "./Citation.mjs";

const ID_START_OF_A_COVERED_PATH = "C";

export function createIdsOfTheCoveredPaths() {
  let lastNumber = 0;
  return () => `${ID_START_OF_A_COVERED_PATH}${++lastNumber}`;
}

// A good result: a path that a test covers.
export class CoveredPath {
  constructor({ id, number, checkId, target, reportedAt, test, callingTestNames = [], outcome, citations, claimWhenRejected, judgeAnswer }) {
    this.id = id;
    this.number = number;
    this.checkId = checkId;
    this.target = new TargetAbstractionIds(target.ids);
    this.reportedAt = reportedAt;
    this.test = test;
    this.callingTestNames = callingTestNames;
    this.outcome = outcome;
    this.citations = citations.map(citation => new Citation(citation));
    this.claimWhenRejected = claimWhenRejected;
    this.judgeAnswer = judgeAnswer;
  }

  createCoveredPathWithItsId(id) {
    return new CoveredPath({ ...this, id });
  }
}
