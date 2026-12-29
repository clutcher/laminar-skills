import { AbstractionsFile } from "../abstractions/file/AbstractionsFile.mjs";
import { TargetAbstractionIds } from "../abstractions/TargetAbstractionIds.mjs";
import path from "node:path";
import { writeJsonFile } from "../files/jsonFile.mjs";
import { Citation } from "./Citation.mjs";
import { CoveredPath, createIdsOfTheCoveredPaths } from "./CoveredPath.mjs";
import { createIdsOfTheFindings, Finding } from "./Finding.mjs";
import { FindingState } from "../checks/check-result/FindingState.mjs";
import { readVerdictByResultIdMap, VerdictRuling } from "./Verdict.mjs";
import { createReportedPlaceAt } from "./ReportedPlace.mjs";
import { collapseWhitespace } from "../abstractions/StatedLines.mjs";
import { listCitedPlaces } from "../ask/AbstractionFields.mjs";
import { findAnswer } from "../ask/AnswerFolder.mjs";
import { GivenFiles } from "../ask/GivenFiles.mjs";
import { createGivenOfThePair } from "../ask/Given.mjs";
import { addThePreparation, listCallsOfThePreparation } from "../ask/Preparation.mjs";
import { formatTargetText } from "../ask/QuestionCall.mjs";
import { SlotCalls } from "./SlotCalls.mjs";
import { createAnswerByStepNameMap, createFinderOfTheOtherSide, listStepsOfThePair, listUnansweredStepNames, StepState } from "../ask/StageCalls.mjs";
import { CheckResult } from "../checks/check-result/CheckResult.mjs";
import { NotCheckedCause, NotCheckedReason } from "../checks/check-result/NotCheckedReason.mjs";
import { EMPTY_SLOTS_OF_THE_RUN, SLOT_NAMES_OF_A_FAILURE, SlotName } from "../checks/Slots.mjs";
import { readCheckedDecisions } from "./decided/DecidedFindingsReading.mjs";
import { DecisionMatcher } from "./decided/DecisionMatcher.mjs";
import { joinFindings } from "./joins/FindingJoining.mjs";
import { JudgedRecords } from "./JudgedRecords.mjs";
import { ResultsStop } from "./ResultsStop.mjs";
import { SecondLook } from "./second-look/SecondLook.mjs";
import { createOwnSection } from "./SlotFindings.mjs";
import { listEveryFinding, compareByRecordAndCheck, listFindingsBeforeTheSecondLook, listStandingFindings } from "./StandingFindings.mjs";

export const RESULTS_FILE = "results.json";

export const RESULTS_FILE_VERSION = 5;

function createCitation(field, { abstractionId, place: { source, fromLine, toLine }, text }) {
  return new Citation({ field, recordId: abstractionId, place: { source, fromLine, toLine }, text });
}

function listCitationsInTheOrderOfTheSource(fields, numbersByFieldNameMap, sourcePaths) {
  const citations = [];
  for (const [field, numbers] of Object.entries(numbersByFieldNameMap)) {
    const citedPlaces = listCitedPlaces(fields, field, numbers);
    citations.push(...citedPlaces.map(citedPlace => createCitation(field, citedPlace)));
  }
  return citations.sort((left, right) => left.comparePlace(right, sourcePaths));
}

function recordStep({ state, calls, answersRead }, findAnswerByHash) {
  const askedCalls = calls.map(({ callHash, label }) => ({ callHash, label, answer: findAnswerByHash(callHash) }));
  return { state, calls: askedCalls, answersRead };
}

const DECISION_KEYS = Object.freeze(["why", "consider", "outcome", "unansweredAbstractionIds", "cause"]);

const CAUSES_THAT_DECIDE_GIVES = Object.freeze([NotCheckedCause.LEFT_OUT_BY_WHAT_WAS_PREPARED, NotCheckedCause.ANSWER_COULD_NOT_BE_USED]);

const KEYS_OF_A_DECISION_THAT_READ_THE_FIELDS = Object.freeze(["cites", "lines", "shown"]);

const citesNoField = lines => lines.every(({ cites }) => cites === undefined);

const findKeyThatReadsTheFields = decision => KEYS_OF_A_DECISION_THAT_READ_THE_FIELDS.find(key => decision[key] !== undefined && !(key === "lines" && citesNoField(decision.lines)));

