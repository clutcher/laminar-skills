import { Finding } from "../Finding.mjs";
import { RefutationAttempt } from "../RefutationAttempt.mjs";
import { readVerdictByResultIdMap, Verdict, VerdictRuling } from "../Verdict.mjs";
import { StepState } from "../../ask/StageCalls.mjs";
import { SlotName, SlotStage } from "../../checks/Slots.mjs";
import { ResultsStop } from "../ResultsStop.mjs";
import { createFindingsForTheSlot } from "../SlotFindings.mjs";
import { chooseMembersOfTheCombines, createCombinedFinding } from "./Combining.mjs";
import { formatQuotedLines } from "./QuotedLines.mjs";
import { AnswerOutcome, stopOnAnAttemptOutOfForm, stopOnAnswersOutOfForm, stopOnVerdictsOutOfForm } from "./SlotReturns.mjs";
import { listProblemsOfTheVerdicts, sortTheReturnedVerdicts } from "./VerifierRulings.mjs";

const ID_SEPARATOR = ", ";

const isACoveredPath = result => result.outcome !== undefined;

const readNameOfThePlace = ({ reportedAt: { recordId, shownName } }) => recordId ?? shownName;

const formatTargetTextOfTheResults = results => [...new Set(results.map(readNameOfThePlace))].join(ID_SEPARATOR);

const listIds = results => results.map(({ id }) => id);

const listEachOnItsOwn = results => results.map(result => [result]);

const listByRecord = results => [...Map.groupBy(results, readNameOfThePlace).values()];

const splitTheList = (list, slotName) => ({
  findings: createFindingsForTheSlot(list.filter(result => !isACoveredPath(result)), slotName),
  coveredPaths: list.filter(isACoveredPath),
});

function stopOnGroupsThatDoNotHoldEachResultOnce(groups, results, slotName) {
  const groupedIds = Array.isArray(groups) && groups.every(Array.isArray) ? groups.flat() : undefined;
  const holdsEachOnce = groupedIds?.length === results.length && new Set(groupedIds).size === results.length && results.every(({ id }) => groupedIds.includes(id));
  if (!holdsEachOnce) throw new ResultsStop(`the slot ${slotName} groups the ids ${listIds(results).join(ID_SEPARATOR)} into ${JSON.stringify(groups)}; groupResults returns lists that hold each id it was given 1 time`);
}

function createVerdictOfTheAnswer(resultId, { outcome, lines, openQuestion }, loweringVerdict) {
  if (outcome === AnswerOutcome.CLEARED) return new Verdict({ resultId, ruling: VerdictRuling.REJECT, fact: formatQuotedLines(lines), givenBy: SlotName.ANSWER_QUESTIONS });
  // A proof of a lowered finding takes the lowering back, and what the verifier says on the change holds.
  if (outcome === AnswerOutcome.PROVED) return new Verdict({ resultId, ruling: VerdictRuling.KEEP, fact: formatQuotedLines(lines), inChange: loweringVerdict?.inChange, givenBy: SlotName.ANSWER_QUESTIONS });
  if (loweringVerdict === undefined) return undefined;
  return new Verdict({ ...loweringVerdict, whatWouldConfirm: openQuestion?.trim() ? openQuestion : loweringVerdict.whatWouldConfirm, givenBy: SlotName.ANSWER_QUESTIONS });
}

// A proved question says the claim that the check gave for that case, from the refuter on.
const createProvedFinding = question => (question.claimWhenProved === undefined ? question : new Finding({ ...question, claim: question.claimWhenProved }));

// What happens after the judges answered: the answer finder on the questions, the refuter, the verifier, and the answer finder on what the verifier lowered.
export class SecondLook {
  constructor({ runSlots, checkIds, sourcePaths, sourceRootFolder, abstractionsFile, enrichments, runFacts, runFolder, resultsOfTheRun, slotCalls, createNextId, findStandingLines }) {
    this.runSlots = runSlots;
    this.checkIds = checkIds;
    this.sourcePaths = sourcePaths;
    this.sourceRootFolder = sourceRootFolder;
    this.givenToEverySlot = { abstractionsFile, enrichments, runFacts, runFolder, resultsOfTheRun };
    this.slotCalls = slotCalls;
    this.createNextId = createNextId;
    this.findStandingLines = findStandingLines;
    this.refutationAttempts = [];
    this.verdicts = [];
    this.missingLooks = [];
    this.droppedVerdicts = [];
    this.combinedFindings = [];
    this.joinIdByMemberIdMap = new Map();
    this.foundLinesByResultIdMap = new Map();
    this.openQuestionByResultIdMap = new Map();
    this.clearedResultIds = new Set();
    this.verifiedLists = [];
    this.idsRuledByTheVerifier = new Set();
  }

