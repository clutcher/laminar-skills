import fs from "node:fs";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { AbstractionsFile } from "../../../../../plugins/laminar/skills/review/scripts/abstractions/file/AbstractionsFile.mjs";
import { TargetAbstractionIds } from "../../../../../plugins/laminar/skills/review/scripts/abstractions/TargetAbstractionIds.mjs";
import { readJsonFile, writeJsonFile } from "../../../../../plugins/laminar/skills/review/scripts/files/jsonFile.mjs";
import { createIdsOfTheFindings, Finding, readNumberOfTheFindingId } from "../../../../../plugins/laminar/skills/review/scripts/results/Finding.mjs";
import { FindingState } from "../../../../../plugins/laminar/skills/review/scripts/checks/check-result/FindingState.mjs";
import { createReportedPlaceAt } from "../../../../../plugins/laminar/skills/review/scripts/results/ReportedPlace.mjs";
import { readAbstractionsWithTheirEnrichments } from "../../../../../plugins/laminar/skills/review/scripts/run-files/abstractions/AbstractionsWithTheirEnrichments.mjs";
import { formatTargetText } from "../../../../../plugins/laminar/skills/review/scripts/ask/QuestionCall.mjs";
import { SHIPPED_CHECKS_FOLDER } from "../../../../../plugins/laminar/skills/review/scripts/ask/QuestionAgents.mjs";
import { CheckResult } from "../../../../../plugins/laminar/skills/review/scripts/checks/check-result/CheckResult.mjs";
import { NotCheckedCause, NotCheckedReason } from "../../../../../plugins/laminar/skills/review/scripts/checks/check-result/NotCheckedReason.mjs";
import { createAnswerSchema } from "../../../../../plugins/laminar/skills/review/scripts/checks/AnswerForm.mjs";
import { readChecksOfTheFolder } from "../../../../../plugins/laminar/skills/review/scripts/checks/CheckFolder.mjs";
import { SECOND_LOOK_SLOT_NAMES, SlotName } from "../../../../../plugins/laminar/skills/review/scripts/checks/Slots.mjs";
import { RESULTS_FILE, RESULTS_FILE_VERSION } from "../../../../../plugins/laminar/skills/review/scripts/results/CheckResults.mjs";
import { joinFindings } from "../../../../../plugins/laminar/skills/review/scripts/results/joins/FindingJoining.mjs";
import { isJoinedByKeeper } from "../../../../../plugins/laminar/skills/review/scripts/results/joins/KeeperJoining.mjs";
import { listStandingFindings } from "../../../../../plugins/laminar/skills/review/scripts/results/StandingFindings.mjs";
import { RUN_PLAN_FILE, RUN_PLAN_VERSION } from "../../../../../plugins/laminar/skills/review/scripts/cli/RunPlan.mjs";

const FORMER_RESULTS_FILE_VERSION = 4;

const FORMER_RUN_PLAN_VERSION = 1;

const CALL_FOLDERS = ["answers", "answers/refused"];

const SOURCE_SEPARATOR = ", ";

const FORMER_MISSING_ANSWER_ON_ANOTHER_ABSTRACTION = "the result rests on an answer on another abstraction, and that answer is missing";

// The words of version 4 for the causes that version 5 names with words of its own.
const FORMER_REASON_BY_CAUSE_MAP = new Map([
  [NotCheckedCause.REMOVED, "removed"],
  [NotCheckedCause.GIVEN_AS_CONTEXT, "the source gives it only to show what stands around the reviewed abstractions"],
  [NotCheckedCause.NARROWED_BY_THE_PROJECT, "narrowed by the project"],
  [NotCheckedCause.MENTIONED_IN_PASSING, "only a sentence names it, and the document does not set the name apart"],
  [NotCheckedCause.LISTED_BY_A_TEMPLATE, "the title of the document, whose sections come from its template"],
  [NotCheckedCause.NAMED_BY_A_STANDARD, "a standard gives the name, and not the writer"],
  [NotCheckedCause.NAMED_BY_AN_ID, "only an id gives the name"],
  [NotCheckedCause.NAMED_IN_CODE, "a name in code, which the skill review judges"],
  [NotCheckedCause.STATED_ONLY_IN_PART, "stated only in part"],
  [NotCheckedCause.NOT_AN_OUTERMOST_NAME, "it does not stand directly under the outermost name of the source"],
  [NotCheckedCause.LESS_THAN_THE_CHECK_NEEDS, "less than the check needs"],
]);

