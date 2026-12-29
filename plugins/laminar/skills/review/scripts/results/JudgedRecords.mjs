import { findCauseBeforeTheNarrowing } from "../ask/StageCalls.mjs";
import { NotCheckedCause } from "../checks/check-result/NotCheckedReason.mjs";

const createKeyOfTheCheck = (checkId, recordId) => `${checkId}\n${recordId}`;

const listKeys = (checkId, recordIds) => recordIds.map(recordId => createKeyOfTheCheck(checkId, recordId));

// A record is judged by a check where it is no context and not removed, or the check asks about context and removals, and no pair of the check leaves it out.
export class JudgedRecords {
  constructor(indexedFile, { unsent = [], pairs = [], narrowedRecords = [] } = {}) {
    this.indexedFile = indexedFile;
    const narrowedPairs = unsent.filter(({ notCheckedReason }) => notCheckedReason?.cause === NotCheckedCause.NARROWED_BY_THE_PROJECT);
    this.notJudgedKeys = new Set([
      ...narrowedPairs.flatMap(({ checkId, target }) => listKeys(checkId, target.ids)),
      ...pairs.flatMap(({ check, target, judgedIds = target.ids }) => listKeys(check.id, target.ids.filter(id => !judgedIds.includes(id)))),
      ...narrowedRecords.map(({ checkId, recordId }) => createKeyOfTheCheck(checkId, recordId)),
    ]);
    const pairsThatAskAboutContext = pairs.filter(({ check }) => check.asksAboutContextAndRemovals === true);
    this.askedContextKeys = new Set(pairsThatAskAboutContext.flatMap(({ check, judgedIds }) => listKeys(check.id, judgedIds)));
  }

  isJudged(checkId, recordId) {
    const record = this.indexedFile.findAbstractionOrDecision(recordId);
    const key = createKeyOfTheCheck(checkId, recordId);
    const isAskedAbout = record !== undefined && (this.askedContextKeys.has(key) || findCauseBeforeTheNarrowing(record, this) === undefined);
    return isAskedAbout && !this.notJudgedKeys.has(key);
  }
}
