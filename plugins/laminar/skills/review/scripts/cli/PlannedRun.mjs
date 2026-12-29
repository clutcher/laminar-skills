import crypto from "node:crypto";
import path from "node:path";
import { ABSTRACTIONS_FILE } from "../abstractions/Abstraction.mjs";
import { readAbstractionsWithTheirEnrichments } from "../run-files/abstractions/AbstractionsWithTheirEnrichments.mjs";
import { AbstractionsFile } from "../abstractions/file/AbstractionsFile.mjs";
import { EnclosingChains } from "../abstractions/EnclosingChains.mjs";
import { findAnswer } from "../ask/AnswerFolder.mjs";
import { estimateStageCosts } from "../ask/CostPlan.mjs";
import { listNarrowingsWhosePrefixMatchesNothing, readScopeNarrowings } from "../ask/ProjectNarrowings.mjs";
import { GivenFiles } from "../ask/GivenFiles.mjs";
import { addThePreparation, countCallsOfThePreparation, createCallsOfThePreparation, isAStageOfThePreparation, listStagesOfThePreparation } from "../ask/Preparation.mjs";
import { createSendings } from "../ask/Sendings.mjs";
import { addAgentsToTheRunSlots, addQuestionAgents, SHIPPED_CHECKS_FOLDER } from "../ask/QuestionAgents.mjs";
import { SlotCalls } from "../results/SlotCalls.mjs";
import { collectHashesOfTheScreensDoneWithout, countCallsByStage, createCallsOfTheStage, matchChecksToAbstractions } from "../ask/StageCalls.mjs";
import { isNamedBy, listStagesOfTheCheck, readChecksOfTheFolder, readEnrichmentDeclarationsOfTheFolder, readRunSlotsOfTheFolder } from "../checks/CheckFolder.mjs";
import { EMPTY_SLOTS_OF_THE_RUN, readSlotNameOfTheStage, SECOND_LOOK_SLOT_NAMES, SLOT_NAMES_OF_A_FAILURE, SlotName, SlotStage } from "../checks/Slots.mjs";
import { decideTheRun } from "../results/CheckResults.mjs";
import { findStandingLines } from "../review/findings/lines/QuoteChecking.mjs";
import { readRunFactsIfPresent } from "../run-files/RunFactsFile.mjs";
import { readSourceTextByPathMap } from "../run-files/sources/SourceTexts.mjs";
import { chooseAskedChecks, chooseChecksOfTheList } from "./AskedChecks.mjs";
import { RunStop } from "./RunStop.mjs";
import { createCallsOfTheStepAlone, findStageOfTheStep, listPairsThatAskTheStep, saveFrozenAnswers, stopOnAStepThatReadsThePreparation } from "./StepAlone.mjs";

const STAGES_AFTER_THE_QUESTIONS = Object.freeze([
  SlotName.SEARCH,
  SlotName.DECIDE_BY_MODEL,
  SlotStage.ANSWER_QUESTIONS,
  SlotName.REFUTE,
  SlotName.VERIFY,
  SlotStage.ANSWER_LOWERED_FINDINGS,
  SlotName.OWN_SECTION,
]);

const SLOTS_ASKED_ONCE = Object.freeze([SlotName.OWN_SECTION]);

const MAXIMUM_SHOWN_IDS = 30;

const findNoAnswer = () => undefined;

const writesWithAFunction = ({ steps }) => Object.values(steps).some(({ writeMessage, writeFile }) => writeMessage !== undefined || writeFile !== undefined);

const takesASecondLook = ({ check }) => check.takesNoSecondLook !== true;

const convertFunctionToText = (key, value) => (typeof value === "function" ? String(value) : value);

function stopOnAnUnknownCheckId(checkIds, checks, checksFolder) {
  const unknownCheckIds = checkIds.filter(checkId => !checks.some(check => isNamedBy(check, checkId)));
  if (unknownCheckIds.length === 0) return;
  throw new RunStop(`the checks folder ${checksFolder} holds no check ${unknownCheckIds.join(", ")}; its checks are ${checks.map(check => check.id).join(", ")}`);
}

const listOuterIds = abstractionsFile => {
  const indexedFile = new AbstractionsFile(abstractionsFile);
  const outermost = indexedFile.listAbstractionsAndDecisions().filter(({ enclosingAbstractionId }) => enclosingAbstractionId === undefined);
  return outermost.flatMap(({ id }) => [id, ...indexedFile.listInnerAbstractionsAndDecisions(id).map(inner => inner.id)]);
};