// text holds the words that a judge quotes at the place.
const KEYS_OF_A_REPORTED_PLACE = Object.freeze(["place", "shownName", "recordId", "text"]);

// A file that a script lists is cited by its path alone, and a removed file has no line.
const isAPlace = place => typeof place?.source === "string" && (place.fromLine === undefined || Number.isInteger(place.fromLine));

const readPlaceWithItsLastLine = place => (place.fromLine === undefined ? place : { ...place, toLine: place.toLine ?? place.fromLine });

function stopOnAPlaceOutOfForm({ citations = [], reportedAt, alsoAt = [] }, decidingText) {
  const createStop = (field, wanted) => new ResultsStop(`${decidingText} with "${field}" out of form: ${wanted}`);
  if (!Array.isArray(citations)) throw createStop("citations", "it is a list");

  const citationWithNoPlace = citations.findIndex(citation => !isAPlace(citation?.place));
  if (citationWithNoPlace >= 0) throw createStop(`citations[${citationWithNoPlace}].place`, 'a place holds "source" and, where it is on a line, "fromLine"');
  if (!Array.isArray(alsoAt)) throw createStop("alsoAt", "it is a list");

  if (reportedAt !== undefined) stopOnAReportedPlaceOutOfForm(reportedAt, "reportedAt", createStop);
  alsoAt.forEach((place, index) => stopOnAReportedPlaceOutOfForm(place, `alsoAt[${index}]`, createStop));
}

function stopOnAReportedPlaceOutOfForm(reported, field, createStop) {
  const unknownKey = Object.keys(reported).find(key => !KEYS_OF_A_REPORTED_PLACE.includes(key));
  if (unknownKey !== undefined) throw createStop(`${field}.${unknownKey}`, `"${field}" holds only ${KEYS_OF_A_REPORTED_PLACE.map(key => `"${key}"`).join(", ")}`);
  if (!isAPlace(reported.place)) throw createStop(`${field}.place`, 'a place holds "source" and, where it is on a line, "fromLine"');
  if (reported.recordId === undefined && typeof reported.shownName !== "string") throw createStop(field, 'it holds "recordId" or "shownName"');
}

const isAFindingDecision = ({ why, consider }) => why !== undefined || consider !== undefined;

const isACoveredPathDecision = ({ outcome }) => outcome !== undefined;

const isReportedAtARecord = decision => isAFindingDecision(decision) || isACoveredPathDecision(decision);

function stopOnADecisionOutOfForm(decision, { check: { id: checkId }, target, fields }) {
  const abstractionId = formatTargetText(target);
  const givenKeys = DECISION_KEYS.filter(key => decision[key] !== undefined);
  if (givenKeys.length !== 1) {
    const quotedKeys = DECISION_KEYS.map(key => `"${key}"`);
    const given = givenKeys.length === 0 ? `none of ${quotedKeys.join(", ")}` : `${givenKeys.map(key => `"${key}"`).join(" and ")} together`;
    throw new ResultsStop(
      `the check ${checkId} decides ${abstractionId} with ${given}; decide returns undefined for a pass, { why, cites } for a finding, { consider, cites } for a question to the writer, { outcome, test, cites } for a path that a test covers, { unansweredAbstractionIds } where its result rests on an answer on another abstraction that is missing, or { cause } where the preparation left the target out; { citations, reportedAt } stands in place of "cites" where the check gives the places itself; a list holds 1 such object for each finding, question and covered path`,
    );
  }
  if (decision.unansweredAbstractionIds?.length === 0) {
    throw new ResultsStop(`the check ${checkId} decides ${abstractionId} with an empty "unansweredAbstractionIds"; it names 1 or more abstractions whose answer is missing`);
  }
  if (decision.cause !== undefined && !CAUSES_THAT_DECIDE_GIVES.includes(decision.cause)) {
    const quotedCauses = CAUSES_THAT_DECIDE_GIVES.map(cause => `"${cause}"`).join(" and ");
    throw new ResultsStop(`the check ${checkId} decides ${abstractionId} with the cause ${JSON.stringify(decision.cause)}; the causes that decide gives are ${quotedCauses}`);
  }
  if (decision.cause === NotCheckedCause.ANSWER_COULD_NOT_BE_USED && !decision.unusableBecause) {
    throw new ResultsStop(`the check ${checkId} decides ${abstractionId} with the cause "${decision.cause}" and no "unusableBecause", which says why in 1 sentence`);
  }
  const keyOfTheFields = fields === undefined ? findKeyThatReadsTheFields(decision) : undefined;
  if (keyOfTheFields !== undefined) {
    throw new ResultsStop(`the check ${checkId} decides ${abstractionId} with "${keyOfTheFields}", which reads the fields of 1 record, and the target has several ids; give "citations" and "reportedAt"`);
  }
  if (decision.outcome !== undefined && decision.test === undefined) {
    throw new ResultsStop(`the check ${checkId} decides ${abstractionId} with "outcome" and no "test"; a covered path names the test that covers it, as { place, shownName, recordId }`);
  }
  if (decision.claimWhenProved !== undefined && decision.consider === undefined) {
    throw new ResultsStop(`the check ${checkId} decides ${abstractionId} with "claimWhenProved" and no "consider"; it is the claim of a question once the question is proved`);
  }
  if (decision.claimWhenRejected !== undefined && decision.outcome === undefined) {
    throw new ResultsStop(`the check ${checkId} decides ${abstractionId} with "claimWhenRejected" and no "outcome"; it is the claim of the finding where a covered path is rejected`);
  }
  if (isReportedAtARecord(decision) && fields === undefined && decision.reportedAt === undefined) {
    throw new ResultsStop(`the check ${checkId} decides ${abstractionId} with no "reportedAt"; a target of several ids has no 1 record to report on, so decide names it`);
  }
  if (isReportedAtARecord(decision)) stopOnAPlaceOutOfForm(decision, `the check ${checkId} decides ${abstractionId}`);
}

