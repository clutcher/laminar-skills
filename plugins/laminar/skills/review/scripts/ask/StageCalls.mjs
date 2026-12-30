import { isGivenAsContext, isListedByATemplate, isMentionedInPassing, isNamedByAnId, isNamedByAStandard, isNamedInCode } from "../abstractions/Abstraction.mjs";
import { isARemoval } from "../abstractions/AbstractionChange.mjs";
import { AbstractionsFile } from "../abstractions/file/AbstractionsFile.mjs";
import { TargetAbstractionIds, createKeyOfTheQuestion } from "../abstractions/TargetAbstractionIds.mjs";
import { NotCheckedCause, NotCheckedReason } from "../checks/check-result/NotCheckedReason.mjs";
import { EnclosingChains } from "../abstractions/EnclosingChains.mjs";
import { isNamedBy, listStagesOfTheCheck } from "../checks/CheckFolder.mjs";
import { createGiven, createGivenOfThePair } from "./Given.mjs";
import { FilesBesideTheMessage } from "./GivenFiles.mjs";
import { parseAsk } from "../checks/QuestionId.mjs";
import { ABOUT_EACH_INNER_PART, CHOSEN_NUMBERS_FIELD, findKeyThatReadsTheFieldsOf1Record, isAskedOfTheScale, listSeenAnswersOfNumbers, listStepNamesBefore, parseSeenAnswer, SHOWN_LINES_BY_STEP_KEY_MAP } from "../checks/StepForm.mjs";
import { holdsWhatTheCheckNeeds, listAbstractionFields, stopOnAFileWithoutItsEnrichments } from "./AbstractionFields.mjs";
import { createFieldsWithTheDecider, createFieldsWithTheDeciderOfTheSource, removeTheArticle } from "./DeciderFields.mjs";
import { addWhereItMayBeKept } from "./KeeperFields.mjs";
import { formatMessage } from "./MessageText.mjs";
import { createBatchKey } from "./Sendings.mjs";
import { createFieldsOfEachInnerPart, createFieldsWithThePlacementByIdMap } from "./PlacementFields.mjs";
import { findNarrowingThatLeavesOutTheAbstraction } from "./ProjectNarrowings.mjs";
import { formatTargetText, QuestionCall } from "./QuestionCall.mjs";
import { addWhatIsSaidOfTheCalled } from "./RelationFields.mjs";
import { TextsOnTheSides } from "./TextsOnTheSides.mjs";

export const NO_FILTER = Object.freeze({ checkIds: [], idPrefixes: [] });

export const StepState = Object.freeze({
  ANSWERED: "answered",
  NOT_ASKED: "not asked",
  UNANSWERED: "unanswered",
  ASKED_WITHOUT_AN_ANSWER: "asked without an answer",
});

const leavesOutTheMention = ({ leavesOutAPassingMention, needsOfAPassingMention }, fields) =>
  leavesOutAPassingMention === true && (needsOfAPassingMention === undefined || !holdsWhatTheCheckNeeds(fields, { needs: needsOfAPassingMention }));

const createReasonOfTheNarrowing = ({ line, conventionsFile }) =>
  new NotCheckedReason({ cause: NotCheckedCause.NARROWED_BY_THE_PROJECT, narrowedAt: { text: line, place: { source: conventionsFile } } });

export function findCauseBeforeTheNarrowing(abstraction, { indexedFile }) {
  if (isARemoval(indexedFile.findChange(abstraction.id))) return NotCheckedCause.REMOVED;
  if (isGivenAsContext(abstraction)) return NotCheckedCause.GIVEN_AS_CONTEXT;
  return undefined;
}

function findCauseAfterTheNarrowing(abstraction, fields, check, { enclosingChains, areChecksNamed }) {
  if (isMentionedInPassing(abstraction) && leavesOutTheMention(check, fields)) return NotCheckedCause.MENTIONED_IN_PASSING;
  if (check.leavesOutAListOfATemplate && isListedByATemplate(abstraction)) return NotCheckedCause.LISTED_BY_A_TEMPLATE;
  if (check.leavesOutANameOfAStandard && isNamedByAStandard(abstraction)) return NotCheckedCause.NAMED_BY_A_STANDARD;
  if (check.leavesOutAnId && isNamedByAnId(abstraction)) return NotCheckedCause.NAMED_BY_AN_ID;
  if (check.leavesOutANameInCode && !areChecksNamed && isNamedInCode(abstraction)) return NotCheckedCause.NAMED_IN_CODE;
  if (check.wholeOnly && fields.partial) return NotCheckedCause.STATED_ONLY_IN_PART;
  if (check.outermostNamesOnly && !enclosingChains.isAnOutermostName(abstraction.id)) return NotCheckedCause.NOT_AN_OUTERMOST_NAME;
  if (!holdsWhatTheCheckNeeds(fields, check)) return NotCheckedCause.LESS_THAN_THE_CHECK_NEEDS;
  return undefined;
}

