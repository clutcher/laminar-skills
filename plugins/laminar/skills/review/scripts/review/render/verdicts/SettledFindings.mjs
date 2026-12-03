import { findCheckWords, readCheckRank, readScaleRank, readTrack, readTrackRank } from "../../../checks/CheckWords.mjs";
import { TRACKS } from "../../../checks/CheckCatalog.mjs";
import { JUDGE_TYPE_BY_TRACK_MAP } from "../../../checks/JudgeType.mjs";
import { isInTheChange } from "../../merge/returns/PossibleFindings.mjs";
import { isAConsideration } from "../../merge/filing/Considerations.mjs";
import { buildPlaceKey, stripLeadingDotSlash } from "../../merge/abstractions/AbstractionsAtPlaces.mjs";
import { listMatchingKeyPlaces } from "../../merge/filing/ConfidenceCeilings.mjs";
import { isRefuted, VerifyReturns } from "./VerifyReturns.mjs";
import { Scale } from "../../../code/index.mjs";

const CONFIDENCE_LEVELS = Object.freeze(["high", "moderate", "low"]);

const LOWER_LEVELS = Object.freeze(["moderate", "low"]);

export const DECISIONS = Object.freeze({ KEEP: "keep", LOWER: "lower", COMBINE: "combine", REJECT: "reject" });

const RAISE_OF_AN_OLDER_VERIFIER = "raise";

export const NOT_VERIFIED_STAGES = Object.freeze({ REFUTER: "refuter", VERIFIER: "verifier" });

const JUDGE_TYPES_NOT_SENT_TO_THE_REFUTER = Object.freeze([JUDGE_TYPE_BY_TRACK_MAP[TRACKS.TEST_PLAN], JUDGE_TYPE_BY_TRACK_MAP[TRACKS.IO_PATHS]]);

const NO_VERDICT = Object.freeze({ decision: "" });

const NO_SECOND_READ = Object.freeze({ refutation: null, notVerified: "", notSentToTheRefuter: false });

const FEWEST_COMBINED_POSSIBLE_FINDINGS = 2;

const SCALES_A_FILTER_CAN_LEAVE_OUT = Object.freeze([Scale.APPLICATION, Scale.MODULE, Scale.CLASS, Scale.METHOD, Scale.VARIABLE].map(scale => scale.name));

const chooseLevel = (given, fallback) => CONFIDENCE_LEVELS.includes(given) ? given : fallback;

const sitsBelow = (level, other) => CONFIDENCE_LEVELS.indexOf(level) > CONFIDENCE_LEVELS.indexOf(other);

const selectTheLower = (level, other) => sitsBelow(level, other) ? level : other;

const trimText = given => String(given || "").trim();

const carriesAFact = verdict => Boolean(trimText(verdict.fact));

const readSaidDecision = verdict => String(verdict.decision || "").toLowerCase();

export const readDecision = verdict => {
  const said = readSaidDecision(verdict);
  if (said === DECISIONS.REJECT) return carriesAFact(verdict) ? DECISIONS.REJECT : DECISIONS.KEEP;
  if (said === DECISIONS.LOWER) return LOWER_LEVELS.includes(verdict.confidence) ? DECISIONS.LOWER : DECISIONS.KEEP;
  return [DECISIONS.KEEP, DECISIONS.COMBINE, RAISE_OF_AN_OLDER_VERIFIER].includes(said) ? DECISIONS.KEEP : "";
};

const readDecisionOnAConsideration = verdict => {
  const said = readSaidDecision(verdict);
  if (said === DECISIONS.REJECT) return carriesAFact(verdict) ? DECISIONS.REJECT : DECISIONS.KEEP;
  return said ? DECISIONS.KEEP : "";
};

export const EXISTING_CODE_QUESTION = "The change did not touch this code. Should it change now, in a later change, or stay as it is?";

export const formatJudgedUnchangedQuestion = run => `Shape run ${run} judged this code as it stands and kept nothing on it. Does the claim hold on the code?`;