// A judge orders its lines itself, and its report keeps that order.
function listTheCitationsOfTheDecision({ cites, citations = [], keepsTheOrderOfTheCitations }, fields, sourcePaths) {
  if (cites !== undefined) return listCitationsInTheOrderOfTheSource(fields, cites, sourcePaths);

  const placedCitations = citations.map(citation => new Citation({ ...citation, place: readPlaceWithItsLastLine(citation.place) }));
  return keepsTheOrderOfTheCitations === true ? placedCitations : Citation.listEachOnceInPlaceOrder(placedCitations, sourcePaths);
}

const createLineOfTheFinding = ({ name, text, cites }, fields, sourcePaths) => ({
  name: collapseWhitespace(name),
  text: collapseWhitespace(text),
  citations: cites === undefined ? [] : listCitationsInTheOrderOfTheSource(fields, cites, sourcePaths),
});

const createShownEvidence = ({ cites, ...shown }, fields, sourcePaths) => ({
  ...shown,
  ...(cites === undefined ? {} : { citations: listCitationsInTheOrderOfTheSource(fields, cites, sourcePaths) }),
});

const listFindingsBeforeQuestions = decisions => [...decisions.filter(({ why }) => why !== undefined), ...decisions.filter(({ why }) => why === undefined)];

function stopOnAReportAtARecordThatIsNotJudged(recordId, { check }, judgedRecords) {
  if (recordId === undefined || judgedRecords.isJudged(check.id, recordId)) return;
  throw new ResultsStop(`the check ${check.id} reports a finding at ${recordId}, which is context only, narrowed or removed; a finding stands at a record that is judged`);
}

function findTheReportedPlace(decision, pair, { indexedFile, judgedRecords }) {
  const reportedAt = decision.reportedAt ?? createReportedPlaceAt(pair.fields.abstractionId, indexedFile);
  stopOnAReportAtARecordThatIsNotJudged(reportedAt.recordId, pair, judgedRecords);
  return reportedAt;
}

function createCoveredPathOfTheDecision(decision, pair, records) {
  const { check, target, fields: fieldsOfThePair } = pair;
  const { number, test, callingTestNames, outcome, judgeAnswer } = decision;
  const reportedAt = findTheReportedPlace(decision, pair, records);
  const citations = listTheCitationsOfTheDecision(decision, decision.fieldsOfTheCites ?? fieldsOfThePair, records.sourcePaths);
  const claimWhenRejected = decision.claimWhenRejected === undefined ? undefined : collapseWhitespace(decision.claimWhenRejected);
  return new CoveredPath({ number, checkId: check.id, target, reportedAt, test, callingTestNames, outcome: collapseWhitespace(outcome), citations, claimWhenRejected, judgeAnswer });
}