function findReasonNotToAsk(abstraction, fields, check, choices) {
  const causeBeforeTheNarrowing = check.asksAboutContextAndRemovals === true ? undefined : findCauseBeforeTheNarrowing(abstraction, choices);
  if (causeBeforeTheNarrowing !== undefined) return new NotCheckedReason({ cause: causeBeforeTheNarrowing });

  const narrowing = findNarrowingThatLeavesOutTheAbstraction(abstraction, check.id, choices.narrowings, choices.enclosingChains);
  if (narrowing !== undefined) return createReasonOfTheNarrowing(narrowing);

  const causeAfterTheNarrowing = findCauseAfterTheNarrowing(abstraction, fields, check, choices);
  return causeAfterTheNarrowing === undefined ? undefined : new NotCheckedReason({ cause: causeAfterTheNarrowing });
}

function matchTheAbstraction(abstraction, fields, check, choices) {
  const notCheckedReason = findReasonNotToAsk(abstraction, fields, check, choices);
  return notCheckedReason === undefined ? { judgedIds: [abstraction.id] } : { notCheckedReason };
}

// The fields of 1 record stand only on a pair whose target has 1 id.
const createPair = (check, target, judgedIds, { fieldsByIdMap, fieldsOfTheSource, textsOnTheSides, source }, pairOfTheCheckByIdMap) => ({
  check,
  target,
  judgedIds,
  fields: target.ids.length === 1 ? fieldsByIdMap.get(target.ids[0]) : undefined,
  fieldsOfTheSource,
  textsOnTheSides,
  source,
  pairOfTheCheckByIdMap,
});

function createFieldsByIdMap(abstractionsFile, fileWithTheSources) {
  const abstractions = new AbstractionsFile(abstractionsFile).listAbstractionsAndDecisions();
  const fieldsByIdMap = new Map(abstractions.map(abstraction => [abstraction.id, listAbstractionFields(fileWithTheSources, abstraction.id)]));
  const fieldsOfTheSource = [...fieldsByIdMap.values()];
  const completedFieldsByIdMap = new Map([...fieldsByIdMap].map(([id, fields]) => [
    id,
    { ...createFieldsWithTheDeciderOfTheSource(fields, fieldsOfTheSource), calls: addWhatIsSaidOfTheCalled(fields.calls, fieldsByIdMap) },
  ]));
  // The questions on kept data were measured with their texts ordered by their lines, not by their positions inside a line.
  return addWhereItMayBeKept(createFieldsWithThePlacementByIdMap(abstractionsFile, completedFieldsByIdMap), abstractionsFile);
}

export const formatPairKey = target => (target.ids.length === 1 ? target.ids[0] : createKeyOfTheQuestion(target));

function listTargetsOfTheCheck({ check, choices }, enrichments) {
  const listKey = check.declarationKey.createInnerKey("listTargets");
  const targets = listKey.callTheFunction(() => check.listTargets(choices.indexedFile, enrichments, { runFacts: choices.runFacts }));
  if (!Array.isArray(targets)) throw listKey.createStop("returns no list of targets");

  const listedKeys = new Set();
  return targets.map(target => {
    const ids = target?.ids;
    const areIds = Array.isArray(ids) && ids.length > 0 && new Set(ids).size === ids.length && ids.every(id => choices.indexedFile.findAbstractionOrDecision(id) !== undefined);
    if (!areIds) throw listKey.createStop(`returns the target ${JSON.stringify(target)}; a target holds 1 or more different ids of the abstractions file in "ids"`);
    const checkTarget = new TargetAbstractionIds(ids, target.aboutId);
    const questionKey = createKeyOfTheQuestion(checkTarget);
    if (listedKeys.has(questionKey)) throw listKey.createStop(`returns the target of ${ids.join(", ")} 2 times`);
    listedKeys.add(questionKey);
    return checkTarget;
  });
}

