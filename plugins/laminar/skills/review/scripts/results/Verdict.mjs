export const VerdictRuling = Object.freeze({
  KEEP: "keep",
  LOWER: "lower",
  COMBINE: "combine",
  REJECT: "reject",
});

// From the highest to the lowest. A finding with no confidence word counts as the highest one.
const CONFIDENCES = Object.freeze(["high", "moderate", "low"]);

const rankConfidence = confidence => Math.max(CONFIDENCES.indexOf(confidence), 0);

const isAConfidence = word => CONFIDENCES.includes(word);

export function selectTheLowestConfidence(words) {
  const given = words.filter(isAConfidence);
  return given.length === 0 ? undefined : given.reduce((lowest, word) => (rankConfidence(word) > rankConfidence(lowest) ? word : lowest));
}

// givenBy names the slot that a verdict comes from where that is not the verifier. memberIds names the results that a combine joins, where their checks do not tell them.
export class Verdict {
  constructor({ resultId, ruling, fact, confidence, whatWouldConfirm, inChange, checkIds, memberIds, summary, givenBy }) {
    this.resultId = resultId;
    this.ruling = ruling;
    this.fact = fact;
    this.confidence = confidence;
    this.whatWouldConfirm = whatWouldConfirm;
    this.inChange = inChange;
    this.checkIds = checkIds;
    this.memberIds = memberIds;
    this.summary = summary;
    this.givenBy = givenBy;
  }
}

const CONFIDENCES_OF_A_LOWERING = Object.freeze(["moderate", "low"]);

// As in the code review: a lower that names no confidence below the highest one changes nothing.
export const isALowering = verdict => verdict?.ruling === VerdictRuling.LOWER && CONFIDENCES_OF_A_LOWERING.includes(verdict.confidence);

const isARejectWithNoFact = ({ ruling, fact }) => ruling === VerdictRuling.REJECT && !fact?.trim();

// A reject that names no fact keeps the result, as in the code review, and what else it says holds.
const readAsItCounts = verdict => (isARejectWithNoFact(verdict) ? new Verdict({ ...verdict, ruling: VerdictRuling.KEEP }) : verdict);

// The later verdict counts. A combine rules on several findings at once.
export function readVerdictByResultIdMap(verdicts) {
  const countingVerdicts = verdicts.filter(verdict => verdict.ruling !== VerdictRuling.COMBINE).map(readAsItCounts);
  return new Map(countingVerdicts.map(verdict => [verdict.resultId, verdict]));
}