const CAUSE_BY_FORMER_REASON_MAP = new Map([...FORMER_REASON_BY_CAUSE_MAP].map(([cause, reason]) => [reason, cause]));

function findFormerReason(cause, name) {
  const reason = FORMER_REASON_BY_CAUSE_MAP.get(cause);
  if (reason === undefined) throw createStop(`${name} is not asked for the cause "${cause}", which the other version cannot keep`);
  return reason;
}

function findCauseOfTheFormerReason(reason, name) {
  const cause = CAUSE_BY_FORMER_REASON_MAP.get(reason);
  if (cause === undefined) throw createStop(`${name} holds the reason "${reason}", which the other version does not know`);
  return cause;
}

const SLOTS_ASKED_ABOUT_A_CHECK = [SlotName.SEARCH, SlotName.DECIDE_BY_MODEL];

const WHOLE_RUN_TARGET_TEXT = "the run";

const INNER_PART_TARGET_TEXT = /^(.*) inner part (\d+)$/s;

const KEYS_OF_A_FINDING_WITH_NO_PLACE_IN_VERSION_4 = ["confidence", "inChange", "judgeAnswer"];

const KEYS_OF_A_CHECK_RESULT = ["target", "checkId", "failure", "findings", "notCheckedReason", "state", "steps"];

const KEYS_OF_A_REASON = ["cause", "unansweredStepNames", "unansweredTargets", "narrowedAt"];

const KEYS_OF_A_JOINED_FINDING = ["id", "checkId", "failure", "target", "reportedAt", "state", "claim", "citations", "lines", "shownEvidence", "joinedInto", "joinedRecordIds"];

const KEYS_OF_A_FINDING_OF_A_CHECK_RESULT = [...KEYS_OF_A_JOINED_FINDING, "keeper"];

const createStop = words => new Error(words);

const createPart = (key, value) => (value === undefined ? {} : { [key]: value });

function stopOnAnUnknownKey(value, knownKeys, name) {
  const unknownKey = Object.keys(value).find(key => !knownKeys.includes(key));
  if (unknownKey !== undefined) throw createStop(`${name} holds the key "${unknownKey}", which the other version cannot keep`);
}

function stopOnAnotherTarget(finding, target, holder) {
  if (!isDeepStrictEqual(finding.target, target)) throw createStop(`the target of the finding ${finding.id} is not the target of ${holder}, which the other version cannot keep`);
}

function readTheOnlyId(target, name) {
  stopOnAnUnknownKey(target, ["ids"], `the target of ${name}`);
  if (target.ids.length === 1) return target.ids[0];
  throw createStop(`${name} is about ${target.ids.length} abstractions, and version ${FORMER_RESULTS_FILE_VERSION} holds 1`);
}

// The plan

function convertUnsentPairToTheNewForm({ abstractionId, checkId, reason, conventionsFile, conventionsLine, ...rest }) {
  stopOnAnUnknownKey(rest, [], `the unsent pair of ${checkId} and ${abstractionId}`);
  const narrowedAt = conventionsFile === undefined ? undefined : { text: conventionsLine, place: { source: conventionsFile } };
  const cause = findCauseOfTheFormerReason(reason, `the unsent pair of ${checkId} and ${abstractionId}`);
  return { checkId, target: new TargetAbstractionIds([abstractionId]), notCheckedReason: new NotCheckedReason({ cause, ...createPart("narrowedAt", narrowedAt) }) };
}

function createFormerReason({ cause, narrowedAt, ...rest }, name) {
  stopOnAnUnknownKey(rest, [], `the reason of ${name}`);
  const reason = findFormerReason(cause, name);
  if (narrowedAt === undefined) return { reason };
  stopOnAnUnknownKey(narrowedAt.place, ["source"], `the place of the narrowing of ${name}`);
  return { reason, conventionsFile: narrowedAt.place.source, conventionsLine: narrowedAt.text };
}