function stopOnAKeyThatReadsTheFieldsOf1Record(check, { ids }) {
  if (ids.length === 1) return;
  for (const [stepName, step] of Object.entries(check.steps)) {
    const keyName = findKeyThatReadsTheFieldsOf1Record(step);
    if (keyName !== undefined) {
      throw createStepKey(check, stepName, keyName).createStop(`reads the fields of 1 record, and the target ${ids.join(", ")} has several ids; a step of such a target writes its message with "writeMessage" and reads "given"`);
    }
  }
}

// A check may ask also about context and removals. For every other check a target is left out as context only where every record is context only, and for another reason only where 1 reason holds for every other record.
function matchTheTarget({ check, choices }, target, fieldsByIdMap) {
  const isJudgeable = abstraction => check.asksAboutContextAndRemovals === true || !isGivenAsContext(abstraction);
  const judgeable = choices.indexedFile.listAbstractionsAndDecisionsOfTheIds(target.ids).filter(isJudgeable);
  if (judgeable.length === 0) return { notCheckedReason: new NotCheckedReason({ cause: NotCheckedCause.GIVEN_AS_CONTEXT }) };

  const checkWithoutNeeds = { ...check, needs: check.needs ?? {} };
  const reasons = judgeable.map(abstraction => findReasonNotToAsk(abstraction, fieldsByIdMap.get(abstraction.id), checkWithoutNeeds, choices));
  const judgedIds = judgeable.filter((abstraction, index) => reasons[index] === undefined).map(({ id }) => id);
  return judgedIds.length > 0 ? { judgedIds } : createReasonsOfTheLeftOutTarget(reasons);
}

// The result of a target holds 1 reason, so the reasons that differ stand beside it for who explains why the whole check is left out.
function createReasonsOfTheLeftOutTarget(reasons) {
  const reasonByCauseMap = new Map(reasons.map(reason => [reason.cause, reason]));
  const [notCheckedReason] = reasons;
  return reasonByCauseMap.size === 1 ? { notCheckedReason } : { notCheckedReason, differingReasons: [...reasonByCauseMap.values()] };
}

function listNarrowedRecords({ check, choices }) {
  return choices.indexedFile.listAbstractionsAndDecisions()
    .filter(abstraction => findNarrowingThatLeavesOutTheAbstraction(abstraction, check.id, choices.narrowings, choices.enclosingChains) !== undefined)
    .map(({ id }) => ({ checkId: check.id, recordId: id }));
}

export function matchChecksToAbstractions(abstractionsFile, checks, narrowings, filter = NO_FILTER, sourceTextByPathMap = new Map(), givenFiles = undefined, runFacts = undefined) {
  stopOnAFileWithoutItsEnrichments(abstractionsFile);
  const indexedFile = new AbstractionsFile(abstractionsFile);
  const enclosingChains = new EnclosingChains(indexedFile.listAbstractionsAndDecisions());
  const fileWithTheSources = { ...abstractionsFile, sourceTextByPathMap };
  const fieldsByIdMap = createFieldsByIdMap(abstractionsFile, fileWithTheSources);
  // Every pair shares the 1 list, because a list for each pair does not fit into memory in a large run.
  const fieldsOfTheSource = [...fieldsByIdMap.values()];
  const textsOnTheSides = new TextsOnTheSides(fileWithTheSources);
  const chosenChecks = checks.filter(check => filter.checkIds.length === 0 || filter.checkIds.some(given => isNamedBy(check, given)));
  const isUnderTheFilter = id => filter.idPrefixes.length === 0 || filter.idPrefixes.some(prefix => enclosingChains.isUnderPrefix(id, prefix));
  const chosenTargets = indexedFile.listAbstractionsAndDecisions().filter(({ id }) => isUnderTheFilter(id)).map(({ id }) => new TargetAbstractionIds([id]));
  const enrichments = abstractionsFile.enrichments;
  const source = { indexedFile, enrichments, isThePreparationComplete: true, owedEnrichmentNames: [], givenFiles, runFacts };

  const choices = { indexedFile, narrowings, enclosingChains, areChecksNamed: filter.checkIds.length > 0, runFacts };

  const pairs = [];
  const unsent = [];
  // A check that lists its targets may leave a narrowed record out of all of them, so no unsent pair names it.
  const narrowedRecords = chosenChecks.filter(check => check.listTargets !== undefined).flatMap(check => listNarrowedRecords({ check, choices }));
  for (const check of chosenChecks) {
    const pairOfTheCheckByIdMap = new Map();
    const targets = check.listTargets === undefined
      ? chosenTargets
      : listTargetsOfTheCheck({ check, choices }, enrichments).filter(({ ids }) => ids.some(isUnderTheFilter));
    for (const target of targets) {
      stopOnAKeyThatReadsTheFieldsOf1Record(check, target);
      const [id] = target.ids;
      const { judgedIds, notCheckedReason, differingReasons } = check.listTargets === undefined
        ? matchTheAbstraction(indexedFile.findAbstractionOrDecision(id), fieldsByIdMap.get(id), check, choices)
        : matchTheTarget({ check, choices }, target, fieldsByIdMap);
      if (notCheckedReason === undefined) pairOfTheCheckByIdMap.set(formatPairKey(target), createPair(check, target, judgedIds, { fieldsByIdMap, fieldsOfTheSource, textsOnTheSides, source }, pairOfTheCheckByIdMap));
      else unsent.push({ checkId: check.id, target, notCheckedReason, ...(differingReasons === undefined ? {} : { differingReasons }) });
    }
    pairs.push(...pairOfTheCheckByIdMap.values());
  }
  return { pairs, unsent, narrowedRecords };
}

