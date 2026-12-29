import { Verdict, VerdictRuling } from "../Verdict.mjs";

export const DroppedReason = Object.freeze({
  UNKNOWN_RULING: "it gives no ruling that is known",
  NOT_A_REFUTED_RESULT: "it names no refuted result of the list that the verifier was asked about",
  SECOND_VERDICT: "the result has a verdict already",
});

const isAKnownRuling = ruling => Object.values(VerdictRuling).includes(ruling);

// An answer that rules on no refuted result is no answer, as in the workflow of the code review, so its call is asked again.
export function listProblemsOfTheVerdicts(returned, refutedIds) {
  const rulesOnARefutedResult = returned.some(({ resultId, ruling }) => refutedIds.has(resultId) && isAKnownRuling(ruling));
  return rulesOnARefutedResult ? [] : ["the answer holds no verdict on a refuted result"];
}

function findReasonToDrop({ resultId, ruling }, { refutedIds }, ruledIds) {
  if (!isAKnownRuling(ruling)) return DroppedReason.UNKNOWN_RULING;
  if (!refutedIds.has(resultId)) return DroppedReason.NOT_A_REFUTED_RESULT;
  return ruledIds.has(resultId) ? DroppedReason.SECOND_VERDICT : undefined;
}

// Only a reject takes a covered path away, as in the code review.
const readVerdictOnACoveredPath = given => (given.ruling === VerdictRuling.REJECT ? given : { ...given, ruling: VerdictRuling.KEEP });

// What 1 answer of the verifier rules on 1 list: the verdicts that count, and those that are dropped, each with its reason.
export function sortTheReturnedVerdicts(returned, list) {
  const ruledIds = new Set();
  const verdicts = [];
  const droppedVerdicts = [];
  for (const each of returned) {
    const reason = findReasonToDrop(each, list, ruledIds);
    if (reason !== undefined) {
      droppedVerdicts.push({ verdict: each, reason });
      continue;
    }

    ruledIds.add(each.resultId);
    verdicts.push(new Verdict(list.coveredPathIds.has(each.resultId) ? readVerdictOnACoveredPath(each) : each));
  }
  return { verdicts, droppedVerdicts };
}