function convertUnsentPairToTheFormerForm({ checkId, target, notCheckedReason, ...rest }) {
  const name = `the unsent pair of ${checkId}`;
  stopOnAnUnknownKey(rest, [], name);
  return { abstractionId: readTheOnlyId(target, name), checkId, ...createFormerReason(notCheckedReason, name) };
}

function convertPairToTheNewForm({ checkId, abstractionId, ...rest }) {
  stopOnAnUnknownKey(rest, [], `the pair of ${checkId} and ${abstractionId}`);
  return { checkId, target: new TargetAbstractionIds([abstractionId]) };
}

function convertPairToTheFormerForm({ checkId, target, ...rest }) {
  stopOnAnUnknownKey(rest, [], `the pair of ${checkId}`);
  return { checkId, abstractionId: readTheOnlyId(target, `the pair of ${checkId}`) };
}

// The plan keeps its hash, so a run that goes on with the converted plan stops and asks for a new plan.
const convertPlan = (plan, version, convertPair, convertUnsentPair) =>
  JSON.parse(JSON.stringify({ ...plan, version, pairs: plan.pairs.map(convertPair), unsent: plan.unsent.map(convertUnsentPair) }));

export const convertPlanToVersion2 = plan => convertPlan(plan, RUN_PLAN_VERSION, convertPairToTheNewForm, convertUnsentPairToTheNewForm);

export const convertPlanToVersion1 = plan => convertPlan(plan, FORMER_RUN_PLAN_VERSION, convertPairToTheFormerForm, convertUnsentPairToTheFormerForm);

// The calls of the checks and the slots

function createTargetOfTheText(text, label) {
  const slotName = label.slice(0, label.indexOf(" "));
  if (text === WHOLE_RUN_TARGET_TEXT) return {};
  if (SLOTS_ASKED_ABOUT_A_CHECK.includes(slotName)) return { target: new TargetAbstractionIds([text.slice(text.indexOf(" ") + 1)]) };

  const innerPart = INNER_PART_TARGET_TEXT.exec(text);
  return innerPart === null ? { target: new TargetAbstractionIds([text]) } : { target: new TargetAbstractionIds([innerPart[1]]), partNumber: Number(innerPart[2]) };
}

function stopOnACallOfASlotThatChangesTheFindings(label) {
  if (!SECOND_LOOK_SLOT_NAMES.includes(label.slice(0, label.indexOf(" ")))) return;
  throw createStop(`the call "${label}" asks about findings, whose ids the other version does not hold`);
}

export function convertCallToTheNewForm({ callHash, label, target, agentType, model, effort, message, schema, answerForm, fields, ...rest }) {
  stopOnAnUnknownKey(rest, [], `the call "${label}"`);
  stopOnACallOfASlotThatChangesTheFindings(label);
  if (!label.endsWith(` ${target}`)) throw createStop(`the label "${label}" does not end with the target "${target}"`);
  if (!isDeepStrictEqual(schema, createAnswerSchema(answerForm))) throw createStop(`the call "${label}" holds a schema that its answer form does not give`);

  return JSON.parse(JSON.stringify({ callHash, label, ...createTargetOfTheText(target, label), agentType, model, effort, message, answerForm, shownFields: fields }));
}

export function convertCallToTheFormerForm({ callHash, label, target, partNumber, agentType, model, effort, message, answerForm, shownFields, ...rest }) {
  stopOnAnUnknownKey(rest, [], `the call "${label}"`);
  stopOnACallOfASlotThatChangesTheFindings(label);
  const formerTarget = label.slice(label.indexOf(" ") + 1);
  const givenTarget = target === undefined ? WHOLE_RUN_TARGET_TEXT : formatTargetText(target, partNumber);
  if (formerTarget !== givenTarget && !formerTarget.endsWith(` ${givenTarget}`)) throw createStop(`the label "${label}" does not end with the target "${givenTarget}"`);

  return { callHash, label, target: formerTarget, agentType, model, effort, message, schema: createAnswerSchema(answerForm), answerForm, fields: shownFields };
}

// The results

