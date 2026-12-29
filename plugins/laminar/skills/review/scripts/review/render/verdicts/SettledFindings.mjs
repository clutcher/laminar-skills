import { readCheckRank, readScaleRank, readTrack, readTrackRank } from "../../../checks/CheckWords.mjs";
import { IO_PATHS_JUDGE, TEST_PLAN_JUDGE } from "../../../checks/JudgeType.mjs";
import { VerdictRuling } from "../../../results/Verdict.mjs";
import { Scale } from "../../../code/index.mjs";
import { isSettledByTheScript } from "../../findings/FindingsOfTheRun.mjs";
import { makeTheSameClaimOnASection } from "../../findings/groups/DocumentSection.mjs";
import { isInTheChange } from "../../findings/marks/ChangeMark.mjs";
import { isAConsideration } from "../../findings/marks/Considerations.mjs";
import { createPlaceKey, stripLeadingDotSlash } from "../../findings/names/PlaceKeys.mjs";
import { convertToScaleOfTheGraph } from "../../findings/names/ScalesOfTheGraph.mjs";
import { ASKED_ON, isAQuestionWhoseAnswerDoesNotHold, isClearedByAnAnswer, isLeftOpenByAnAnswer, isProvedByAnAnswer } from "./AnsweredQuestions.mjs";
import { CONFIDENCE_LEVELS, sitsBelow } from "./ConfidenceLevels.mjs";
import { foldTheSameDetails } from "./SameDetailFold.mjs";
import { NOT_VERIFIED_STAGES } from "./SecondLookOfTheRun.mjs";

const LOWER_LEVELS = Object.freeze(["moderate", "low"]);

const JUDGE_TYPES_NOT_SENT_TO_THE_REFUTER = Object.freeze([TEST_PLAN_JUDGE, IO_PATHS_JUDGE]);

const NO_VERDICT = Object.freeze({});

const THE_VERDICT_OF_THE_SCRIPT = Object.freeze({ ruling: VerdictRuling.KEEP, confidence: "high" });

const NO_SECOND_READ = Object.freeze({ attempt: undefined, notVerified: "", notSentToTheRefuter: false });

const SCALES_A_FILTER_CAN_LEAVE_OUT = Object.freeze([Scale.APPLICATION, Scale.MODULE, Scale.CLASS, Scale.METHOD, Scale.VARIABLE].map(scale => scale.name));

const chooseLevel = (given, fallback) => CONFIDENCE_LEVELS.includes(given) ? given : fallback;

const selectTheLower = (level, other) => sitsBelow(level, other) ? level : other;

const trimText = given => String(given || "").trim();

const carriesAFact = verdict => Boolean(trimText(verdict.fact));

const readRulingOfAReject = verdict => (carriesAFact(verdict) ? VerdictRuling.REJECT : VerdictRuling.KEEP);

export function readRuling(verdict) {
  if (verdict.ruling === undefined) return undefined;
  if (verdict.ruling === VerdictRuling.REJECT) return readRulingOfAReject(verdict);
  return verdict.ruling === VerdictRuling.LOWER && LOWER_LEVELS.includes(verdict.confidence) ? VerdictRuling.LOWER : VerdictRuling.KEEP;
}

function readRulingOnAConsideration(verdict) {
  if (verdict.ruling === undefined) return undefined;
  return verdict.ruling === VerdictRuling.REJECT ? readRulingOfAReject(verdict) : VerdictRuling.KEEP;
}

export const EXISTING_CODE_QUESTION = "The change did not touch this code. Should it change now, in a later change, or stay as it is?";

export const formatJudgedUnchangedQuestion = run => `Shape run ${run} judged this code as it stands and kept nothing on it. Does the claim hold on the code?`;

// The code under review of a finding, and of each finding that a combine joined into it.
const listJudgeCallIds = finding => (finding.combined ? finding.combined.findings : [finding]).map(joined => String(joined.judgeCallId));

const chooseTheQuestion = (finding, inChange) => {
  if (isAConsideration(finding)) return String(finding.consider).trim();
  return inChange === false ? EXISTING_CODE_QUESTION : "";
};

const isAnsweredAfterItWasLowered = finding => Boolean(finding.answer) && finding.answer.asked === ASKED_ON.LOWERED_FINDING;

const staysLowered = (finding, ruling) => ruling === VerdictRuling.LOWER && !(isAnsweredAfterItWasLowered(finding) && isProvedByAnAnswer(finding));

const chooseConfidence = (finding, verdict, ruling, judged) => staysLowered(finding, ruling) ? selectTheLower(chooseLevel(verdict.confidence, judged), judged) : judged;