function createFindingOfTheDecision(decision, pair, records) {
  const { check, target, fields: fieldsOfThePair } = pair;
  const { sourcePaths } = records;
  const reportedAt = findTheReportedPlace(decision, pair, records);
  const fields = decision.fieldsOfTheCites ?? fieldsOfThePair;
  const isAQuestion = decision.consider !== undefined;
  const lines = isAQuestion && !citesNoField(decision.lines ?? []) ? undefined : decision.lines;
  return new Finding({
    checkId: check.id,
    failure: check.failure,
    target,
    reportedAt,
    state: isAQuestion ? FindingState.TO_CONSIDER : FindingState.FAIL,
    claim: collapseWhitespace(isAQuestion ? decision.consider : decision.why),
    citations: listTheCitationsOfTheDecision(decision, fields, sourcePaths),
    confidence: decision.confidence,
    whatWouldConfirm: decision.whatWouldConfirm,
    inChange: decision.inChange,
    judgeAnswer: decision.judgeAnswer,
    claimWhenProved: decision.claimWhenProved === undefined ? undefined : collapseWhitespace(decision.claimWhenProved),
    lines: lines?.map(line => createLineOfTheFinding(line, fields, sourcePaths)),
    shownEvidence: decision.shown === undefined ? undefined : createShownEvidence(decision.shown, fields, sourcePaths),
    keeper: decision.keptIn,
    alsoAt: decision.alsoAt,
    scriptCheck: decision.scriptCheck,
    leftOutByTheProject: decision.leftOutByTheProject,
  });
}

function askTheSlotsOfTheFailure({ check, target, fields }, stepByNameMap, slotCalls) {
  const answers = createAnswerByStepNameMap(stepByNameMap);
  const isEveryAskedStepAnswered = listUnansweredStepNames(stepByNameMap).length === 0;
  const isAnyStepAnswered = [...stepByNameMap.values()].some(step => step.state === StepState.ANSWERED);
  if (!isEveryAskedStepAnswered || !isAnyStepAnswered) return { answers, unansweredSlots: [] };

  const unansweredSlots = [];
  for (const slotName of SLOT_NAMES_OF_A_FAILURE) {
    const asked = { targetText: `${check.id} ${formatTargetText(target)}`, target };
    const { state, output } = slotCalls.askTheSlot(slotName, check[slotName], asked, { checkId: check.id, fields, answers });
    if (output !== undefined) answers[slotName] = output;
    if (state === StepState.UNANSWERED) unansweredSlots.push(slotName);
  }
  return { answers, unansweredSlots };
}

const isAStepOwedAPreparation = stepByNameMap => [...stepByNameMap.values()].some(step => step.isOwedAPreparation);

function findReasonOfAMissingAnswer(stepByNameMap, unansweredSlots, decisions) {
  const unansweredStepNames = listUnansweredStepNames(stepByNameMap);
  if (unansweredStepNames.length + unansweredSlots.length > 0) {
    const askedStepNames = unansweredStepNames.filter(stepName => stepByNameMap.get(stepName).calls.length > 0);
    return new NotCheckedReason({ cause: NotCheckedCause.ANSWER_IS_MISSING, unansweredStepNames: [...askedStepNames, ...unansweredSlots] });
  }

  const unansweredTargets = listUnansweredTargets(decisions);
  if (unansweredTargets !== undefined) return new NotCheckedReason({ cause: NotCheckedCause.ANSWER_ON_ANOTHER_TARGET_IS_MISSING, unansweredTargets });

  const unusableBecause = listReasonsOfAnUnusableAnswer(decisions);
  if (unusableBecause !== undefined) return new NotCheckedReason({ cause: NotCheckedCause.ANSWER_COULD_NOT_BE_USED, unusableBecause });

  const cause = decisions.find(decision => decision.cause !== undefined)?.cause;
  return cause === undefined ? undefined : new NotCheckedReason({ cause });
}

function listReasonsOfAnUnusableAnswer(decisions) {
  const reasons = decisions.filter(({ cause }) => cause === NotCheckedCause.ANSWER_COULD_NOT_BE_USED).map(({ unusableBecause }) => unusableBecause);
  return reasons.length === 0 ? undefined : reasons;
}

function listUnansweredTargets(decisions) {
  const otherAbstractionIds = decisions.flatMap(({ unansweredAbstractionIds = [] }) => unansweredAbstractionIds);
  return otherAbstractionIds.length === 0 ? undefined : otherAbstractionIds.map(id => new TargetAbstractionIds([id]));
}