const createFormerCitation = ({ field, recordId, place: { source, fromLine, toLine, ...restOfThePlace }, text, ...rest }, sourcePaths) => {
  stopOnAnUnknownKey({ ...rest, ...restOfThePlace }, [], `a citation of ${recordId}`);
  return { field, abstractionId: recordId, sourceIndex: sourcePaths.indexOf(source), source, fromLine, toLine, ...createPart("text", text) };
};

const createFormerCitations = (citations, sourcePaths) => citations.map(citation => createFormerCitation(citation, sourcePaths));

const createFormerLines = (lines, sourcePaths) => lines?.map(({ name, text, citations }) => ({ name, text, cites: createFormerCitations(citations, sourcePaths) }));

function createFormerShownPart(shownEvidence, sourcePaths) {
  if (shownEvidence === undefined) return undefined;
  const { citations, ...shown } = shownEvidence;
  return { ...shown, ...createPart("cites", citations && createFormerCitations(citations, sourcePaths)) };
}

const isAQuestion = finding => finding.state === FindingState.TO_CONSIDER;

const createFormerText = finding => (isAQuestion(finding) ? { consider: finding.claim } : { why: finding.claim });

function createFormerEvidence({ citations, lines, shownEvidence }, sourcePaths) {
  return {
    cites: createFormerCitations(citations, sourcePaths),
    ...createPart("lines", createFormerLines(lines, sourcePaths)),
    ...createPart("shown", createFormerShownPart(shownEvidence, sourcePaths)),
  };
}

function stopOnAFindingThatVersion4CannotKeep(finding, knownKeys, indexedFile) {
  const unkeptKey = KEYS_OF_A_FINDING_WITH_NO_PLACE_IN_VERSION_4.find(key => finding[key] !== undefined);
  if (unkeptKey !== undefined) throw createStop(`the finding ${finding.id} holds "${unkeptKey}", which version ${FORMER_RESULTS_FILE_VERSION} cannot keep`);
  stopOnAnUnknownKey(finding, knownKeys, `the finding ${finding.id}`);
  stopOnAnUnknownKey(finding.target, ["ids"], `the target of the finding ${finding.id}`);
  finding.lines?.forEach(line => stopOnAnUnknownKey(line, ["name", "text", "citations"], `a line of the finding ${finding.id}`));
  if (!isDeepStrictEqual(finding.reportedAt, JSON.parse(JSON.stringify(createReportedPlaceAt(finding.reportedAt.recordId, indexedFile))))) {
    throw createStop(`the finding ${finding.id} is reported at a place that its abstraction does not give`);
  }
}

function createKeyOfTheMark({ checkId, reportedAt, claim }) {
  return `${checkId}\n${reportedAt.recordId}\n${claim}`;
}

// The order in which version 4 wrote down the joins, where the last mark of 1 key counted.
function findPlaceOfTheJoin(member, standing, members) {
  if (isAQuestion(member) && !isAQuestion(standing)) return 3;
  if (isJoinedByKeeper(members)) return isAQuestion(standing) ? 1 : 0;
  return isAQuestion(standing) ? 4 : 2;
}

// The join takes the target of its first member, in the order of the findings, where a member that is a join itself stands where its first member stands.
function stopOnAJoinThatHoldsAnotherTargetThanItsFirstMember(findings, joinedFindings) {
  const membersByStandingIdMap = Map.groupBy(findings.filter(({ joinedInto }) => joinedInto !== undefined), ({ joinedInto }) => joinedInto);
  const listMembers = ({ id, state }) => (membersByStandingIdMap.get(id) ?? []).filter(member => member.state === state);
  const readPosition = finding => {
    const members = listMembers(finding);
    return members.length === 0 ? readNumberOfTheFindingId(finding.id) : Math.min(...members.map(readPosition));
  };
  for (const joinedFinding of joinedFindings) {
    const [firstMember] = listMembers(joinedFinding).sort((left, right) => readPosition(left) - readPosition(right));
    if (firstMember !== undefined) stopOnAnotherTarget(joinedFinding, firstMember.target, `its first member ${firstMember.id}`);
  }
}