const isAMark = given => typeof given === "boolean";

const chooseInTheChange = (group, verdict) => (isAMark(verdict.inChange) ? verdict.inChange : isInTheChange(group));

const readWhatIsStillMissing = (finding, verdict) => (isAnsweredAfterItWasLowered(finding) && isLeftOpenByAnAnswer(finding) ? finding.answer.openQuestion : "") || verdict.whatWouldConfirm;

const chooseWhatWouldConfirm = (finding, verdict, ruling) => {
  if (staysLowered(finding, ruling)) return readWhatIsStillMissing(finding, verdict) || finding.whatWouldConfirm || "";
  return isProvedByAnAnswer(finding) ? "" : finding.whatWouldConfirm || "";
};

const settleFinding = (finding, verdict, ruling, group, secondRead) => {
  const judged = chooseLevel(finding.confidence, "high");
  const confidence = chooseConfidence(finding, verdict, ruling, judged);
  const inChange = chooseInTheChange(group, verdict);
  return {
    ...finding,
    inChange,
    consider: chooseTheQuestion(finding, inChange),
    markSetByTheVerifier: inChange !== isInTheChange(group),
    trackWord: readTrack(finding.checkId),
    confidence,
    loweredFrom: sitsBelow(confidence, judged) ? judged : "",
    whatWouldConfirm: chooseWhatWouldConfirm(finding, verdict, ruling),
    fact: ruling === VerdictRuling.REJECT ? verdict.fact : "",
    rulingOfTheVerifier: verdict.ruling === undefined ? "" : ruling,
    ...secondRead,
  };
};

const readKindRank = isTest => isTest ? 1 : 0;

const readChangeRank = inChange => inChange ? 0 : 1;

const compareOrder = (left, right) =>
  readTrackRank(left.trackWord) - readTrackRank(right.trackWord)
  || readKindRank(left.isTest) - readKindRank(right.isTest)
  || readChangeRank(left.inChange) - readChangeRank(right.inChange)
  || readCheckRank(left.checkId) - readCheckRank(right.checkId)
  || readScaleRank(convertToScaleOfTheGraph(left.scale)) - readScaleRank(convertToScaleOfTheGraph(right.scale))
  || (left.file < right.file ? -1 : left.file > right.file ? 1 : 0)
  || (left.line || 0) - (right.line || 0);

const isNotSentToTheRefuter = ({ judgeType }) => JUDGE_TYPES_NOT_SENT_TO_THE_REFUTER.includes(judgeType);

const readTheSecondReadWithNoVerdict = (finding, group, secondLook) => {
  if (isSettledByTheScript(group)) return NO_SECOND_READ;
  const attempt = secondLook.findAttemptOn(finding);
  const notVerified = secondLook.findStageNotTaken(finding) ?? (attempt?.isRefuted ? NOT_VERIFIED_STAGES.VERIFIER : "");
  if (attempt || notVerified) return { ...NO_SECOND_READ, attempt, notVerified };
  if (isNotSentToTheRefuter(finding)) return { ...NO_SECOND_READ, notSentToTheRefuter: true };
  return isAConsideration(finding) ? NO_SECOND_READ : { ...NO_SECOND_READ, notVerified: NOT_VERIFIED_STAGES.REFUTER };
};

const createVerdictOfTheRejectedPath = ({ confidence }) => ({ ruling: VerdictRuling.KEEP, confidence });

const findTheVerdict = (finding, group, secondLook) => {
  if (group.isRejectedPath) return createVerdictOfTheRejectedPath(finding);
  return isSettledByTheScript(group) ? THE_VERDICT_OF_THE_SCRIPT : secondLook.findVerdictOn(finding) ?? NO_VERDICT;
};

const settleTheCleared = (finding, group, secondLook) => ({
  ruling: VerdictRuling.REJECT,
  finding: settleFinding(finding, { ruling: VerdictRuling.REJECT, fact: "" }, VerdictRuling.REJECT, group, { ...NO_SECOND_READ, attempt: secondLook.findAttemptOn(finding) }),
});

const keepAsTheJudgeAsked = (finding, group) => ({ ruling: VerdictRuling.KEEP, finding: settleFinding(finding, NO_VERDICT, VerdictRuling.KEEP, group, NO_SECOND_READ) });