  takeTheResults(standingFindings, coveredPaths) {
    this.askForTheAnswersOnTheQuestions(standingFindings.filter(finding => finding.isAQuestion()));
    const failures = standingFindings.filter(finding => !finding.isAQuestion());
    const provedFindings = standingFindings.filter(finding => finding.isAQuestion() && this.foundLinesByResultIdMap.has(finding.id)).map(createProvedFinding);
    const results = [...failures, ...provedFindings, ...coveredPaths];
    const listByResultIdMap = this.createListByResultIdMap(results);
    this.askTheRefuter(results, listByResultIdMap);
    this.askTheVerifier(results);
    this.askForTheLinesOfTheLoweredFindings(failures, listByResultIdMap);
    // A combine is made last, so a member that the answer finder cleared is out of it.
    this.verifiedLists.forEach(verifiedList => this.combineTheFindings(verifiedList));
    this.recordTheFindingsWithNoVerdict();
  }

  askForTheAnswersOnTheQuestions(questions) {
    this.askTheAnswerFinder(SlotStage.ANSWER_QUESTIONS, questions, new Map());
  }

  // The list of a result is the one that the verifier reads it in, so the refuter and the answer finder see what it sees.
  createListByResultIdMap(results) {
    const slot = this.runSlots.verify;
    if (results.length === 0) return new Map();

    const lists = slot === null ? listByRecord(results) : this.groupTheResults(SlotName.VERIFY, slot, results, this.createInputOfTheVerifier(results), listByRecord);
    return new Map(lists.flatMap(list => list.map(({ id }) => [id, list])));
  }

  askForTheLinesOfTheLoweredFindings(failures, listByResultIdMap) {
    const verdictByResultIdMap = readVerdictByResultIdMap(this.verdicts);
    const isLoweredForAMissingLine = ({ id }) => {
      const verdict = verdictByResultIdMap.get(id);
      return verdict?.ruling === VerdictRuling.LOWER && Boolean(verdict.whatWouldConfirm?.trim());
    };
    const lowered = failures.filter(isLoweredForAMissingLine);
    this.askTheAnswerFinder(SlotStage.ANSWER_LOWERED_FINDINGS, lowered, verdictByResultIdMap, listByResultIdMap);
  }

  askTheAnswerFinder(stage, findings, loweringVerdictByIdMap, listByResultIdMap) {
    const slot = this.runSlots.answerQuestions;
    if (slot === null || findings.length === 0) return;

    const listVerdictsOn = results => results.flatMap(({ id }) => loweringVerdictByIdMap.get(id) ?? []);
    const listTheListsOf = results => {
      const list = [...new Set(results.flatMap(({ id }) => listByResultIdMap.get(id)))];
      const { findings: findingsOfTheList, coveredPaths: coveredPathsOfTheList } = splitTheList(list, SlotName.ANSWER_QUESTIONS);
      return { findingsOfTheList, coveredPathsOfTheList };
    };
    // Only a lowered finding has a list: a question is asked before the lists exist.
    const createInput = results => ({
      findings: createFindingsForTheSlot(results, SlotName.ANSWER_QUESTIONS),
      verdicts: listVerdictsOn(results),
      ...(listByResultIdMap === undefined ? {} : listTheListsOf(results)),
      ...this.givenToEverySlot,
    });
    for (const group of this.groupTheResults(SlotName.ANSWER_QUESTIONS, slot, findings, createInput(findings), listEachOnItsOwn)) {
      const asked = { targetText: formatTargetTextOfTheResults(group), resultIds: listIds(group) };
      const { state, output, leftOutBecause } = this.slotCalls.askTheSlot(SlotName.ANSWER_QUESTIONS, slot, asked, createInput(group), stage);
      this.recordTheResultsLeftOut(listIds(group), SlotName.ANSWER_QUESTIONS, leftOutBecause);
      if (state === StepState.UNANSWERED) this.recordTheMissingLooks(listIds(group), SlotName.ANSWER_QUESTIONS);
      if (state === StepState.ANSWERED) this.takeTheAnswers(group, output, loweringVerdictByIdMap);
    }
  }