const createStepKey = (check, stepName, keyName) => check.declarationKey.createInnerKey("steps").createInnerKey(stepName).createInnerKey(keyName);

function stopOnUnknownNumbers(numbers, lines, lineWord, key, abstractionId) {
  if (Array.isArray(numbers) && numbers.every(given => lines.some(({ number }) => number === given))) return;
  throw key.createStop(`returns ${JSON.stringify(numbers)} for ${abstractionId}; it returns a list of numbers of the ${lines.length} ${lineWord}`);
}

function stopOnNoShownNumber(shownNumbers, lineWord, shownKey, abstractionId) {
  if (shownNumbers.length === 0) throw shownKey.createStop(`returns no number for ${abstractionId}; it returns 1 or more numbers of the ${lineWord}`);
}

function chooseShownLines(check, stepName, fields, answers) {
  const shownLinesByFieldNameMap = {};
  for (const [shownKeyName, { fieldName, lineWord }] of Object.entries(SHOWN_LINES_BY_STEP_KEY_MAP)) {
    const chooseShownNumbers = check.steps[stepName][shownKeyName];
    if (chooseShownNumbers === undefined) continue;

    const lines = fields[fieldName];
    const shownKey = createStepKey(check, stepName, shownKeyName);
    const shownNumbers = shownKey.callTheFunction(() => chooseShownNumbers(answers));
    stopOnUnknownNumbers(shownNumbers, lines, lineWord, shownKey, fields.abstractionId);
    stopOnNoShownNumber(shownNumbers, lineWord, shownKey, fields.abstractionId);
    shownLinesByFieldNameMap[fieldName] = lines.filter(({ number }) => shownNumbers.includes(number));
  }
  return shownLinesByFieldNameMap;
}

function listChosenNumbers(check, stepName, fields, answers) {
  const { chosenNumbers } = check.steps[stepName];
  if (chosenNumbers === undefined) return undefined;

  const lines = fields[chosenNumbers.of];
  const chosenKey = createStepKey(check, stepName, CHOSEN_NUMBERS_FIELD);
  const numbers = chosenKey.callTheFunction(() => chosenNumbers.choose(answers));
  stopOnUnknownNumbers(numbers, lines, chosenNumbers.of, chosenKey, fields.abstractionId);
  return lines.filter(({ number }) => numbers.includes(number)).map(({ number }) => ({ number }));
}

function addTheDeciderOfAnAnswer({ elseFromAnAnswer }, fields, answers, fieldsOfTheSource) {
  if (elseFromAnAnswer?.decider === undefined || fields.decider !== undefined) return fields;

  const { stepName, answerField } = parseSeenAnswer(elseFromAnAnswer.decider);
  const deciderOfTheAnswer = answers[stepName]?.[answerField];
  return createFieldsWithTheDecider(fields, deciderOfTheAnswer === undefined ? undefined : removeTheArticle(deciderOfTheAnswer), fieldsOfTheSource);
}