const ruleFinding = (finding, group, secondLook) => {
  if (isClearedByAnAnswer(finding)) return settleTheCleared(finding, group, secondLook);
  if (isAQuestionWhoseAnswerDoesNotHold(finding)) return keepAsTheJudgeAsked(finding, group);
  // The attempt on a covered path that the verifier rejected stands with the path, under what was rejected.
  const attempt = group.isRejectedPath ? undefined : secondLook.findAttemptOn(finding);
  const combine = secondLook.findCombineOf(finding);
  if (combine) return { ruling: VerdictRuling.COMBINE, combine, finding: settleFinding(finding, combine.verdict, VerdictRuling.KEEP, group, { ...NO_SECOND_READ, attempt }) };
  const verdict = findTheVerdict(finding, group, secondLook);
  const ruling = isAConsideration(finding) ? readRulingOnAConsideration(verdict) : readRuling(verdict);
  if (ruling !== undefined) return { ruling, finding: settleFinding(finding, verdict, ruling, group, { ...NO_SECOND_READ, attempt }) };
  return { ruling: VerdictRuling.KEEP, finding: settleFinding(finding, NO_VERDICT, VerdictRuling.KEEP, group, readTheSecondReadWithNoVerdict(finding, group, secondLook)) };
};

const selectLowest = levels => levels.reduce((lowest, level) => sitsBelow(level, lowest) ? level : lowest, CONFIDENCE_LEVELS[0]);

const buildCombinedFinding = (combine, settledFindings) => {
  const ordered = [...settledFindings].sort((left, right) => readCheckRank(left.checkId) - readCheckRank(right.checkId));
  const lead = ordered[0];
  const lowestJudged = selectLowest(ordered.map(finding => finding.confidence));
  const confidence = selectTheLower(chooseLevel(combine.verdict.confidence, lowestJudged), lowestJudged);
  const lowest = ordered.find(finding => finding.confidence === confidence) || lead;
  return {
    ...lead,
    inChange: ordered.some(finding => finding.inChange),
    consider: ordered.every(isAConsideration) ? lead.consider : "",
    summary: trimText(combine.verdict.summary),
    confidence,
    loweredFrom: "",
    attempt: undefined,
    notVerified: "",
    notSentToTheRefuter: false,
    whatWouldConfirm: confidence === "high" ? "" : trimText(combine.verdict.whatWouldConfirm) || lowest.whatWouldConfirm || "",
    combined: { checkIds: [...new Set(ordered.map(({ checkId }) => checkId))], findings: ordered },
  };
};

const foldTheCombines = ruled => {
  const folded = [];
  const done = new Set();
  for (const ruledFinding of ruled) {
    if (!ruledFinding.combine) { folded.push(ruledFinding); continue; }
    if (done.has(ruledFinding.combine)) continue;
    done.add(ruledFinding.combine);
    const settledFindings = ruled.filter(other => other.combine === ruledFinding.combine).map(other => other.finding);
    folded.push({ ruling: VerdictRuling.COMBINE, finding: buildCombinedFinding(ruledFinding.combine, settledFindings) });
  }
  return folded;
};

const SAME_LINE_FOLD_CHECKS = Object.freeze(["S2", "S5"]);

const isFoldedAtTheSameLine = ruledFinding => !ruledFinding.finding.combined && SAME_LINE_FOLD_CHECKS.includes(ruledFinding.finding.checkId);

const buildSameLineKey = finding => [finding.judgeCallId || "", finding.shownName || "", stripLeadingDotSlash(finding.file || ""), Number(finding.line) || 0, isAConsideration(finding)].join("|");

const findTheSameLinePartner = (ruledFinding, standing, taken) => standing.find(other => other !== ruledFinding
  && !taken.has(other)
  && isFoldedAtTheSameLine(other)
  && other.finding.checkId !== ruledFinding.finding.checkId
  && isAConsideration(other.finding) === isAConsideration(ruledFinding.finding)
  && (buildSameLineKey(other.finding) === buildSameLineKey(ruledFinding.finding) || makeTheSameClaimOnASection(other.finding, ruledFinding.finding)));

const buildFindingFoldedAtTheSameLine = settledFindings => {
  const ordered = [...settledFindings].sort((left, right) => readCheckRank(left.checkId) - readCheckRank(right.checkId));
  const combined = buildCombinedFinding({ verdict: { summary: ordered[0].summary } }, ordered);
  return {
    ...combined,
    notVerified: ordered.map(finding => finding.notVerified).find(Boolean) || "",
    combined: { ...combined.combined, foldedAtTheSameLine: true },
  };
};