function createMarkByKeyMap(findings, joinedFindings) {
  const findingByIdMap = new Map(findings.map(finding => [finding.id, finding]));
  const membersByStandingIdMap = Map.groupBy(findings.filter(({ joinedInto }) => joinedInto !== undefined), ({ joinedInto }) => joinedInto);
  const positionByIdMap = new Map(joinedFindings.map(({ id }, position) => [id, position]));
  const joins = [...membersByStandingIdMap].flatMap(([standingId, members]) => {
    const standing = findingByIdMap.get(standingId);
    if (standing === undefined) throw createStop(`a finding is joined into ${standingId}, which the results do not hold`);
    return members
      .filter(member => member.reportedAt.recordId !== standing.reportedAt.recordId || (isAQuestion(member) && !isAQuestion(standing)))
      .map(member => ({ member, standing, place: findPlaceOfTheJoin(member, standing, members), position: positionByIdMap.get(standingId) }));
  });
  joins.sort((left, right) => left.place - right.place || left.position - right.position);
  return new Map(joins.map(({ member, standing }) => [
    createKeyOfTheMark(member),
    { joinedInto: { list: isAQuestion(standing) ? "considerations" : "findings", abstractionId: standing.reportedAt.recordId, checkId: standing.checkId } },
  ]));
}

function createFormerDecision(finding, sourcePaths) {
  return { state: finding.state, ...createFormerText(finding), ...createFormerEvidence(finding, sourcePaths), ...createPart("keptIn", finding.keeper) };
}

function stopOnAResultThatHoldsAnUnknownKey(checkResult, name) {
  stopOnAnUnknownKey(checkResult, KEYS_OF_A_CHECK_RESULT, name);
  const { notCheckedReason } = checkResult;
  if (notCheckedReason === undefined) return;
  stopOnAnUnknownKey(notCheckedReason, KEYS_OF_A_REASON, `the reason of ${name}`);
  if (notCheckedReason.narrowedAt !== undefined) stopOnAnUnknownKey(notCheckedReason.narrowedAt, ["text", "place"], `the narrowing of ${name}`);
}

function createFormerStateWithoutAFinding({ notCheckedReason }, name) {
  if (notCheckedReason === undefined) return { state: "pass" };
  const { cause, unansweredStepNames, unansweredTargets } = notCheckedReason;
  if (cause === NotCheckedCause.ANSWER_IS_MISSING) return { state: "not judged", unansweredSteps: unansweredStepNames };
  if (cause !== NotCheckedCause.ANSWER_ON_ANOTHER_TARGET_IS_MISSING) throw createStop(`${name} is not judged for the cause "${cause}", which version 4 cannot keep with its steps`);
  return { state: "not judged", reason: FORMER_MISSING_ANSWER_ON_ANOTHER_ABSTRACTION, unansweredAbstractionIds: unansweredTargets.map(target => readTheOnlyId(target, name)) };
}

function createFormerResult(checkResult, { indexedFile, sourcePaths, markByKeyMap }) {
  const { checkId, target, failure, findings, notCheckedReason, state, steps } = checkResult;
  const name = `the check result of ${checkId} on ${target.ids.join(SOURCE_SEPARATOR)}`;
  stopOnAResultThatHoldsAnUnknownKey(checkResult, name);
  const abstractionId = readTheOnlyId(target, name);
  const head = { abstractionId, checkId, failure };
  if (new CheckResult({ ...checkResult, notCheckedReason: notCheckedReason && new NotCheckedReason(notCheckedReason), findings: findings.map(finding => new Finding(finding)) }).determineState() !== state) {
    throw createStop(`${name} holds the state "${state}", which its findings and its reason do not give`);
  }

  const hasNoStep = Object.keys(steps).length === 0;
  if (notCheckedReason?.cause === NotCheckedCause.LESS_THAN_THE_CHECK_NEEDS && !hasNoStep) return { ...head, state, ...createFormerReason(notCheckedReason, name), steps };
  if (hasNoStep && notCheckedReason !== undefined) return { ...head, state, ...createFormerReason(notCheckedReason, name) };
  if (findings.length === 0) return { ...head, ...createFormerStateWithoutAFinding(checkResult, name), steps };

  for (const finding of findings) {
    stopOnAFindingThatVersion4CannotKeep(finding, KEYS_OF_A_FINDING_OF_A_CHECK_RESULT, indexedFile);
    stopOnAnotherTarget(finding, target, name);
    if (finding.reportedAt.recordId !== abstractionId || finding.joinedRecordIds.length > 0) throw createStop(`${name} holds a finding that is reported on other abstractions`);
  }
  const [firstResult, ...furtherResults] = findings.map(finding => createFormerDecision(finding, sourcePaths));
  const [firstMark, ...furtherMarks] = findings.map(finding => markByKeyMap.get(createKeyOfTheMark(finding)));
  return {
    ...head,
    ...firstResult,
    ...createPart("furtherResults", furtherResults.length === 0 ? undefined : furtherResults.map((result, index) => ({ ...result, ...furtherMarks[index] }))),
    steps,
    ...firstMark,
  };
}