// The code under review of a finding, and of each finding that a combine joined into it.
const listCodeUnderReviewIds = finding => (finding.combined ? finding.combined.findings : [finding]).map(joined => String(joined.codeUnderReviewId));

const chooseTheQuestion = (finding, inChange) => {
  if (isAConsideration(finding)) return String(finding.consider).trim();
  return inChange === false ? EXISTING_CODE_QUESTION : "";
};

const chooseConfidence = (verdict, decision, judged) => decision === DECISIONS.LOWER ? selectTheLower(chooseLevel(verdict.confidence, judged), judged) : judged;

const isAMark = given => typeof given === "boolean";

const chooseInTheChange = (group, verdict) => (isAMark(verdict.inChange) ? verdict.inChange : isInTheChange(group));

const chooseWhatWouldConfirm = (finding, verdict, decision) => (decision === DECISIONS.LOWER ? verdict.whatWouldConfirm : "") || finding.whatWouldConfirm || "";

const settleFinding = (finding, verdict, decision, group, secondRead) => {
  const judged = chooseLevel(finding.confidence, "high");
  const confidence = chooseConfidence(verdict, decision, judged);
  const inChange = chooseInTheChange(group, verdict);
  return {
    ...finding,
    inChange,
    consider: chooseTheQuestion(finding, inChange),
    markSetByTheVerifier: inChange !== isInTheChange(group),
    group: finding.group || readTrack(finding.check),
    confidence,
    loweredFrom: sitsBelow(confidence, judged) ? judged : "",
    whatWouldConfirm: chooseWhatWouldConfirm(finding, verdict, decision),
    fact: decision === DECISIONS.REJECT ? verdict.fact : "",
    verdictDecision: readSaidDecision(verdict) && decision ? decision : "",
    ...secondRead,
  };
};

const readKindRank = isTest => isTest ? 1 : 0;

const readChangeRank = inChange => inChange ? 0 : 1;

const compareOrder = (left, right) =>
  readTrackRank(left.group) - readTrackRank(right.group)
  || readKindRank(left.isTest) - readKindRank(right.isTest)
  || readChangeRank(left.inChange) - readChangeRank(right.inChange)
  || readCheckRank(left.check) - readCheckRank(right.check)
  || readScaleRank(left.scale) - readScaleRank(right.scale)
  || (left.file < right.file ? -1 : left.file > right.file ? 1 : 0)
  || (left.line || 0) - (right.line || 0);

const readCheckKey = check => {
  const checkWords = findCheckWords(check);
  return checkWords ? checkWords.id : String(check || "").trim().toUpperCase();
};

const listNamedChecks = verdict => [verdict.check, ...(Array.isArray(verdict.checks) ? verdict.checks : [])].filter(Boolean).map(readCheckKey);

const namesTheCheck = (verdict, check) => listNamedChecks(verdict).includes(readCheckKey(check));

const isACombine = verdict => readSaidDecision(verdict) === DECISIONS.COMBINE;

const findItemVerdictOfTheCheck = (verdicts, check) => verdicts.find(verdict => !isACombine(verdict) && namesTheCheck(verdict, check))
  || verdicts.find(verdict => namesTheCheck(verdict, check))
  || verdicts.find(verdict => !verdict.check)
  || NO_VERDICT;

const findItemVerdictOfThePossibleFinding = (verdicts, finding) => isAConsideration(finding)
  ? findItemVerdictOfTheCheck(verdicts.filter(verdict => !isACombine(verdict)), finding.check)
  : findItemVerdictOfTheCheck(verdicts, finding.check);

const isJoinedByACombineOf = (checks, finding) => !isAConsideration(finding) && checks.includes(readCheckKey(finding.check));

const listChecksACombineCanJoin = group => [...new Set(group.possibleFindings.filter(finding => !isAConsideration(finding)).map(finding => readCheckKey(finding.check)))];