const foldTheSameLineChecks = standing => {
  const taken = new Set();
  const folded = [];
  for (const ruledFinding of standing) {
    if (taken.has(ruledFinding)) continue;
    const partner = isFoldedAtTheSameLine(ruledFinding) ? findTheSameLinePartner(ruledFinding, standing, taken) : null;
    if (!partner) { folded.push(ruledFinding); continue; }
    taken.add(partner);
    folded.push({ ruling: VerdictRuling.COMBINE, finding: buildFindingFoldedAtTheSameLine([ruledFinding.finding, partner.finding]) });
  }
  return folded;
};

const isRejected = ruledFinding => ruledFinding.ruling === VerdictRuling.REJECT;

const findTheRejectedLeadOfItsCheck = (ruledFinding, ruled) => {
  const leadOfTheCheck = ruled.find(other => other.finding.checkId === ruledFinding.finding.checkId);
  const firstSurvivorOfTheCheck = ruled.find(other => other.finding.checkId === ruledFinding.finding.checkId && !isRejected(other));
  return isRejected(leadOfTheCheck) && firstSurvivorOfTheCheck === ruledFinding ? leadOfTheCheck.finding : null;
};

const readSpanOfTheRejected = (rejected, place) => rejected.ownLines || { from: place.line, to: place.line };

const holdsAMatchingKeyPlace = (matchingKeyPlaces, place, rejected) => {
  const span = readSpanOfTheRejected(rejected, place);
  return matchingKeyPlaces.some(keyPlace => stripLeadingDotSlash(keyPlace.path) === stripLeadingDotSlash(place.file)
    && Number(keyPlace.line) >= Number(span.from) && Number(keyPlace.line) <= Number(span.to));
};

const isDroppedAsRejected = (place, rejectedByPlaceKeyMap, matchingKeyPlaces) => {
  const rejected = rejectedByPlaceKeyMap.get(createPlaceKey(place));
  return Boolean(rejected) && !holdsAMatchingKeyPlace(matchingKeyPlaces, place, rejected);
};

const listPlacesOfSurvivors = (ruledFinding, ruled, rejectedByPlaceKeyMap, matchingKeyPlaces) => {
  const rejectedLead = findTheRejectedLeadOfItsCheck(ruledFinding, ruled);
  const shown = new Set([createPlaceKey(ruledFinding.finding)]);
  return [...(rejectedLead ? rejectedLead.alsoAt || [] : []), ...(ruledFinding.finding.alsoAt || [])]
    .filter(place => !isDroppedAsRejected(place, rejectedByPlaceKeyMap, matchingKeyPlaces) && !shown.has(createPlaceKey(place)) && shown.add(createPlaceKey(place)));
};

const keepThePlacesOfSurvivors = (ruled, matchingKeyPlacesOf) => {
  if (!ruled.some(isRejected)) return ruled;
  const placeKeysOfSurvivors = new Set(ruled.filter(ruledFinding => !isRejected(ruledFinding)).map(ruledFinding => createPlaceKey(ruledFinding.finding)));
  const rejectedByPlaceKeyMap = new Map(ruled.filter(isRejected)
    .map(ruledFinding => [createPlaceKey(ruledFinding.finding), ruledFinding.finding])
    .filter(([key]) => !placeKeysOfSurvivors.has(key)));
  return ruled.map(ruledFinding => isRejected(ruledFinding)
    ? ruledFinding
    : { ...ruledFinding, finding: { ...ruledFinding.finding, alsoAt: listPlacesOfSurvivors(ruledFinding, ruled, rejectedByPlaceKeyMap, matchingKeyPlacesOf(ruledFinding.finding.judgeCallId)) } });
};

export class SettledFindings {
  constructor(groups, secondLook, { matchingKeyPlacesOf, scalesAskedFor = [] }) {
    this.matchingKeyPlacesOf = matchingKeyPlacesOf;
    this.kept = [];
    this.considered = [];
    this.rejected = [];
    this.answered = [];
    this.notVerified = [];
    this.notSentToTheRefuter = [];
    this.items = [];
    this.considerations = [];
    this.scalesAskedFor = scalesAskedFor;
    this.leftOut = [];
    for (const group of groups) this.settle(group, secondLook);
    this.items.sort((left, right) => compareOrder(left.lead, right.lead));
    this.considerations.sort((left, right) => compareOrder(left.lead, right.lead));
    this.kept.sort(compareOrder);
    this.considered.sort(compareOrder);
  }