function createShownFields({ check, fieldsOfTheSource, textsOnTheSides }, stepName, fields, answers) {
  if (fields === undefined) return undefined;

  const step = check.steps[stepName];
  const fieldsToShow = step.fieldsToShow === undefined ? fields : createStepKey(check, stepName, "fieldsToShow").callTheFunction(() => step.fieldsToShow(answers, fields));
  const shownFields = { ...addTheDeciderOfAnAnswer(step, fieldsToShow, answers, fieldsOfTheSource), ...chooseShownLines(check, stepName, fieldsToShow, answers) };
  return {
    ...shownFields,
    ...(step.sees?.includes("textsOnTheSides") ? { textsOnTheSides: textsOnTheSides.listTextsOfTheCalls(shownFields) } : {}),
    [CHOSEN_NUMBERS_FIELD]: listChosenNumbers(check, stepName, fieldsToShow, answers),
    ...createNumbersOfTheSeenAnswers(step, answers, check.steps),
  };
}

function createNumbersOfTheSeenAnswers(step, answers, steps) {
  return Object.fromEntries(listSeenAnswersOfNumbers(step, steps).map(seen => {
    const { stepName, answerField } = parseSeenAnswer(seen);
    return [seen, answers[stepName][answerField].map(number => ({ number }))];
  }));
}

// What a function reads before the preparation gave it means nothing, so its call waits, also where the function failed on it.
function readWithTheGiven(given, read) {
  try {
    const value = read();
    return given.enrichments.hasMissedOneThatThePreparationOwes() ? undefined : value;
  } catch (error) {
    if (given.enrichments.hasMissedOneThatThePreparationOwes()) return undefined;
    throw error;
  }
}

function writeTheGivenFile(pair, stepName, fields, answers, given) {
  const { writeFile } = pair.check.steps[stepName];
  if (writeFile === undefined) return undefined;

  const fileKey = createStepKey(pair.check, stepName, "writeFile");
  const text = readWithTheGiven(given, () => fileKey.callTheFunction(() => writeFile(fields, answers, given)));
  if (text === undefined) return undefined;
  if (typeof text !== "string") throw fileKey.createStop("returns no text of a file");
  if (pair.source.givenFiles === undefined) throw fileKey.createStop("writes a file, and there is no run folder to write it into");
  return { text, filePath: pair.source.givenFiles.writeTheText(text) };
}

// The path of each file is the hash of its text, so a changed file beside the message changes the text that names it, and with it the call.
function writeTheMessage(pair, stepName, fields, answers, given) {
  const filesBeside = new FilesBesideTheMessage(pair.source.givenFiles);
  const givenWithTheWriter = { ...given, writeFileBeside: text => filesBeside.writeFileBeside(text) };
  const givenFile = writeTheGivenFile(pair, stepName, fields, answers, givenWithTheWriter);
  const message = writeTheMessageWithItsFile(pair, stepName, fields, answers, { ...givenWithTheWriter, filePath: givenFile?.filePath });
  if (message === undefined) return undefined;

  const unnamedFile = filesBeside.findFileThatNothingNames([message, givenFile?.text ?? ""]);
  if (unnamedFile !== undefined) throw createStepKey(pair.check, stepName, "writeMessage").createStop(`leaves out the file ${unnamedFile}, which the step wrote beside the message; the message or a file of the step names it`);
  return message;
}

function writeTheMessageWithItsFile(pair, stepName, fields, answers, givenWithTheFile) {
  const step = pair.check.steps[stepName];
  if (step.writeMessage === undefined) return formatMessage(step, fields, answers, pair.check.steps);
  return readWithTheGiven(givenWithTheFile, () => readTheWrittenMessage(createStepKey(pair.check, stepName, "writeMessage"), () => step.writeMessage(fields, answers, givenWithTheFile), givenWithTheFile));
}

function readTheWrittenMessage(messageKey, writeMessage, given) {
  const message = messageKey.callTheFunction(writeMessage);
  if (typeof message !== "string" && !given.enrichments.hasMissedOneThatThePreparationOwes()) throw messageKey.createStop("returns no text of a message");
  return message;
}

// A call of a step with a batch is written as if its target was asked alone; the message of what is sent together is written from the parts of its calls.
function createBatchOfTheCall(pair, stepName, part) {
  const step = pair.check.steps[stepName];
  if (step.batch === undefined) return undefined;

  const writeSending = parts => {
    const [onlyPart] = parts.length === 1 ? parts : [];
    const judgedIds = [...new Set(parts.flatMap(each => each.judgedIds))];
    return writeTheMessage(pair, stepName, onlyPart?.fields, onlyPart?.answers, createGiven(pair, { judgedIds, parts }));
  };
  const readKey = createStepKey(pair.check, stepName, "batch").createInnerKey("readAnswer");
  const readAnswer = (answer, target) => readKey.callTheFunction(() => step.batch.readAnswer(answer, target, createGivenOfThePair(pair)));
  return { key: createBatchKey(step), size: step.batch.size, readAnswer, part, writeSending };
}