  takeTheAnswers(findings, answers, loweringVerdictByIdMap) {
    stopOnAnswersOutOfForm(answers, SlotName.ANSWER_QUESTIONS);
    for (const { id } of findings) {
      const answer = answers.find(({ resultId }) => resultId === id);
      const lines = answer === undefined ? undefined : this.findStandingLines(answer, this.sourceRootFolder, this.givenToEverySlot);
      if (lines === undefined) {
        this.recordTheMissingLooks([id], SlotName.ANSWER_QUESTIONS);
        continue;
      }

      const isOnAQuestion = !loweringVerdictByIdMap.has(id);
      if (answer.outcome === AnswerOutcome.PROVED && isOnAQuestion) this.foundLinesByResultIdMap.set(id, lines);
      if (answer.outcome === AnswerOutcome.OPEN && isOnAQuestion && answer.openQuestion?.trim()) this.openQuestionByResultIdMap.set(id, answer.openQuestion.trim());
      if (answer.outcome === AnswerOutcome.CLEARED) this.clearedResultIds.add(id);
      const verdict = createVerdictOfTheAnswer(id, { ...answer, lines }, loweringVerdictByIdMap.get(id));
      if (verdict !== undefined) this.verdicts.push(verdict);
    }
  }

  askTheRefuter(results, listByResultIdMap) {
    const slot = this.runSlots.refute;
    if (slot === null) return;

    for (const result of results) {
      const given = isACoveredPath(result) ? { coveredPath: result } : { finding: createFindingsForTheSlot([result], SlotName.REFUTE)[0] };
      const list = splitTheList(listByResultIdMap.get(result.id), SlotName.REFUTE);
      const input = { ...given, ...list, foundLines: this.foundLinesByResultIdMap.get(result.id) ?? [], ...this.givenToEverySlot };
      const asked = { targetText: `${result.checkId} ${readNameOfThePlace(result)}`, resultIds: [result.id] };
      const { state, output, leftOutBecause } = this.slotCalls.askTheSlot(SlotName.REFUTE, slot, asked, input);
      this.recordTheResultsLeftOut([result.id], SlotName.REFUTE, leftOutBecause);
      if (state === StepState.NOT_ASKED) continue;

      if (output === undefined) {
        this.recordTheMissingLooks([result.id], SlotName.REFUTE);
        continue;
      }
      stopOnAnAttemptOutOfForm(output, SlotName.REFUTE);
      this.refutationAttempts.push(new RefutationAttempt({ ...output, resultId: result.id }));
    }
  }

  createInputOfTheVerifier(results) {
    const ids = new Set(listIds(results));
    return {
      findings: createFindingsForTheSlot(results.filter(result => !isACoveredPath(result)), SlotName.VERIFY),
      coveredPaths: results.filter(isACoveredPath),
      attempts: this.refutationAttempts.filter(({ resultId }) => ids.has(resultId)),
      foundLinesByResultIdMap: this.foundLinesByResultIdMap,
      ...this.givenToEverySlot,
    };
  }

  listRefutedIds() {
    return this.refutationAttempts.filter(({ isRefuted }) => isRefuted).map(({ resultId }) => resultId);
  }

  askTheVerifier(results) {
    const slot = this.runSlots.verify;
    if (slot === null || results.length === 0) return;

    for (const list of this.groupTheResults(SlotName.VERIFY, slot, results, this.createInputOfTheVerifier(results), listByRecord)) {
      const input = this.createInputOfTheVerifier(list);
      const refutedIds = new Set(input.attempts.filter(({ isRefuted }) => isRefuted).map(({ resultId }) => resultId));
      if (refutedIds.size === 0) continue;

      const listProblemsOfTheOutput = returned => {
        stopOnVerdictsOutOfForm(returned, SlotName.VERIFY);
        return listProblemsOfTheVerdicts(returned, refutedIds);
      };
      const asked = { targetText: formatTargetTextOfTheResults(list), resultIds: listIds(list), listProblemsOfTheOutput };
      this.slotCalls.stopOnAMessageWithoutTheAttempts(SlotName.VERIFY, slot, input);
      const { state, output, leftOutBecause } = this.slotCalls.askTheSlot(SlotName.VERIFY, slot, asked, input);
      this.recordTheResultsLeftOut([...refutedIds], SlotName.VERIFY, leftOutBecause);
      if (state === StepState.UNANSWERED) this.recordTheMissingLooks([...refutedIds], SlotName.VERIFY);
      if (state === StepState.ANSWERED) this.takeTheVerdicts(list, refutedIds, output);
    }
  }