function createFormerEntry(finding, sourcePaths) {
  const { checkId, failure, reportedAt, joinedRecordIds } = finding;
  return { abstractionId: reportedAt.recordId, checkId, failure, ...createFormerText(finding), ...createFormerEvidence(finding, sourcePaths), joinedAbstractionIds: joinedRecordIds };
}

function listFormerDecidedEntries(standingFindings, decidedFindings) {
  const decisionByIdMap = new Map(decidedFindings.map(({ resultId, decision }) => [resultId, decision]));
  const decided = standingFindings.filter(({ id }) => decisionByIdMap.has(id));
  if (decided.length !== decisionByIdMap.size) throw createStop("a decided finding names a result that is no standing finding");
  return decided.map(finding => ({
    finding,
    entry: { abstractionId: finding.reportedAt.recordId, checkId: finding.checkId, ...createFormerText(finding), decision: decisionByIdMap.get(finding.id) },
  }));
}

export function convertResultsToVersion4(content, abstractionsFile) {
  const { version, sources, checkResults, joinedFindings, decidedFindings, verdicts, slotCalls, ownSection, ...rest } = content;
  if (version !== RESULTS_FILE_VERSION) throw createStop(`the results have the version ${version}, and this way reads the version ${RESULTS_FILE_VERSION}`);
  stopOnAnUnknownKey(rest, [], "the results");
  if (verdicts !== undefined) throw createStop(`the results hold verdicts, which version ${FORMER_RESULTS_FILE_VERSION} cannot keep`);

  const indexedFile = new AbstractionsFile(abstractionsFile);
  const findings = [...checkResults.flatMap(result => result.findings), ...joinedFindings];
  joinedFindings.forEach(finding => stopOnAFindingThatVersion4CannotKeep(finding, KEYS_OF_A_JOINED_FINDING, indexedFile));
  decidedFindings.forEach(decidedFinding => stopOnAnUnknownKey(decidedFinding, ["resultId", "decision"], `the decided finding ${decidedFinding.resultId}`));
  const records = { indexedFile, sourcePaths: sources, markByKeyMap: createMarkByKeyMap(findings, joinedFindings) };
  const results = checkResults.map(checkResult => createFormerResult(checkResult, records));
  stopOnAJoinThatHoldsAnotherTargetThanItsFirstMember(findings, joinedFindings);
  const standingFindings = listStandingFindings(content, indexedFile);
  const decided = listFormerDecidedEntries(standingFindings, decidedFindings);
  const listEntries = areQuestions => standingFindings.filter(finding => isAQuestion(finding) === areQuestions).map(finding => createFormerEntry(finding, sources));
  const listDecided = areQuestions => decided.filter(({ finding }) => isAQuestion(finding) === areQuestions).map(({ entry }) => entry);

  return JSON.parse(JSON.stringify({
    version: FORMER_RESULTS_FILE_VERSION,
    source: sources.join(SOURCE_SEPARATOR),
    results,
    findings: listEntries(false),
    considerations: listEntries(true),
    decidedFindings: listDecided(false),
    decidedConsiderations: listDecided(true),
    ...createPart("slotCalls", slotCalls),
    ...createPart("ownSection", ownSection),
  }));
}

const createCitationOfTheFormer = ({ field, abstractionId, source, fromLine, toLine, text }) =>
  ({ field, recordId: abstractionId, place: { source, fromLine, toLine }, text });

