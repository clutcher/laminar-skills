import { FAILURE_BY_MARKER_MAP } from "../scripts/checks/FailureMarkers.mjs";

const MARKERS_OF_THE_FAILURES = Object.freeze(["PF", "IM", "WM", "CF", "UP", "OC", "FF", "LD", "LI"]);

// The small questions, which `review --by-failure` asks, in the order in which their results stand.
export const CHECKS_BY_FAILURE = Object.freeze({
  checkIds: Object.freeze([
    "FF/failureToldAsSuccess",
    "IM/decisionInSeveralPlaces",
    "IM/changeInSeveralPlaces",
    "LD/ruleInTheWrongPart",
    "LI/oneRequestForEachItem",
    "PF/misleadingName",
    "PF/misplacedInnerPart",
    "UP/detailsAmongParts",
  ]),
  asksTheSlotsOfTheRun: false,
});

// findings.json of a review by failure names each of these that no check asks about.
export const FAILURES_OF_A_REVIEW_BY_FAILURE = Object.freeze(MARKERS_OF_THE_FAILURES.map(marker => FAILURE_BY_MARKER_MAP[marker]));