// A check that reads what the preparation still owes has no answer, whatever it made of the gap.
function decideOnThePair(pair, answers, findAnswerByHash) {
  const { check, fields } = pair;
  const given = createGivenOfThePair(pair);
  const decideKey = check.declarationKey.createInnerKey("decide");
  try {
    const decided = decideKey.callTheFunction(() => check.decide(answers, fields, createFinderOfTheOtherSide(pair, findAnswerByHash), given));
    const isOwedAPreparation = given.enrichments.hasMissedOneThatThePreparationOwes();
    return { decisions: isOwedAPreparation ? [] : [decided ?? []].flat(), isOwedAPreparation };
  } catch (error) {
    if (!given.enrichments.hasMissedOneThatThePreparationOwes()) throw error;
    return { decisions: [], isOwedAPreparation: true };
  }
}

function decideResultOfThePair(pair, findAnswerByHash, records, slotCalls) {
  const { check, target, fields } = pair;
  const stepByNameMap = listStepsOfThePair(pair, findAnswerByHash);
  const steps = Object.fromEntries([...stepByNameMap].map(([stepName, step]) => [stepName, recordStep(step, findAnswerByHash)]));

  const { answers, unansweredSlots } = askTheSlotsOfTheFailure(pair, stepByNameMap, slotCalls);
  const { decisions, isOwedAPreparation } = decideOnThePair(pair, answers, findAnswerByHash);
  decisions.forEach(decision => stopOnADecisionOutOfForm(decision, pair));
  const decisionsOfAFinding = listFindingsBeforeQuestions(decisions.filter(isAFindingDecision));

  return CheckResult.createFromTheSteps({
    target,
    checkId: check.id,
    failure: check.failure,
    findings: decisionsOfAFinding.map(decision => createFindingOfTheDecision(decision, pair, records)),
    coveredPaths: decisions.filter(isACoveredPathDecision).map(decision => createCoveredPathOfTheDecision(decision, pair, records)),
    reasonOfAMissingAnswer: findReasonOfAMissingAnswer(stepByNameMap, isOwedAPreparation || isAStepOwedAPreparation(stepByNameMap) ? [...unansweredSlots, SlotName.PREPARE] : unansweredSlots, decisions),
    unansweredTargets: listUnansweredTargets(decisions),
    unusableBecause: listReasonsOfAnUnusableAnswer(decisions),
    isAnyStepAsked: stepByNameMap.size === 0 || [...stepByNameMap.values()].some(step => step.state !== StepState.NOT_ASKED),
    steps,
  });
}

function createRecords(abstractionsFile, matched) {
  const indexedFile = new AbstractionsFile(abstractionsFile);
  return { indexedFile, sourcePaths: abstractionsFile.sources.map(source => source.path), judgedRecords: new JudgedRecords(indexedFile, matched) };
}

export function decideResults(pairs, findAnswerByHash, abstractionsFile, slotCalls = new SlotCalls(findAnswerByHash), records = createRecords(abstractionsFile, { pairs })) {
  return pairs.map(pair => decideResultOfThePair(pair, findAnswerByHash, records, slotCalls));
}

const createResultsOfTheUnsentPairs = (unsent, checkByIdMap) =>
  unsent.map(({ target, checkId, notCheckedReason }) => new CheckResult({ target, checkId, failure: checkByIdMap.get(checkId).failure, notCheckedReason }));

function sortByRecordAndCheck(checkResults, indexedFile) {
  const recordIds = indexedFile.listAbstractionsAndDecisions().map(({ id }) => id);
  const findFirstRecordId = ({ ids }) => [...ids].sort((left, right) => recordIds.indexOf(left) - recordIds.indexOf(right))[0];
  const compare = compareByRecordAndCheck(indexedFile);
  return checkResults
    .map(checkResult => ({ checkResult, recordId: findFirstRecordId(checkResult.target), checkId: checkResult.checkId }))
    .sort(compare)
    .map(({ checkResult }) => checkResult);
}

const numberTheFindings = (checkResults, createNextId) =>
  checkResults.map(checkResult => checkResult.createResultWithTheFindings(checkResult.findings.map(finding => finding.createFindingWithItsId(createNextId()))));

const numberTheCoveredPaths = (checkResults, createNextId) =>
  checkResults.map(checkResult => checkResult.createResultWithTheCoveredPaths(checkResult.coveredPaths.map(coveredPath => coveredPath.createCoveredPathWithItsId(createNextId()))));