function stopOnAnUnknownPart(idPrefixes, abstractionsFile, runFolder) {
  const abstractions = new AbstractionsFile(abstractionsFile).listAbstractionsAndDecisions();
  const enclosingChains = new EnclosingChains(abstractions);
  const unknownPrefixes = idPrefixes.filter(prefix => !abstractions.some(({ id }) => enclosingChains.isUnderPrefix(id, prefix)));
  if (unknownPrefixes.length === 0) return;
  throw new RunStop(`the run holds no abstraction under ${unknownPrefixes.join(", ")}; ${path.join(runFolder, ABSTRACTIONS_FILE)} holds every id, and its outer ids are ${listOuterIds(abstractionsFile).slice(0, MAXIMUM_SHOWN_IDS).join(", ")}`);
}

function stopOnAnUnknownStep({ checkId, stepName }, checks) {
  const { steps } = checks.find(check => check.id === checkId);
  if (Object.hasOwn(steps, stepName)) return;
  throw new RunStop(`the check ${checkId} has no step ${stepName}; its steps are ${Object.keys(steps).join(", ")}`);
}

const emptyTheSlots = check => Object.freeze({ ...check, ...Object.fromEntries(SLOT_NAMES_OF_A_FAILURE.map(slotName => [slotName, null])) });

async function matchTheChosenPairs(runFolder, { projectRoot, checksFolder = SHIPPED_CHECKS_FOLDER, sessionAgentsFolder, filter, only }) {
  const enrichmentDeclarations = await readEnrichmentDeclarationsOfTheFolder(checksFolder);
  const abstractionsFile = readAbstractionsWithTheirEnrichments(runFolder, enrichmentDeclarations);
  const runFacts = readRunFactsIfPresent(runFolder);
  const askedChecks = chooseAskedChecks(checksFolder, runFacts);
  const listedChecks = chooseChecksOfTheList(await readChecksOfTheFolder(checksFolder), askedChecks, checksFolder);
  const checksOfTheFolder = addQuestionAgents(listedChecks, checksFolder, sessionAgentsFolder);
  const checks = only === undefined ? checksOfTheFolder : checksOfTheFolder.map(emptyTheSlots);
  const slotsOfTheFolder = askedChecks.asksTheSlotsOfTheRun ? await readRunSlotsOfTheFolder(checksFolder) : EMPTY_SLOTS_OF_THE_RUN;
  const runSlots = only === undefined ? addAgentsToTheRunSlots(slotsOfTheFolder, checksFolder, sessionAgentsFolder) : EMPTY_SLOTS_OF_THE_RUN;
  stopOnAnUnknownCheckId(filter.checkIds, checks, checksFolder);
  stopOnAnUnknownPart(filter.idPrefixes, abstractionsFile, runFolder);
  if (only !== undefined) stopOnAnUnknownStep(only, checks);

  const narrowings = readScopeNarrowings(projectRoot, abstractionsFile.sources[0]?.path ?? "", checks);
  const givenFiles = new GivenFiles(runFolder);
  const matched = matchChecksToAbstractions(abstractionsFile, checks, narrowings, filter, readSourceTextByPathMap(runFolder, abstractionsFile), givenFiles, runFacts);
  const { unsent, narrowedRecords } = matched;
  const pairs = only === undefined ? matched.pairs : preparePairsOfTheStepAlone(runFolder, matched.pairs, only, slotsOfTheFolder.prepare);
  const narrowingsThatMatchNothing = listNarrowingsWhosePrefixMatchesNothing(narrowings, new AbstractionsFile(abstractionsFile).listAbstractionsAndDecisions());
  const isOfTheShippedChecks = checksFolder === SHIPPED_CHECKS_FOLDER;
  return { abstractionsFile, enrichmentDeclarations, checks, runSlots, pairs, unsent, narrowedRecords, narrowingsThatMatchNothing, isOfTheShippedChecks, givenFiles, runFacts };
}

// A step alone runs no preparation, so a step that looks for what the preparation makes has no answer.
function preparePairsOfTheStepAlone(runFolder, pairs, only, preparation) {
  const pairsWithNoPreparedOne = addThePreparation(pairs, preparation, findNoAnswer);
  stopOnAStepThatReadsThePreparation(pairsWithNoPreparedOne, only, callHash => findAnswer(runFolder, callHash));
  return pairsWithNoPreparedOne;
}