const findCombinedChecks = (verdict, group) => {
  const checksACombineCanJoin = listChecksACombineCanJoin(group);
  return [...new Set(listNamedChecks(verdict))].filter(check => checksACombineCanJoin.includes(check));
};

const joinsEnoughPossibleFindings = (checks, group) => group.possibleFindings
  .filter(finding => isJoinedByACombineOf(checks, finding)).length >= FEWEST_COMBINED_POSSIBLE_FINDINGS;

const isAValidCombine = (verdict, group) => isACombine(verdict)
  && joinsEnoughPossibleFindings(findCombinedChecks(verdict, group), group)
  && Boolean(trimText(verdict.summary));

const combinesOf = (group, verdicts) => {
  const taken = new Set();
  return verdicts.filter(verdict => isAValidCombine(verdict, group)).flatMap(verdict => {
    const checks = findCombinedChecks(verdict, group).filter(check => !taken.has(check));
    if (!joinsEnoughPossibleFindings(checks, group)) return [];
    checks.forEach(check => taken.add(check));
    return [{ verdict, checks: checks.sort((left, right) => readCheckRank(left) - readCheckRank(right)) }];
  });
};

const findTheCombineHolding = (combines, finding) => combines.find(combine => isJoinedByACombineOf(combine.checks, finding));

const readJudgeTypeOf = (finding, group) => finding.judgeType || group.judgeType || "";

const isNotSentToTheRefuter = (finding, group) => JUDGE_TYPES_NOT_SENT_TO_THE_REFUTER.includes(readJudgeTypeOf(finding, group));

const readTheStageNotVerified = (notVerified, refutation) => {
  if (notVerified) return String(notVerified.stage || NOT_VERIFIED_STAGES.REFUTER);
  return isRefuted(refutation) ? NOT_VERIFIED_STAGES.VERIFIER : "";
};

const readTheSecondReadWithNoVerdict = (finding, group, returns) => {
  if (group.verdict) return NO_SECOND_READ;
  if (!returns.holdsRefutations) return { ...NO_SECOND_READ, notVerified: NOT_VERIFIED_STAGES.VERIFIER };
  const refutation = returns.findRefutationOf(finding.number);
  const notVerified = readTheStageNotVerified(returns.findNotVerifiedOf(finding.number), refutation);
  if (refutation || notVerified) return { ...NO_SECOND_READ, refutation, notVerified };
  if (isNotSentToTheRefuter(finding, group)) return { ...NO_SECOND_READ, notSentToTheRefuter: true };
  return isAConsideration(finding) ? NO_SECOND_READ : { ...NO_SECOND_READ, notVerified: NOT_VERIFIED_STAGES.REFUTER };
};

const findTheVerdict = (finding, group, returns) => {
  if (group.verdict) return group.verdict;
  return returns.findVerdictOf(finding.number) || findItemVerdictOfThePossibleFinding(returns.listItemVerdictsOf(group.id), finding);
};

const ruleFinding = (finding, group, returns, combines) => {
  const refutation = returns.findRefutationOf(finding.number);
  const combine = findTheCombineHolding(combines, finding);
  if (combine) return { decision: DECISIONS.COMBINE, combine, finding: settleFinding(finding, combine.verdict, DECISIONS.KEEP, group, { ...NO_SECOND_READ, refutation }) };
  const verdict = findTheVerdict(finding, group, returns);
  const said = isAConsideration(finding) ? readDecisionOnAConsideration(verdict) : readDecision(verdict);
  if (said) return { decision: said, finding: settleFinding(finding, verdict, said, group, { ...NO_SECOND_READ, refutation }) };
  return { decision: DECISIONS.KEEP, finding: settleFinding(finding, NO_VERDICT, DECISIONS.KEEP, group, readTheSecondReadWithNoVerdict(finding, group, returns)) };
};

const selectLowest = levels => levels.reduce((lowest, level) => sitsBelow(level, lowest) ? level : lowest, CONFIDENCE_LEVELS[0]);