  settle(group, secondLook) {
    const ruled = keepThePlacesOfSurvivors(group.findings.map(finding => ruleFinding(finding, group, secondLook)), this.matchingKeyPlacesOf);
    const standing = foldTheSameLineChecks(foldTheSameDetails(foldTheCombines(ruled.filter(ruledFinding => !isRejected(ruledFinding)))));
    const removed = ruled.filter(isRejected).map(ruledFinding => ruledFinding.finding);
    this.answered.push(...removed.filter(isClearedByAnAnswer));
    this.rejected.push(...removed.filter(finding => !isClearedByAnAnswer(finding)));
    const standingFindings = standing.map(ruledFinding => ruledFinding.finding);
    this.leftOut.push(...standingFindings.filter(finding => !this.isAtAScaleAskedFor(finding)));
    const settledFindings = standingFindings.filter(finding => this.isAtAScaleAskedFor(finding));
    if (!settledFindings.length) return;
    this.notVerified.push(...settledFindings.filter(finding => finding.notVerified));
    this.notSentToTheRefuter.push(...settledFindings.filter(finding => finding.notSentToTheRefuter));
    const findings = settledFindings.filter(finding => !isAConsideration(finding));
    const considered = settledFindings.filter(isAConsideration);
    this.kept.push(...findings);
    this.considered.push(...considered);
    if (findings.length) this.items.push({ ...group, findings, lead: findings[0] });
    if (considered.length) this.considerations.push({ ...group, findings: considered, lead: considered[0] });
  }

  // A result the design decided leaves the kept and the considered findings and their items; the render keeps it in its own list, never drops it.
  moveOutTheDecided(decidedFindings) {
    const decided = new Set(decidedFindings);
    if (!decided.size) return;

    const isUndecided = finding => !decided.has(finding);
    const keepTheUndecidedOfTheItem = item => {
      const findings = item.findings.filter(isUndecided);
      return findings.length ? { ...item, findings, lead: findings[0] } : null;
    };
    this.kept = this.kept.filter(isUndecided);
    this.considered = this.considered.filter(isUndecided);
    this.items = this.items.map(keepTheUndecidedOfTheItem).filter(Boolean);
    this.considerations = this.considerations.map(keepTheUndecidedOfTheItem).filter(Boolean);
  }

  // A kept finding of a shape run on code that an earlier whole shape run judged unchanged and kept nothing on is judge variance, so it moves to the items to consider with a question that names that shape run.
  moveToConsiderTheJudgedUnchanged(judgedUnchanged) {
    const runOfIdMap = new Map(judgedUnchanged.map(code => [String(code.id), code.run]));
    const movedOfFindingMap = new Map(this.kept
      .filter(finding => listJudgeCallIds(finding).every(id => runOfIdMap.has(id)))
      .map(finding => [finding, { ...finding, consider: formatJudgedUnchangedQuestion(runOfIdMap.get(String(finding.judgeCallId))) }]));
    if (!movedOfFindingMap.size) return;

    const isStaying = finding => !movedOfFindingMap.has(finding);
    const movedItems = this.items
      .map(item => item.findings.filter(finding => !isStaying(finding)).map(finding => movedOfFindingMap.get(finding)))
      .map((findings, at) => (findings.length ? { ...this.items[at], findings, lead: findings[0] } : null))
      .filter(Boolean);
    this.kept = this.kept.filter(isStaying);
    this.considered = [...this.considered, ...movedOfFindingMap.values()].sort(compareOrder);
    this.items = this.items.map(item => {
      const findings = item.findings.filter(isStaying);
      return findings.length ? { ...item, findings, lead: findings[0] } : null;
    }).filter(Boolean);
    this.considerations = [...this.considerations, ...movedItems].sort((left, right) => compareOrder(left.lead, right.lead));
  }

  isAtAScaleAskedFor(finding) {
    const scale = convertToScaleOfTheGraph(finding.scale);
    return !this.scalesAskedFor.length || !SCALES_A_FILTER_CAN_LEAVE_OUT.includes(scale) || this.scalesAskedFor.includes(scale);
  }

  countLeftOutByScale() {
    if (!this.scalesAskedFor.length) return null;
    return Object.fromEntries(SCALES_A_FILTER_CAN_LEAVE_OUT
      .filter(scale => !this.scalesAskedFor.includes(scale))
      .map(scale => [scale, this.leftOut.filter(finding => convertToScaleOfTheGraph(finding.scale) === scale).length]));
  }

  countByConfidence() {
    return Object.fromEntries(CONFIDENCE_LEVELS.map(level => [level, this.kept.filter(finding => finding.confidence === level).length]));
  }

  countConsideredInExistingCode() {
    return this.considered.filter(finding => finding.inChange === false).length;
  }
}