const createLineOfTheFormer = ({ name, text, cites }) => ({ name, text, citations: cites.map(createCitationOfTheFormer) });

function createShownEvidenceOfTheFormer(shown) {
  if (shown === undefined) return undefined;
  const { cites, ...rest } = shown;
  return { ...rest, ...createPart("citations", cites?.map(createCitationOfTheFormer)) };
}

function createFindingOfTheFormer({ state, why, consider, cites, lines, shown, keptIn }, { abstractionId, checkId, failure }, indexedFile, id) {
  return new Finding({
    id,
    checkId,
    failure,
    target: new TargetAbstractionIds([abstractionId]),
    reportedAt: createReportedPlaceAt(abstractionId, indexedFile),
    state,
    claim: why ?? consider,
    citations: cites.map(createCitationOfTheFormer),
    lines: lines?.map(createLineOfTheFormer),
    shownEvidence: createShownEvidenceOfTheFormer(shown),
    keeper: keptIn,
  });
}

function createReasonOfTheFormer({ abstractionId, checkId, state, reason, conventionsFile, conventionsLine, unansweredSteps, unansweredAbstractionIds }) {
  if (unansweredSteps !== undefined) return new NotCheckedReason({ cause: NotCheckedCause.ANSWER_IS_MISSING, unansweredStepNames: unansweredSteps });
  if (unansweredAbstractionIds !== undefined) {
    return new NotCheckedReason({ cause: NotCheckedCause.ANSWER_ON_ANOTHER_TARGET_IS_MISSING, unansweredTargets: unansweredAbstractionIds.map(id => new TargetAbstractionIds([id])) });
  }
  if (state !== "not asked") return undefined;
  const narrowedAt = conventionsFile === undefined ? undefined : { text: conventionsLine, place: { source: conventionsFile } };
  const cause = findCauseOfTheFormerReason(reason, `the check result of ${checkId} on ${abstractionId}`);
  return new NotCheckedReason({ cause, ...createPart("narrowedAt", narrowedAt) });
}

function createCheckResultOfTheFormer(result, indexedFile, createNextId) {
  const { abstractionId, checkId, failure, furtherResults = [], steps } = result;
  const isAFindingOrAQuestion = result.why !== undefined || result.consider !== undefined;
  const decisions = isAFindingOrAQuestion ? [result, ...furtherResults] : [];
  return new CheckResult({
    target: new TargetAbstractionIds([abstractionId]),
    checkId,
    failure,
    findings: decisions.map(decision => createFindingOfTheFormer(decision, result, indexedFile, createNextId())),
    notCheckedReason: createReasonOfTheFormer(result),
    steps,
  });
}

function findDecidedResultIds(standingFindings, formerEntries) {
  const unmatched = [...formerEntries];
  const decided = standingFindings.flatMap(finding => {
    const index = unmatched.findIndex(entry => entry.abstractionId === finding.reportedAt.recordId && entry.checkId === finding.checkId && (entry.why ?? entry.consider) === finding.claim);
    return index < 0 ? [] : [{ resultId: finding.id, decision: unmatched.splice(index, 1)[0].decision }];
  });
  if (unmatched.length > 0) throw createStop(`the decided finding of ${unmatched[0].checkId} on ${unmatched[0].abstractionId} matches no finding of the results`);
  return decided;
}

function findTheFirstKeyThatDiffers(value, otherValue) {
  return Object.keys({ ...value, ...otherValue }).find(key => JSON.stringify(value[key]) !== JSON.stringify(otherValue[key]));
}

function stopWhereTheWayBackDiffers(formerContent, content, abstractionsFile) {
  const wayBack = convertResultsToVersion4(content, abstractionsFile);
  if (JSON.stringify(wayBack) === JSON.stringify(formerContent)) return;
  throw createStop(`the results cannot be kept by version ${RESULTS_FILE_VERSION}: "${findTheFirstKeyThatDiffers(formerContent, wayBack) ?? "the order of the keys"}" differs on the way back`);
}