const buildCombinedFinding = (combine, settledFindings) => {
  const ordered = [...settledFindings].sort((left, right) => readCheckRank(left.check) - readCheckRank(right.check));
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
    refutation: null,
    notVerified: "",
    notSentToTheRefuter: false,
    whatWouldConfirm: confidence === "high" ? "" : trimText(combine.verdict.whatWouldConfirm) || lowest.whatWouldConfirm || "",
    combined: { checks: combine.checks, findings: ordered },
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
    folded.push({ decision: DECISIONS.COMBINE, finding: buildCombinedFinding(ruledFinding.combine, settledFindings) });
  }
  return folded;
};

const SAME_LINE_FOLD_CHECKS = Object.freeze(["S2", "S5"]);

const isFoldedAtTheSameLine = ruledFinding => !ruledFinding.finding.combined && SAME_LINE_FOLD_CHECKS.includes(readCheckKey(ruledFinding.finding.check));

const buildSameLineKey = finding => [finding.codeUnderReviewId || "", finding.displayName || "", stripLeadingDotSlash(finding.file || ""), Number(finding.line) || 0, isAConsideration(finding)].join("|");

const findTheSameLinePartner = (ruledFinding, standing, taken) => standing.find(other => other !== ruledFinding
  && !taken.has(other)
  && isFoldedAtTheSameLine(other)
  && readCheckKey(other.finding.check) !== readCheckKey(ruledFinding.finding.check)
  && buildSameLineKey(other.finding) === buildSameLineKey(ruledFinding.finding));

const buildFindingFoldedAtTheSameLine = settledFindings => {
  const ordered = [...settledFindings].sort((left, right) => readCheckRank(left.check) - readCheckRank(right.check));
  const fold = { checks: ordered.map(finding => readCheckKey(finding.check)), verdict: { summary: ordered[0].summary || ordered[0].sentence } };
  const combined = buildCombinedFinding(fold, ordered);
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
    folded.push({ decision: DECISIONS.COMBINE, finding: buildFindingFoldedAtTheSameLine([ruledFinding.finding, partner.finding]) });
  }
  return folded;
};

const isRejected = ruledFinding => ruledFinding.decision === DECISIONS.REJECT;

const findTheRejectedLeadOfItsCheck = (ruledFinding, ruled) => {
  const leadOfTheCheck = ruled.find(other => other.finding.check === ruledFinding.finding.check);
  const firstSurvivorOfTheCheck = ruled.find(other => other.finding.check === ruledFinding.finding.check && !isRejected(other));
  return isRejected(leadOfTheCheck) && firstSurvivorOfTheCheck === ruledFinding ? leadOfTheCheck.finding : null;
};

const readSpanOfTheRejected = (rejected, place) => rejected.ownLines || { from: place.line, to: place.line };

const holdsAMatchingKeyPlace = (matchingKeyPlaces, place, rejected) => {
  const span = readSpanOfTheRejected(rejected, place);
  return matchingKeyPlaces.some(keyPlace => stripLeadingDotSlash(keyPlace.path) === stripLeadingDotSlash(place.file)
    && Number(keyPlace.line) >= Number(span.from) && Number(keyPlace.line) <= Number(span.to));
};

const isDroppedAsRejected = (place, rejectedByPlaceKeyMap, matchingKeyPlaces) => {
  const rejected = rejectedByPlaceKeyMap.get(buildPlaceKey(place));
  return Boolean(rejected) && !holdsAMatchingKeyPlace(matchingKeyPlaces, place, rejected);
};

const listPlacesOfSurvivors = (ruledFinding, ruled, rejectedByPlaceKeyMap, matchingKeyPlaces) => {
  const rejectedLead = findTheRejectedLeadOfItsCheck(ruledFinding, ruled);
  const shown = new Set([buildPlaceKey(ruledFinding.finding)]);
  return [...(rejectedLead ? rejectedLead.alsoAt || [] : []), ...(ruledFinding.finding.alsoAt || [])]
    .filter(place => !isDroppedAsRejected(place, rejectedByPlaceKeyMap, matchingKeyPlaces) && !shown.has(buildPlaceKey(place)) && shown.add(buildPlaceKey(place)));
};