function replaceTheFindings(checkResults, joinedFindings, findingByIdMap) {
  const findPresentOne = finding => findingByIdMap.get(finding.id) ?? finding;
  return {
    checkResults: checkResults.map(checkResult => checkResult.createResultWithTheFindings(checkResult.findings.map(findPresentOne))),
    joinedFindings: joinedFindings.map(findPresentOne),
  };
}

const createFindingOfARejectedPath = ({ checkId, target, reportedAt, citations, claimWhenRejected }, failure, id) =>
  new Finding({ id, checkId, failure, target, reportedAt, state: FindingState.FAIL, claim: claimWhenRejected, citations });

// A covered path that the verifier rejects is a path with no test, which is a finding where the check says its claim.
function addTheFindingsOfTheRejectedPaths(checkResults, verdicts, createNextId) {
  const verdictByResultIdMap = readVerdictByResultIdMap(verdicts);
  const isRejectedWithAClaim = ({ id, claimWhenRejected }) => claimWhenRejected !== undefined && verdictByResultIdMap.get(id)?.ruling === VerdictRuling.REJECT;
  return checkResults.map(checkResult => {
    const findings = checkResult.coveredPaths.filter(isRejectedWithAClaim).map(coveredPath => createFindingOfARejectedPath(coveredPath, checkResult.failure, createNextId()));
    return findings.length === 0 ? checkResult : checkResult.createResultWithTheFailures(findings);
  });
}

function createFindingAfterTheSecondLook(finding, { joinIdByMemberIdMap, openQuestionByResultIdMap }) {
  const joinedInto = joinIdByMemberIdMap.get(finding.id);
  const openQuestion = openQuestionByResultIdMap.get(finding.id);
  if (joinedInto === undefined && openQuestion === undefined) return finding;
  return new Finding({ ...finding, joinedInto: joinedInto ?? finding.joinedInto, openQuestion });
}

function takeTheSecondLook(joined, run, { indexedFile, sourcePaths, abstractionsFile }, slotCalls, createNextId) {
  const { checks, runSlots, sourceRootFolder, runFacts, givenFiles, findStandingLines } = run;
  const checkIds = checks.map(check => check.id);
  const findings = listFindingsBeforeTheSecondLook(joined, indexedFile);
  const coveredPathsOfTheRun = joined.checkResults.flatMap(checkResult => checkResult.coveredPaths);
  const resultsOfTheRun = { checkResults: [{ findings, coveredPaths: coveredPathsOfTheRun }] };
  const secondLook = new SecondLook({ runSlots, checkIds, sourcePaths, sourceRootFolder, abstractionsFile, enrichments: abstractionsFile.enrichments, runFacts, runFolder: givenFiles.runFolder, resultsOfTheRun, slotCalls, createNextId, findStandingLines });
  const idsOfTheChecksLookedAtOnce = new Set(checks.filter(check => check.takesNoSecondLook === true).map(check => check.id));
  const takesASecondLook = ({ checkId }) => !idsOfTheChecksLookedAtOnce.has(checkId);
  const coveredPaths = joined.checkResults.filter(takesASecondLook).flatMap(checkResult => checkResult.coveredPaths);
  secondLook.takeTheResults(findings.filter(takesASecondLook), coveredPaths);

  const { combinedFindings, refutationAttempts, verdicts, missingLooks, droppedVerdicts } = secondLook;
  const createPresentOne = finding => createFindingAfterTheSecondLook(finding, secondLook);
  const everyFinding = listEveryFinding(joined);
  const findingByIdMap = new Map(everyFinding.map(finding => [finding.id, createPresentOne(finding)]));
  const replaced = replaceTheFindings(joined.checkResults, [...joined.joinedFindings, ...combinedFindings], findingByIdMap);
  return {
    ...replaced,
    checkResults: addTheFindingsOfTheRejectedPaths(replaced.checkResults, verdicts, createNextId),
    refutationAttempts,
    verdicts,
    missingLooks,
    droppedVerdicts,
  };
}