export async function freezeAnswersOfTheEarlierSteps(runFolder, choices, answersFile) {
  const { pairs } = await matchTheChosenPairs(runFolder, choices);
  saveFrozenAnswers(runFolder, pairs, choices.only, answersFile);
}

// Each stage reads the answers of all stages before it, and a saved answer never changes, so 1 command reads each file 1 time. An answer that is not there yet is looked for again.
function createReaderOfTheAnswers(runFolder) {
  const answerByHashMap = new Map();
  return callHash => {
    if (!answerByHashMap.has(callHash)) {
      const answer = findAnswer(runFolder, callHash);
      if (answer === undefined) return undefined;
      answerByHashMap.set(callHash, answer);
    }
    return answerByHashMap.get(callHash);
  };
}

export class PlannedRun {
  static async readFromTheChoices(runFolder, choices) {
    return new PlannedRun(runFolder, choices.only, await matchTheChosenPairs(runFolder, choices));
  }

  constructor(runFolder, only, { abstractionsFile, enrichmentDeclarations, checks, runSlots, pairs, unsent, narrowedRecords, narrowingsThatMatchNothing, isOfTheShippedChecks, givenFiles, runFacts }) {
    this.isOfTheShippedChecks = isOfTheShippedChecks;
    this.enrichmentDeclarations = enrichmentDeclarations;
    this.narrowedRecords = narrowedRecords;
    this.givenFiles = givenFiles;
    this.runFacts = runFacts;
    this.sourceRootFolder = path.resolve(runFolder, abstractionsFile.sourceRoot);
    this.findAnswerByHash = createReaderOfTheAnswers(runFolder);
    this.only = only;
    this.abstractionsFile = abstractionsFile;
    this.checks = checks;
    this.runSlots = runSlots;
    this.pairs = only === undefined ? pairs : listPairsThatAskTheStep(pairs, only, this.findAnswerByHash);
    this.unsent = unsent;
    this.narrowingsThatMatchNothing = narrowingsThatMatchNothing;
  }

  listStages() {
    if (this.pairs.length === 0) return [];
    if (this.only !== undefined) return [findStageOfTheStep(this.pairs[0].check, this.only)];

    const stageCount = Math.max(...this.pairs.map(pair => listStagesOfTheCheck(pair.check).length));
    const questionStages = Array.from({ length: stageCount }, (_, index) => index + 1);
    const isFilled = slotName => this.listFilledSlots(slotName).length > 0;
    return [...listStagesOfThePreparation(this.runSlots.prepare), ...questionStages, ...STAGES_AFTER_THE_QUESTIONS.filter(stage => isFilled(readSlotNameOfTheStage(stage)))];
  }

  listStagesAfter(stage) {
    const stages = this.listStages();
    return stages.slice(stages.indexOf(stage) + 1);
  }

  listFilledSlots(slotName, pairs = this.pairs) {
    const slots = SLOT_NAMES_OF_A_FAILURE.includes(slotName) ? pairs.map(pair => pair.check[slotName]) : [this.runSlots[slotName]];
    return slots.filter(slot => slot !== null);
  }

  createCalls(stage) {
    if (this.only !== undefined) return createCallsOfTheStepAlone(this.pairs, this.only, this.findAnswerByHash);
    if (STAGES_AFTER_THE_QUESTIONS.includes(stage)) return decideTheRun({ ...this, findStandingLines }, this.abstractionsFile, this.findAnswerByHash).slotCalls.listCallsOfTheStage(stage);

    if (isAStageOfThePreparation(stage)) return createCallsOfThePreparation(this.runSlots.prepare, this.pairs[0].source, this.findAnswerByHash, stage);
    return createCallsOfTheStage(this.listPreparedPairs(), this.findAnswerByHash, stage);
  }

  createCallsWithNoAnswer(stage) {
    const calls = this.createCalls(stage).filter(call => this.findAnswerByHash(call.callHash) === undefined);
    const hashesDoneWithout = calls.length > 0 && this.only === undefined ? collectHashesOfTheScreensDoneWithout(this.listPreparedPairs(), this.findAnswerByHash) : new Set();
    return calls.filter(({ callHash }) => !hashesDoneWithout.has(callHash));
  }

  listPreparedPairs() {
    return addThePreparation(this.pairs, this.runSlots.prepare, this.findAnswerByHash);
  }