const keepThePlacesOfSurvivors = (ruled, matchingKeyPlacesOf) => {
  if (!ruled.some(isRejected)) return ruled;
  const placeKeysOfSurvivors = new Set(ruled.filter(ruledFinding => !isRejected(ruledFinding)).map(ruledFinding => buildPlaceKey(ruledFinding.finding)));
  const rejectedByPlaceKeyMap = new Map(ruled.filter(isRejected)
    .map(ruledFinding => [buildPlaceKey(ruledFinding.finding), ruledFinding.finding])
    .filter(([key]) => !placeKeysOfSurvivors.has(key)));
  return ruled.map(ruledFinding => isRejected(ruledFinding)
    ? ruledFinding
    : { ...ruledFinding, finding: { ...ruledFinding.finding, alsoAt: listPlacesOfSurvivors(ruledFinding, ruled, rejectedByPlaceKeyMap, matchingKeyPlacesOf(ruledFinding.finding.codeUnderReviewId)) } });
};

export const UNMATCHED_REASONS = Object.freeze({
  NO_ITEM: "no item has this id",
  NO_CHECK: "the item holds no check with this id",
  NO_POSSIBLE_FINDING: "no possible finding has this number",
  COMBINE_OF_ONE_POSSIBLE_FINDING: "the combine joins fewer than 2 possible findings of the item, so each stays on its own",
  COMBINE_WITH_NO_SUMMARY: "the combine carries no shared summary, so each possible finding stays on its own",
});

const listNamedChecksAsWritten = verdict => [...new Set([verdict.check, ...(Array.isArray(verdict.checks) ? verdict.checks : [])].filter(Boolean).map(String))];

const buildUnmatched = (verdict, reason) => ({ itemId: String(verdict.itemId || verdict.possibleFinding || ""), check: listNamedChecksAsWritten(verdict).join(", "), reason });

const namesACheckTheItemDoesNotHold = (verdict, group) => verdict.check
  && listNamedChecks(verdict).some(check => !group.possibleFindings.some(finding => readCheckKey(finding.check) === check));

const findUnmatchedItemVerdicts = (groups, itemVerdictsByItemMap) => [...itemVerdictsByItemMap.entries()].flatMap(([itemId, verdicts]) => {
  const group = groups.find(item => item.id === itemId);
  if (!group) return verdicts.map(verdict => buildUnmatched(verdict, UNMATCHED_REASONS.NO_ITEM));
  return verdicts
    .filter(verdict => namesACheckTheItemDoesNotHold(verdict, group))
    .map(verdict => buildUnmatched(verdict, UNMATCHED_REASONS.NO_CHECK));
});

const findUnmatchedNumberedVerdicts = (groups, numberedVerdicts, numbersSettledElsewhere) => {
  const numbers = new Set([...groups.flatMap(group => group.possibleFindings.map(finding => finding.number)), ...numbersSettledElsewhere]);
  return numberedVerdicts
    .filter(verdict => !numbers.has(Number(verdict.possibleFinding)))
    .map(verdict => buildUnmatched(verdict, UNMATCHED_REASONS.NO_POSSIBLE_FINDING));
};

const isApplied = (verdict, combines) => combines.some(combine => combine.verdict === verdict);

const isReportedAsNamingAnotherCheck = (verdict, group) => !verdict.possibleFinding && namesACheckTheItemDoesNotHold(verdict, group);

const readWhyTheCombineIsNotApplied = verdict => trimText(verdict.summary) ? UNMATCHED_REASONS.COMBINE_OF_ONE_POSSIBLE_FINDING : UNMATCHED_REASONS.COMBINE_WITH_NO_SUMMARY;