export function decideTheRun(run, abstractionsFile, findAnswerByHash) {
  const { checks, pairs, unsent, narrowedRecords, runSlots, givenFiles } = run;
  const records = createRecords(abstractionsFile, { unsent, pairs, narrowedRecords });
  const { indexedFile, sourcePaths, judgedRecords } = records;
  const slotCalls = new SlotCalls(findAnswerByHash, givenFiles);
  const checkByIdMap = new Map(checks.map(check => [check.id, check]));
  const preparedPairs = addThePreparation(pairs, runSlots.prepare, findAnswerByHash);
  if (pairs.length > 0) listCallsOfThePreparation(runSlots.prepare, pairs[0].source, findAnswerByHash).forEach(call => slotCalls.recordTheCall(SlotName.PREPARE, call));
  const resultsOfTheAskedPairs = decideResults(preparedPairs, findAnswerByHash, abstractionsFile, slotCalls, records);
  const createNextId = createIdsOfTheFindings();
  const sortedResults = sortByRecordAndCheck([...resultsOfTheAskedPairs, ...createResultsOfTheUnsentPairs(unsent, checkByIdMap)], indexedFile);
  const checkResults = numberTheCoveredPaths(numberTheFindings(sortedResults, createNextId), createIdsOfTheCoveredPaths());

  const joiningCheckIds = new Set(checks.filter(check => check.joinsFindings === true).map(check => check.id));
  const findings = checkResults.flatMap(checkResult => checkResult.findings);
  const { findingByIdMap, joinedFindings } = joinFindings(findings, { joiningCheckIds, indexedFile, judgedRecords, sourcePaths, createNextId });
  const joined = replaceTheFindings(checkResults, joinedFindings, findingByIdMap);
  const lookedAt = takeTheSecondLook(joined, run, { indexedFile, sourcePaths, abstractionsFile }, slotCalls, createNextId);

  const standingFindings = listStandingFindings(lookedAt, indexedFile);
  const findingsAndConsiderations = {
    findings: standingFindings.filter(finding => !finding.isAQuestion()),
    considerations: standingFindings.filter(finding => finding.isAQuestion()),
  };
  const ownSection = createOwnSection(findingsAndConsiderations, runSlots, abstractionsFile, slotCalls);
  return { ...lookedAt, standingFindings, ownSection, slotCalls };
}

// A list that holds nothing is not written, so a run with no filled slot writes what it always wrote.
const omitTheEmptyLists = listByNameMap => Object.fromEntries(Object.entries(listByNameMap).filter(([, list]) => list.length > 0));

export function writeCheckResults(runFolder, abstractionsFile, { checks, pairs, unsent, narrowedRecords, runSlots = EMPTY_SLOTS_OF_THE_RUN, givenFiles = new GivenFiles(runFolder), runFacts, decidedFindingsFile, findStandingLines }) {
  const decisions = decidedFindingsFile === undefined ? [] : readCheckedDecisions(decidedFindingsFile);
  const decisionMatcher = new DecisionMatcher(decisions, new AbstractionsFile(abstractionsFile).listAbstractionsAndDecisions());

  const sourceRootFolder = path.resolve(runFolder, abstractionsFile.sourceRoot);
  const run = { checks, pairs, unsent, narrowedRecords, runSlots, givenFiles, runFacts, sourceRootFolder, findStandingLines };
  const { checkResults, joinedFindings, refutationAttempts, verdicts, missingLooks, droppedVerdicts, standingFindings, ownSection, slotCalls } = decideTheRun(run, abstractionsFile, callHash => findAnswer(runFolder, callHash));
  const everyFinding = listEveryFinding({ checkResults, joinedFindings });
  const undecidedCheckIdsByResultIdMap = decisionMatcher.readUndecidedCheckIdsByResultIdMap(standingFindings);
  const createJoinedFindingToStore = finding => {
    const undecidedCheckIds = undecidedCheckIdsByResultIdMap.get(finding.id);
    return undecidedCheckIds === undefined ? finding : new Finding({ ...finding, undecidedCheckIds });
  };
  const content = {
    version: RESULTS_FILE_VERSION,
    sources: abstractionsFile.sources.map(source => source.path),
    checkResults: checkResults.map(checkResult => checkResult.convertToJson()),
    joinedFindings: joinedFindings.map(createJoinedFindingToStore),
    decidedFindings: decisionMatcher.listDecidedFindings(standingFindings, everyFinding),
    ...omitTheEmptyLists({ refutationAttempts, verdicts, missingLooks, droppedVerdicts, slotCalls: slotCalls.listRecords() }),
    ...(ownSection === undefined ? {} : { ownSection }),
  };
  writeJsonFile(path.join(runFolder, RESULTS_FILE), content);
  return content;
}