export function convertResultsToVersion5(formerContent, { abstractionsFile, checks }) {
  const { version, source, results, decidedFindings, decidedConsiderations, slotCalls, ownSection } = formerContent;
  if (version !== FORMER_RESULTS_FILE_VERSION) throw createStop(`the results have the version ${version}, and this way reads the version ${FORMER_RESULTS_FILE_VERSION}`);
  if (slotCalls?.some(({ slot }) => SECOND_LOOK_SLOT_NAMES.includes(slot))) throw createStop(`the slots ${SECOND_LOOK_SLOT_NAMES.join(" and ")} changed findings of these results, which this way cannot rebuild`);
  const sources = abstractionsFile.sources.map(({ path: sourcePath }) => sourcePath);
  if (source !== sources.join(SOURCE_SEPARATOR)) throw createStop(`the results are of the sources "${source}", and the abstractions file holds "${sources.join(SOURCE_SEPARATOR)}"`);

  const indexedFile = new AbstractionsFile(abstractionsFile);
  const createNextId = createIdsOfTheFindings();
  const checkResults = results.map(result => createCheckResultOfTheFormer(result, indexedFile, createNextId));
  const joiningCheckIds = new Set(checks.filter(check => check.joinsFindings === true).map(check => check.id));
  const { findingByIdMap, joinedFindings } = joinFindings(checkResults.flatMap(({ findings }) => findings), { joiningCheckIds, indexedFile, unsent: checkResults, sourcePaths: sources, createNextId });
  const content = {
    version: RESULTS_FILE_VERSION,
    sources,
    checkResults: checkResults.map(checkResult => checkResult.createResultWithTheFindings(checkResult.findings.map(({ id }) => findingByIdMap.get(id))).convertToJson()),
    joinedFindings,
    decidedFindings: [],
    ...createPart("slotCalls", slotCalls),
    ...createPart("ownSection", ownSection),
  };
  content.decidedFindings = findDecidedResultIds(listStandingFindings(content, indexedFile), [...decidedFindings, ...decidedConsiderations]);
  const storedContent = JSON.parse(JSON.stringify(content));
  stopWhereTheWayBackDiffers(formerContent, storedContent, abstractionsFile);
  return storedContent;
}

// The files of a run folder

const listCallFiles = runFolder => CALL_FOLDERS
  .map(folder => path.join(runFolder, folder))
  .filter(folder => fs.existsSync(folder))
  .flatMap(folder => fs.readdirSync(folder).filter(file => file.endsWith(".json")).map(file => path.join(folder, file)));

function convertCallFile(file) {
  const content = readJsonFile(file);
  if (content.call.fields === undefined) return undefined;
  return [file, { ...content, call: convertCallToTheNewForm(content.call) }];
}

function readPlanOfTheFormerForm(runFolder) {
  const file = path.join(runFolder, RUN_PLAN_FILE);
  if (!fs.existsSync(file)) return undefined;
  const plan = readJsonFile(file);
  return plan.version === FORMER_RUN_PLAN_VERSION ? [file, plan] : undefined;
}

async function convertResultsFile(runFolder) {
  const file = path.join(runFolder, RESULTS_FILE);
  if (!fs.existsSync(file)) return undefined;
  const content = readJsonFile(file);
  if (content.version !== FORMER_RESULTS_FILE_VERSION) return undefined;

  const planFile = path.join(runFolder, RUN_PLAN_FILE);
  const checksFolder = fs.existsSync(planFile) ? readJsonFile(planFile).checksFolder : undefined;
  const checks = await readChecksOfTheFolder(checksFolder ?? SHIPPED_CHECKS_FOLDER);
  return [file, convertResultsToVersion5(content, { abstractionsFile: readAbstractionsWithTheirEnrichments(runFolder), checks })];
}

// Every file is converted before the first one is written, so a stop leaves the run folder as it was.
export async function convertStoredEngineRun(runFolder) {
  const results = await convertResultsFile(runFolder);
  const plan = readPlanOfTheFormerForm(runFolder);
  const calls = listCallFiles(runFolder).map(convertCallFile);
  const convertedFiles = [results, plan && [plan[0], convertPlanToVersion2(plan[1])], ...calls].filter(converted => converted !== undefined);
  for (const [file, content] of convertedFiles) writeJsonFile(file, content);
}