const listCombinesNotApplied = (group, verdicts, combines) => verdicts
  .filter(verdict => isACombine(verdict) && !isApplied(verdict, combines) && !isReportedAsNamingAnotherCheck(verdict, group))
  .map(verdict => buildUnmatched(verdict, readWhyTheCombineIsNotApplied(verdict)));

const findTheCheckOfTheNumber = (group, number) => (group.possibleFindings.find(finding => finding.number === number) || {}).check;

const listVerdictsOfTheGroup = (group, returns) => [
  ...group.possibleFindings
    .map(finding => returns.findVerdictOf(finding.number))
    .filter(Boolean)
    .map(verdict => ({ ...verdict, check: verdict.check || findTheCheckOfTheNumber(group, Number(verdict.possibleFinding)) })),
  ...returns.listItemVerdictsOf(group.id),
];

export class SettledFindings {
  constructor(groups, givenReturns, numbersSettledElsewhere = [], everyCodeUnderReview = [], scalesAskedFor = []) {
    const matchingKeyPlacesByIdMap = new Map(everyCodeUnderReview.map(codeUnderReview => [codeUnderReview.id, listMatchingKeyPlaces(codeUnderReview)]));
    this.matchingKeyPlacesOf = codeUnderReviewId => matchingKeyPlacesByIdMap.get(codeUnderReviewId) || [];
    const returns = givenReturns instanceof Map ? VerifyReturns.fromVerdictsByItem(givenReturns) : givenReturns;
    this.kept = [];
    this.considered = [];
    this.rejected = [];
    this.notVerified = [];
    this.notSentToTheRefuter = [];
    this.items = [];
    this.considerations = [];
    this.scalesAskedFor = scalesAskedFor;
    this.leftOut = [];
    this.unmatchedVerdicts = [...findUnmatchedItemVerdicts(groups, returns.itemVerdictsByItemMap), ...findUnmatchedNumberedVerdicts(groups, returns.numberedVerdicts, numbersSettledElsewhere)];
    for (const group of groups) this.settle(group, returns);
    this.items.sort((left, right) => compareOrder(left.lead, right.lead));
    this.considerations.sort((left, right) => compareOrder(left.lead, right.lead));
    this.kept.sort(compareOrder);
    this.considered.sort(compareOrder);
  }

  settle(group, returns) {
    const verdicts = group.verdict ? [] : listVerdictsOfTheGroup(group, returns);
    const combines = combinesOf(group, verdicts);
    this.unmatchedVerdicts.push(...listCombinesNotApplied(group, verdicts, combines));
    const ruled = keepThePlacesOfSurvivors(group.possibleFindings.map(finding => ruleFinding(finding, group, returns, combines)), this.matchingKeyPlacesOf);
    const standing = foldTheSameLineChecks(foldTheCombines(ruled.filter(ruledFinding => !isRejected(ruledFinding))));
    this.rejected.push(...ruled.filter(isRejected).map(ruledFinding => ruledFinding.finding));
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
      .filter(finding => listCodeUnderReviewIds(finding).every(id => runOfIdMap.has(id)))
      .map(finding => [finding, { ...finding, consider: formatJudgedUnchangedQuestion(runOfIdMap.get(String(finding.codeUnderReviewId))) }]));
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
    const scale = String(finding.scale || "");
    return !this.scalesAskedFor.length || !SCALES_A_FILTER_CAN_LEAVE_OUT.includes(scale) || this.scalesAskedFor.includes(scale);
  }

  countLeftOutByScale() {
    if (!this.scalesAskedFor.length) return null;
    return Object.fromEntries(SCALES_A_FILTER_CAN_LEAVE_OUT
      .filter(scale => !this.scalesAskedFor.includes(scale))
      .map(scale => [scale, this.leftOut.filter(finding => String(finding.scale) === scale).length]));
  }

  countByConfidence() {
    return Object.fromEntries(CONFIDENCE_LEVELS.map(level => [level, this.kept.filter(finding => finding.confidence === level).length]));
  }

  countConsideredInExistingCode() {
    return this.considered.filter(finding => finding.inChange === false).length;
  }
}