const THE_WHOLE_RUN_TEXT = "the run";

function createCall(pair, stepName, fields, answers) {
  const step = pair.check.steps[stepName];
  const { ask, agentType, agentText, model, effort, answer: answerForm, answerSchema } = step;
  const { target } = pair;
  const shownFields = createShownFields(pair, stepName, fields, answers);
  const part = { target, judgedIds: pair.judgedIds, checkId: pair.check.id, fields: shownFields, answers };
  const batch = createBatchOfTheCall(pair, stepName, part);
  const message = batch === undefined
    ? writeTheMessage(pair, stepName, shownFields, answers, createGivenOfThePair(pair))
    : batch.writeSending([part]);
  if (message === undefined) return undefined;
  const partNumber = fields?.numberOfTheInnerPart;
  const label = `${parseAsk(ask).questionId} ${formatTargetText(target, partNumber) || THE_WHOLE_RUN_TEXT}`;
  return QuestionCall.createForAgent({ agentType, agentText, model, effort, answerForm, answerSchema }, { label, message, shownFields: shownFields ?? {}, target, partNumber, batch });
}

function listFieldsOfTheAskedInnerParts({ check, fields }, stepName, answers) {
  const fieldsOfEachInnerPart = createFieldsOfEachInnerPart(fields);
  const { askedInnerParts } = check.steps[stepName];
  if (askedInnerParts === undefined) return fieldsOfEachInnerPart;

  const askedKey = createStepKey(check, stepName, "askedInnerParts");
  const askedNumbers = askedKey.callTheFunction(() => askedInnerParts(answers));
  stopOnUnknownNumbers(askedNumbers, fields.innerParts, "inner part(s)", askedKey, fields.abstractionId);
  return fieldsOfEachInnerPart.filter(({ numberOfTheInnerPart }) => askedNumbers.includes(numberOfTheInnerPart));
}

const choosesNoNumber = ({ check, fields }, stepName, answers) => listChosenNumbers(check, stepName, fields, answers)?.length === 0;

function createCallsOfTheStep(pair, stepName, answers) {
  const { check, fields } = pair;
  if (check.steps[stepName].about === ABOUT_EACH_INNER_PART) {
    return listFieldsOfTheAskedInnerParts(pair, stepName, answers).map(fieldsOfTheInnerPart => createCall(pair, stepName, fieldsOfTheInnerPart, answers));
  }
  return choosesNoNumber(pair, stepName, answers) ? [] : [createCall(pair, stepName, fields, answers)];
}

function joinTheAnswers({ about }, calls, answersOfTheCalls) {
  if (about === undefined) return answersOfTheCalls[0];

  const numberedAnswers = calls.map(({ partNumber }, index) => [partNumber, answersOfTheCalls[index]]);
  return Object.fromEntries(numberedAnswers.filter(([, answer]) => answer !== undefined));
}

function listStepNamesThatMustBeAsked(step, fields) {
  const stepNamesTheSourceStandsFor = Object.entries(step.elseFromAnAnswer ?? {})
    .filter(([fieldName]) => fields[fieldName] !== undefined)
    .map(([, seen]) => parseSeenAnswer(seen).stepName);
  const stepNamesAnyOfWhichIsEnough = step.afterAnyOf ?? [];
  return listStepNamesBefore(step).filter(stepName => !stepNamesTheSourceStandsFor.includes(stepName) && !stepNamesAnyOfWhichIsEnough.includes(stepName));
}

const hasEnoughBranches = ({ afterAnyOf }, isEnough) => afterAnyOf === undefined || afterAnyOf.some(isEnough);

// Where the condition or the message reads what the preparation of the run still owes, the step has no answer yet.
function askByItsCondition(pair, stepName, answers, findTheOtherSide) {
  const step = pair.check.steps[stepName];
  if (step.when === undefined) return { isAsked: true, isOwedAPreparation: false };

  const given = createGivenOfThePair(pair);
  const isAsked = createStepKey(pair.check, stepName, "when").callTheFunction(() => step.when(answers, pair.fields, findTheOtherSide, given));
  return { isAsked, isOwedAPreparation: given.enrichments.hasMissedOneThatThePreparationOwes() };
}