  estimateCosts() {
    if (this.only === undefined) return estimateStageCosts(this.countTheMostCallsByStage());

    return estimateStageCosts(this.listStages().map(stage => {
      const calls = this.createCalls(stage);
      return { stage, callCountByModelMap: { [calls[0].model]: createSendings(calls).length } };
    }));
  }

  countTheMostCallsByStage(pairs = this.listPreparedPairs()) {
    const { prepare } = this.runSlots;
    const callsOfTheQuestions = countCallsByStage(pairs);
    const stagesOfThePreparation = listStagesOfThePreparation(prepare);
    const countsOfThePreparation = prepare === null ? [] : countCallsOfThePreparation(prepare);
    return this.listStages().map(stage => {
      if (isAStageOfThePreparation(stage)) return { stage, callCountByModelMap: countsOfThePreparation[stagesOfThePreparation.indexOf(stage)] };
      if (Number.isInteger(stage)) return callsOfTheQuestions.find(counted => counted.stage === stage) ?? { stage, callCountByModelMap: {} };
      return { stage, callCountByModelMap: this.countTheMostCallsOfTheSlot(stage, pairs) };
    });
  }

  countTheMostCallsOfTheSlot(stage, pairs) {
    const slotName = readSlotNameOfTheStage(stage);
    if (pairs.length === 0) return {};

    const filledSlots = this.listFilledSlots(slotName, pairs);
    if (SLOT_NAMES_OF_A_FAILURE.includes(slotName)) return Object.fromEntries([...Map.groupBy(filledSlots, slot => slot.model)].map(([model, slots]) => [model, slots.length]));
    if (SLOTS_ASKED_ONCE.includes(slotName)) return { [filledSlots[0].model]: 1 };
    const askedPairs = SECOND_LOOK_SLOT_NAMES.includes(slotName) ? pairs.filter(takesASecondLook) : pairs;
    return { [filledSlots[0].model]: askedPairs.length };
  }

  // What a function writes may change with no change of its text, as with a helper that a check imports, so the calls themselves are hashed.
  // The shipped checks change only with the plugin, and the plan of a run goes on after an update that changes no check and no question.
  listHashesOfTheFirstCallsThatFunctionsWrite() {
    if (this.isOfTheShippedChecks || this.only !== undefined || this.pairs.length === 0) return undefined;

    const { prepare } = this.runSlots;
    const isThePreparationWritten = prepare !== null && writesWithAFunction(prepare);
    const writtenPairs = this.pairs.filter(pair => writesWithAFunction(pair.check));
    if (!isThePreparationWritten && writtenPairs.length === 0) return undefined;
    const callsOfThePreparation = isThePreparationWritten ? createCallsOfThePreparation(prepare, this.pairs[0].source, findNoAnswer, listStagesOfThePreparation(prepare)[0]) : [];
    const callsOfTheChecks = createCallsOfTheStage(addThePreparation(writtenPairs, prepare, findNoAnswer), findNoAnswer, 1);
    return [...callsOfThePreparation, ...callsOfTheChecks].map(call => call.callHash);
  }

  // The plan is made before any answer, so it cannot know how many findings and covered paths the second look gets.
  listPairsThatTakeASecondLook() {
    return this.pairs.filter(takesASecondLook);
  }

  hasASecondLook() {
    return this.only === undefined && this.listPairsThatTakeASecondLook().length > 0 && SECOND_LOOK_SLOT_NAMES.some(slotName => this.listFilledSlots(slotName).length > 0);
  }

  createPlanHash() {
    const planned = {
      abstractionsFile: this.abstractionsFile,
      pairs: this.pairs.map(pair => [pair.check.id, pair.target.ids]),
      steps: [...new Set(this.pairs.map(pair => pair.check))].map(check => check.steps),
      slots: [this.runSlots, ...new Set(this.pairs.map(pair => pair.check))].map(({ prepare, search, decideByModel, refute, verify, ownSection }) => [prepare, search, decideByModel, refute, verify, ownSection]),
      callsOfTheStepAlone: this.only === undefined ? [] : this.createCalls().map(call => call.callHash),
      firstCallsThatFunctionsWrite: this.listHashesOfTheFirstCallsThatFunctionsWrite(),
      ...(this.runFacts === undefined ? {} : { runFacts: this.runFacts }),
      ...(this.runSlots.answerQuestions ? { answerQuestions: this.runSlots.answerQuestions } : {}),
    };
    return crypto.createHash("sha256").update(JSON.stringify(planned, convertFunctionToText)).digest("hex");
  }
}