  takeTheVerdicts(list, refutedIds, returned) {
    stopOnVerdictsOutOfForm(returned, SlotName.VERIFY);
    const coveredPathIds = new Set(listIds(list.filter(isACoveredPath)));
    const { verdicts, droppedVerdicts } = sortTheReturnedVerdicts(returned, { refutedIds, coveredPathIds });
    const isACombine = ({ ruling }) => ruling === VerdictRuling.COMBINE;
    this.verdicts.push(...verdicts.filter(verdict => !isACombine(verdict)));
    this.droppedVerdicts.push(...droppedVerdicts);
    verdicts.forEach(({ resultId }) => this.idsRuledByTheVerifier.add(resultId));
    this.verifiedLists.push({ combines: verdicts.filter(isACombine), results: list });
  }

  combineTheFindings({ combines, results }) {
    const failures = results.filter(result => !isACoveredPath(result) && !this.clearedResultIds.has(result.id));
    for (const { verdict, members, reasonNotToHold } of chooseMembersOfTheCombines(combines, { results, failures, checkIds: this.checkIds })) {
      if (reasonNotToHold !== undefined) {
        this.dropTheCombine(verdict, reasonNotToHold);
        continue;
      }

      const combinedFinding = createCombinedFinding({ verdict, members }, { id: this.createNextId(), sourcePaths: this.sourcePaths });
      this.verdicts.push(new Verdict({ ...verdict, memberIds: listIds(members) }));
      this.combinedFindings.push(combinedFinding);
      for (const member of members) this.joinIdByMemberIdMap.set(member.id, combinedFinding.id);
    }
  }

  // A combine that does not hold keeps its finding, as in the code review.
  dropTheCombine(verdict, reason) {
    this.droppedVerdicts.push({ verdict, reason });
    const { resultId, fact, inChange } = verdict;
    this.verdicts.push(new Verdict({ resultId, ruling: VerdictRuling.KEEP, fact, inChange }));
  }

  // A refuted result that no verdict and no combine ruled on stands as it was, and the run says so, also where no slot verifies.
  recordTheFindingsWithNoVerdict() {
    const unansweredIds = new Set(this.missingLooks.filter(({ slot }) => slot === SlotName.VERIFY).map(({ resultId }) => resultId));
    const notVerifiedIds = this.listRefutedIds().filter(id => !this.idsRuledByTheVerifier.has(id) && !this.joinIdByMemberIdMap.has(id) && !unansweredIds.has(id));
    const isNotAsked = this.runSlots.verify === null;
    this.missingLooks.push(...notVerifiedIds.map(resultId => ({ resultId, slot: SlotName.VERIFY, ...(isNotAsked ? { isNotFilled: true } : {}) })));
  }

  groupTheResults(slotName, slot, results, input, listByDefault) {
    if (slot.groupResults === undefined) return listByDefault(results);

    const groups = slot.groupResults(input);
    stopOnGroupsThatDoNotHoldEachResultOnce(groups, results, slotName);
    const resultByIdMap = new Map(results.map(result => [result.id, result]));
    return groups.filter(group => group.length > 0).map(group => group.map(id => resultByIdMap.get(id)));
  }

  recordTheResultsLeftOut(resultIds, slotName, leftOutBecause) {
    if (leftOutBecause === undefined) return;
    this.missingLooks.push(...resultIds.map(resultId => ({ resultId, slot: slotName, leftOutBecause })));
  }

  recordTheMissingLooks(resultIds, slotName) {
    this.missingLooks.push(...resultIds.map(resultId => ({ resultId, slot: slotName })));
  }
}