function createStepOfThePair(pair, stepName, stepByNameMap, findAnswerByHash) {
  const step = pair.check.steps[stepName];
  if (!isAskedOfTheScale(step, pair.fields?.scale)) return { state: StepState.NOT_ASKED, calls: [], answersRead: {} };

  const readState = earlierStepName => stepByNameMap.get(earlierStepName).state;
  const requiredStates = listStepNamesThatMustBeAsked(step, pair.fields).map(readState);
  const branchStates = (step.afterAnyOf ?? []).map(readState);
  if ([...requiredStates, ...branchStates].includes(StepState.UNANSWERED) && !step.asksWithoutAnAnswerBefore) return { state: StepState.UNANSWERED, calls: [] };
  if (requiredStates.includes(StepState.NOT_ASKED)) return { state: StepState.NOT_ASKED, calls: [], answersRead: {} };
  if (!hasEnoughBranches(step, branchName => readState(branchName) === StepState.ANSWERED)) {
    return branchStates.includes(StepState.UNANSWERED) ? { state: StepState.UNANSWERED, calls: [] } : { state: StepState.NOT_ASKED, calls: [], answersRead: {} };
  }

  const answers = Object.fromEntries(listStepNamesBefore(step).map(earlierStepName => [earlierStepName, stepByNameMap.get(earlierStepName).answer]));
  const { isAsked, isOwedAPreparation } = askByItsCondition(pair, stepName, answers, createFinderOfTheOtherSide(pair, findAnswerByHash));
  if (isOwedAPreparation) return { state: StepState.UNANSWERED, calls: [], isOwedAPreparation };
  if (!isAsked) return { state: StepState.NOT_ASKED, calls: [], answersRead: answers };

  const calls = createCallsOfTheStep(pair, stepName, answers);
  if (calls.includes(undefined)) return { state: StepState.UNANSWERED, calls: [], isOwedAPreparation: true };
  if (calls.length === 0) return { state: StepState.NOT_ASKED, calls, answersRead: answers };

  const answersOfTheCalls = calls.map(call => findAnswerByHash(call.callHash));
  const state = answersOfTheCalls.includes(undefined) ? StepState.UNANSWERED : StepState.ANSWERED;
  return { state, calls, answer: joinTheAnswers(step, calls, answersOfTheCalls) };
}

function createStepByNameMap(pair, stepNames, findAnswerByHash) {
  const stepByNameMap = new Map();
  for (const stepName of stepNames) {
    stepByNameMap.set(stepName, createStepOfThePair(pair, stepName, stepByNameMap, findAnswerByHash));
  }
  return markTheScreensAskedWithoutAnAnswer(stepByNameMap, pair.check.steps);
}

// A screen with no answer is no missing answer once a step behind it has its answer.
function markTheScreensAskedWithoutAnAnswer(stepByNameMap, steps) {
  const isAnsweredBehind = screenName => [...stepByNameMap].some(([stepName, { state }]) => state === StepState.ANSWERED && listStepNamesBefore(steps[stepName]).includes(screenName));
  return new Map([...stepByNameMap].map(([stepName, step]) => {
    const isAskedWithoutAnAnswer = steps[stepName].isAScreen === true && step.state === StepState.UNANSWERED && isAnsweredBehind(stepName);
    return [stepName, isAskedWithoutAnAnswer ? { ...step, state: StepState.ASKED_WITHOUT_AN_ANSWER } : step];
  }));
}

export const listStepsOfThePair = (pair, findAnswerByHash) => createStepByNameMap(pair, listStagesOfTheCheck(pair.check).flat(), findAnswerByHash);

export const createAnswerByStepNameMap = stepByNameMap => Object.fromEntries([...stepByNameMap].map(([stepName, step]) => [stepName, step.answer]));

export const listUnansweredStepNames = stepByNameMap => [...stepByNameMap].filter(([, step]) => step.state === StepState.UNANSWERED).map(([stepName]) => stepName);

export function createFinderOfTheOtherSide({ check, pairOfTheCheckByIdMap }, findAnswerByHash) {
  return abstractionId => {
    const pair = pairOfTheCheckByIdMap.get(abstractionId);
    if (pair === undefined) return undefined;

    const stepByNameMap = listStepsOfThePair(pair, findAnswerByHash);
    return { fields: pair.fields, answers: createAnswerByStepNameMap(stepByNameMap), unansweredStepNames: listUnansweredStepNames(stepByNameMap) };
  };
}

export function createCallsOfTheStage(pairs, findAnswerByHash, stage) {
  const callByHashMap = new Map();
  for (const pair of pairs) {
    const stepByNameMap = listStepsOfThePair(pair, findAnswerByHash);
    for (const stepName of listStagesOfTheCheck(pair.check)[stage - 1] ?? []) {
      for (const call of stepByNameMap.get(stepName).calls) {
        if (!callByHashMap.has(call.callHash)) callByHashMap.set(call.callHash, call);
      }
    }
  }
  return [...callByHashMap.values()];
}

// The calls of the screens that a step behind them has done without. An answer of such a screen would make another call of that step, whose answer is paid.
export function collectHashesOfTheScreensDoneWithout(pairs, findAnswerByHash) {
  const steps = pairs.flatMap(pair => [...listStepsOfThePair(pair, findAnswerByHash).values()]);
  return new Set(steps.filter(({ state }) => state === StepState.ASKED_WITHOUT_AN_ANSWER).flatMap(({ calls }) => calls.map(({ callHash }) => callHash)));
}

function canAskTheStep(pair, stepName, stepNamesThatCanBeAsked) {
  const step = pair.check.steps[stepName];
  if (!isAskedOfTheScale(step, pair.fields?.scale)) return false;
  if (listStepNamesBefore(step).length === 0) {
    const { isAsked, isOwedAPreparation } = askByItsCondition(pair, stepName, {});
    return isAsked || isOwedAPreparation;
  }

  const canBeAsked = earlierStepName => stepNamesThatCanBeAsked.has(earlierStepName);
  return listStepNamesThatMustBeAsked(step, pair.fields).every(canBeAsked) && hasEnoughBranches(step, canBeAsked);
}

function listStepNamesThatCanBeAsked(pair) {
  const stepNamesThatCanBeAsked = new Set();
  for (const stepName of listStagesOfTheCheck(pair.check).flat()) {
    if (canAskTheStep(pair, stepName, stepNamesThatCanBeAsked)) stepNamesThatCanBeAsked.add(stepName);
  }
  return stepNamesThatCanBeAsked;
}

const listNumbersOfTheCallsOfTheStep = ({ fields }, { about }) => (about === ABOUT_EACH_INNER_PART ? createFieldsOfEachInnerPart(fields).map(({ numberOfTheInnerPart }) => numberOfTheInnerPart) : [undefined]);

// The scripts of several failures share a step with an agent, and 1 target is then asked 1 time.
function createNameOfThePlannedStep({ check }, stepName) {
  const { ask, agent } = check.steps[stepName];
  return agent === undefined ? `${check.id}/${stepName}` : ask;
}

function listPlannedCallsByKeyOfTheStep(pair, stepName, stage) {
  const step = pair.check.steps[stepName];
  const planned = { model: step.model, batchKey: step.batch === undefined ? undefined : createBatchKey(step), size: step.batch?.size };
  if (stage === 1 && pair.source.isThePreparationComplete) return createCallsOfTheStep(pair, stepName, {}).map(call => [call.callHash, planned]);
  return listNumbersOfTheCallsOfTheStep(pair, step).map(partNumber => [`${createNameOfThePlannedStep(pair, stepName)} ${formatTargetText(pair.target, partNumber)}`, planned]);
}

// The plan counts what is sent: the calls of 1 batch key go together.
function countSendingsByModel(plannedCallByKeyMap) {
  const callCountByModelMap = {};
  const plannedByBatchMap = Map.groupBy(plannedCallByKeyMap, ([callKey, { batchKey }]) => batchKey ?? callKey);
  for (const plannedCalls of plannedByBatchMap.values()) {
    const [[, { model, size = 1 }]] = plannedCalls;
    callCountByModelMap[model] = (callCountByModelMap[model] ?? 0) + Math.ceil(plannedCalls.length / size);
  }
  return callCountByModelMap;
}

export function countCallsByStage(pairs) {
  const plannedCallByKeyMaps = [];
  for (const pair of pairs) {
    const stepNamesThatCanBeAsked = listStepNamesThatCanBeAsked(pair);
    listStagesOfTheCheck(pair.check).forEach((stepNames, index) => {
      plannedCallByKeyMaps[index] ??= new Map();
      for (const stepName of stepNames.filter(name => stepNamesThatCanBeAsked.has(name))) {
        for (const [callKey, planned] of listPlannedCallsByKeyOfTheStep(pair, stepName, index + 1)) plannedCallByKeyMaps[index].set(callKey, planned);
      }
    });
  }

  return plannedCallByKeyMaps.map((plannedCallByKeyMap, index) => ({ stage: index + 1, callCountByModelMap: countSendingsByModel(plannedCallByKeyMap) }));
}
