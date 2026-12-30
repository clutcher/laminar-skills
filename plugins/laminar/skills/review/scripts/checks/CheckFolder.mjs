import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { isADeclarationOfASource } from "../enrichments/declarations/SourceEnrichments.mjs";
import { EnrichmentDeclaration } from "../enrichments/EnrichmentDeclaration.mjs";
import { CheckDeclarationStop } from "./CheckDeclarationStop.mjs";
import { DeclarationKey } from "./DeclarationKey.mjs";
import { FAILURE_BY_MARKER_MAP } from "./FailureMarkers.mjs";
import { parseAsk } from "./QuestionId.mjs";
import { EMPTY_SLOTS_OF_THE_RUN, readSlots, SlotName, SLOT_NAMES_OF_A_FAILURE, SLOT_NAMES_OF_THE_RUN } from "./Slots.mjs";
import { findKeyThatReadsTheFieldsOf1Record, listStepNamesBefore, stopOnAWrongNeeds, stopOnAWrongStep } from "./StepForm.mjs";

export const GuideSource = Object.freeze({
  BOOK: "book",
  THE_REVIEWS_OWN: "the review's own",
});

export const DEFAULT_MODEL = "haiku";

export const DEFAULT_EFFORT = "low";

const REQUIRED_SCRIPT_KEYS = Object.freeze(["failure", "question", "checks", ...SLOT_NAMES_OF_A_FAILURE]);

const OPTIONAL_SCRIPT_KEYS = Object.freeze(["questionSource", "report"]);

const REQUIRED_REPORT_KEYS = Object.freeze(["position", "title", "explanation"]);

const OPTIONAL_REPORT_KEYS = Object.freeze(["keepsItsOwnEntry"]);

const REQUIRED_CHECK_KEYS = Object.freeze(["guide", "guideSource", "decide"]);

const FLAG_CHECK_KEYS = Object.freeze(["wholeOnly", "leavesOutAPassingMention", "leavesOutAListOfATemplate", "leavesOutANameOfAStandard", "leavesOutAnId", "leavesOutANameInCode", "outermostNamesOnly", "joinsFindings", "takesNoSecondLook", "asksAboutContextAndRemovals"]);

const OPTIONAL_CHECK_KEYS = Object.freeze([...FLAG_CHECK_KEYS, "steps", "needs", "listTargets", "needsOfAPassingMention", "joinsTheEntryOf"]);

const SCRIPT_FILE = /^([A-Z]{2})\.mjs$/;

const CHECK_NAME = /^[a-z][A-Za-z0-9]*$/;

const ID_OR_MARKER = /^[A-Z]{2}(?:\/[a-z][A-Za-z0-9]*)?$/;

const RUN_SLOTS_NAME = "Run";

const FAILURES_NAME = "Failures";

const ENRICHMENTS_NAME = "Enrichments";

const FAILURE_MARKER = /^[A-Z]{2}$/;

const createCheckId = (marker, checkName) => `${marker}/${checkName}`;

export const isNamedBy = ({ id, failureMarker }, given) => given === id || given === failureMarker;

function stopOnAWrongSource(source, key) {
  if (!Object.values(GuideSource).includes(source)) throw key.createStop(`takes 1 of ${Object.values(GuideSource).join(", ")}`);
}

function stopOnAWrongReport(report, key) {
  key.stopOnUnknownOrMissingKeys(report, REQUIRED_REPORT_KEYS, OPTIONAL_REPORT_KEYS);
  key.createInnerKey("position").readCount(report.position);
  key.createInnerKey("title").readText(report.title);
  key.createInnerKey("explanation").readText(report.explanation);
  if (report.keepsItsOwnEntry !== undefined && typeof report.keepsItsOwnEntry !== "boolean") throw key.createInnerKey("keepsItsOwnEntry").createStop("takes true or false");
}

function stopOnAWrongScriptKey(declaration, marker, failureByMarkerMap, key) {
  key.stopOnUnknownOrMissingKeys(declaration, REQUIRED_SCRIPT_KEYS, OPTIONAL_SCRIPT_KEYS);
  if (declaration.failure !== failureByMarkerMap[marker]) {
    throw key.createInnerKey("failure").createStop(`gives "${declaration.failure}", and the failure marker ${marker} names "${failureByMarkerMap[marker]}"`);
  }
  key.createInnerKey("question").readText(declaration.question);
  if (declaration.questionSource !== undefined) stopOnAWrongSource(declaration.questionSource, key.createInnerKey("questionSource"));
  if (declaration.report !== undefined) stopOnAWrongReport(declaration.report, key.createInnerKey("report"));
}

function stopOnAWrongEntryToJoin({ joinsTheEntryOf }, key) {
  if (joinsTheEntryOf === undefined) return;

  for (const given of key.readList(joinsTheEntryOf)) {
    if (!ID_OR_MARKER.test(given)) throw key.createStop(`names "${given}"; it takes check ids, such as IM/decisionInSeveralPlaces, or failure markers`);
  }
}

function stopOnAWrongNeedOfAPassingMention({ leavesOutAPassingMention, needsOfAPassingMention }, key) {
  if (needsOfAPassingMention === undefined) return;

  if (leavesOutAPassingMention !== true) throw key.createStop('stands only beside "leavesOutAPassingMention"');
  stopOnAWrongNeeds(needsOfAPassingMention, key);
}

function stopOnAWrongChoiceOfTargets({ needs, listTargets }, key) {
  if ((needs === undefined) === (listTargets === undefined)) throw key.createInnerKey("needs").createStop('and "listTargets": a check gives exactly 1 of them');
  if (needs !== undefined) stopOnAWrongNeeds(needs, key.createInnerKey("needs"));
  else if (typeof listTargets !== "function") throw key.createInnerKey("listTargets").createStop("takes a function");
}

function stopOnAWrongAskAboutContext({ asksAboutContextAndRemovals, listTargets }, key) {
  if (asksAboutContextAndRemovals !== undefined && listTargets === undefined) throw key.createStop('stands only beside "listTargets"');
}

function stopOnAWrongCheckKey(declaration, key) {
  key.stopOnUnknownOrMissingKeys(declaration, REQUIRED_CHECK_KEYS, OPTIONAL_CHECK_KEYS);
  key.createInnerKey("guide").readText(declaration.guide);
  stopOnAWrongSource(declaration.guideSource, key.createInnerKey("guideSource"));
  for (const flagName of FLAG_CHECK_KEYS) {
    if (declaration[flagName] !== undefined && typeof declaration[flagName] !== "boolean") throw key.createInnerKey(flagName).createStop("takes true or false");
  }
  if (typeof declaration.decide !== "function") throw key.createInnerKey("decide").createStop("takes a function");
  stopOnAWrongEntryToJoin(declaration, key.createInnerKey("joinsTheEntryOf"));
  stopOnAWrongChoiceOfTargets(declaration, key);
  stopOnAWrongAskAboutContext(declaration, key.createInnerKey("asksAboutContextAndRemovals"));
  stopOnAWrongNeedOfAPassingMention(declaration, key.createInnerKey("needsOfAPassingMention"));
}

// A check with no step finds everything by its script, so it asks no agent.
const createStepsOfTheCheck = ({ steps }, stepsKey) => (steps === undefined ? Object.freeze({}) : createStepsWithTheirDefaults(steps, stepsKey));

function createStepsWithTheirDefaults(steps, stepsKey) {
  const stepByNameMap = {};
  for (const [stepName, step] of stepsKey.readEntries(steps)) {
    const stepKey = stepsKey.createInnerKey(stepName);
    if (SLOT_NAMES_OF_A_FAILURE.includes(stepName)) throw stepKey.createStop("takes the name of a slot, and decide reads the output of that slot under it");
    stopOnAWrongStep(step, steps, stepKey);
    stepByNameMap[stepName] = Object.freeze({ ...step, model: step.model ?? DEFAULT_MODEL, effort: step.effort ?? DEFAULT_EFFORT });
  }
  return Object.freeze(stepByNameMap);
}

function stopOnACycle(check, stepName, openStepNames) {
  if (!openStepNames.includes(stepName)) return;

  const cycle = [...openStepNames.slice(openStepNames.indexOf(stepName)), stepName];
  const stepKey = check.declarationKey.createInnerKey("steps").createInnerKey(stepName);
  throw stepKey.createStop(`closes a cycle of the steps ${cycle.join(", ")} by the steps that they follow`);
}

// The stage of a step is kept, because a walk along every path of a tree whose branches join again doubles with each join.
function findStageOfTheStep(check, stepName, openStepNames, stageByStepNameMap) {
  stopOnACycle(check, stepName, openStepNames);
  if (stageByStepNameMap.has(stepName)) return stageByStepNameMap.get(stepName);

  const chain = [...openStepNames, stepName];
  const earlierStages = listStepNamesBefore(check.steps[stepName]).map(earlierStepName => findStageOfTheStep(check, earlierStepName, chain, stageByStepNameMap));
  const stage = earlierStages.reduce((latestStage, earlierStage) => Math.max(latestStage, earlierStage), 0) + 1;
  stageByStepNameMap.set(stepName, stage);
  return stage;
}

export function listStagesOfTheCheck(check) {
  const stages = [];
  const stageByStepNameMap = new Map();
  for (const stepName of Object.keys(check.steps)) {
    const stage = findStageOfTheStep(check, stepName, [], stageByStepNameMap);
    while (stages.length < stage) stages.push([]);
    stages[stage - 1].push(stepName);
  }
  return stages;
}

function createCheck(checkName, declaration, { failure, question, questionSource = GuideSource.BOOK, report, marker, slots, scriptKey }) {
  const declarationKey = scriptKey.createInnerKey("checks").createInnerKey(checkName);
  if (!CHECK_NAME.test(checkName)) throw declarationKey.createStop("is no name of a check; it takes letters and digits and starts with a small letter");

  stopOnAWrongCheckKey(declaration, declarationKey);
  const check = Object.freeze({
    ...declaration,
    ...slots,
    id: createCheckId(marker, checkName),
    failureMarker: marker,
    failure,
    question,
    questionSource,
    report,
    checkFile: scriptKey.checkFile,
    declarationKey,
    steps: createStepsOfTheCheck(declaration, declarationKey.createInnerKey("steps")),
  });
  listStagesOfTheCheck(check);
  return check;
}

function stopOnAWrongQuestionId(checks, marker) {
  const askByQuestionIdMap = new Map();
  for (const { steps, declarationKey } of checks) {
    for (const [stepName, { ask, agent }] of Object.entries(steps)) {
      const askKey = declarationKey.createInnerKey("steps").createInnerKey(stepName).createInnerKey("ask");
      const { questionId, marker: markerOfTheAsk } = parseAsk(ask);
      if (agent !== undefined && questionId === undefined) throw askKey.createStop(`gives "${ask}"; it starts with a question id of 2 capital letters and a number, which the scripts that share the step give alike`);
      if (agent === undefined && markerOfTheAsk !== marker) throw askKey.createStop(`gives "${ask}"; it starts with the question id, which is ${marker} and a number, such as ${marker}1-what-it-asks`);

      const otherAsk = askByQuestionIdMap.get(questionId) ?? ask;
      if (otherAsk !== ask) throw askKey.createStop(`gives "${ask}", and "${otherAsk}" has the same question id ${questionId}; 1 question id names 1 question`);
      askByQuestionIdMap.set(questionId, ask);
    }
  }
}

function stopOnNoNamesOfEnrichments(enrichmentNames, namesKey) {
  const areNames = Array.isArray(enrichmentNames) && enrichmentNames.length > 0 && enrichmentNames.every(name => typeof name === "string");
  if (!areNames) throw namesKey.createStop("takes a list of 1 or more names of the enrichments that createEnrichments makes");
}

// The steps that prepare the run have no target, so they are read as the steps of a check with a message of their own.
function readPreparation(declaration, preparationKey) {
  if (declaration === null) return null;

  preparationKey.stopOnUnknownOrMissingKeys(declaration, ["steps", "enrichmentNames", "createEnrichments"]);
  if (typeof declaration.createEnrichments !== "function") throw preparationKey.createInnerKey("createEnrichments").createStop("takes a function");
  stopOnNoNamesOfEnrichments(declaration.enrichmentNames, preparationKey.createInnerKey("enrichmentNames"));
  const stepsKey = preparationKey.createInnerKey("steps");
  const steps = createStepsWithTheirDefaults(declaration.steps, stepsKey);
  for (const [stepName, step] of Object.entries(steps)) {
    const keyName = findKeyThatReadsTheFieldsOf1Record(step);
    if (keyName !== undefined) throw stepsKey.createInnerKey(stepName).createInnerKey(keyName).createStop('reads the fields of 1 record, and a step that prepares the run has no target; it writes its message with "writeMessage"');
  }
  const preparation = Object.freeze({ id: SlotName.PREPARE, steps, enrichmentNames: Object.freeze([...declaration.enrichmentNames]), createEnrichments: declaration.createEnrichments, declarationKey: preparationKey });
  listStagesOfTheCheck(preparation);
  return preparation;
}

async function readDeclaration(file, exportName) {
  const exported = await import(pathToFileURL(file).href);
  const declaration = exported[exportName];
  if (declaration === undefined) throw new CheckDeclarationStop(`${file}: the key "${exportName}" is missing; the script exports its declaration under its file name`);
  return declaration;
}

async function readFailuresOfTheFolder(folder) {
  const failuresFile = path.resolve(folder, `${FAILURES_NAME}.mjs`);
  if (!fs.existsSync(failuresFile)) return FAILURE_BY_MARKER_MAP;

  const added = await readDeclaration(failuresFile, FAILURES_NAME);
  const key = new DeclarationKey(failuresFile);
  for (const [marker, failure] of key.readEntries(added)) {
    const markerKey = key.createInnerKey(marker);
    if (!FAILURE_MARKER.test(marker) || Object.hasOwn(FAILURE_BY_MARKER_MAP, marker)) throw markerKey.createStop("is no new failure marker of 2 capital letters");
    markerKey.readText(failure);
  }
  return Object.freeze({ ...FAILURE_BY_MARKER_MAP, ...added });
}

async function readChecksOfTheScript(checkFile, failureByMarkerMap) {
  const [, marker] = path.basename(checkFile).match(SCRIPT_FILE);
  if (!Object.hasOwn(failureByMarkerMap, marker)) {
    throw new CheckDeclarationStop(`${checkFile}: the file name gives the unknown failure marker ${marker}; the failure markers are ${Object.keys(failureByMarkerMap).join(", ")}`);
  }

  const declaration = await readDeclaration(checkFile, marker);
  const scriptKey = new DeclarationKey(checkFile);
  stopOnAWrongScriptKey(declaration, marker, failureByMarkerMap, scriptKey);
  const script = { ...declaration, marker, slots: readSlots(declaration, SLOT_NAMES_OF_A_FAILURE, scriptKey), scriptKey };
  const checks = scriptKey.createInnerKey("checks").readEntries(declaration.checks).map(([checkName, checkDeclaration]) => createCheck(checkName, checkDeclaration, script));
  stopOnAWrongQuestionId(checks, marker);
  return checks;
}

function stopOnAMarkerOfTwoScripts(checkFiles) {
  for (const [index, checkFile] of checkFiles.entries()) {
    const otherFile = checkFiles.slice(0, index).find(earlierFile => path.basename(earlierFile) === path.basename(checkFile));
    if (otherFile !== undefined) throw new CheckDeclarationStop(`${checkFile} and ${otherFile} are scripts of 1 failure; each failure has 1 script`);
  }
}

function listCheckFiles(folder) {
  if (!fs.existsSync(folder)) throw new CheckDeclarationStop(`there is no checks folder ${folder}`);
  const checkFiles = fs.readdirSync(folder, { recursive: true })
    .filter(filePath => SCRIPT_FILE.test(path.basename(filePath)))
    .sort((left, right) => path.basename(left).localeCompare(path.basename(right)))
    .map(filePath => path.resolve(folder, filePath));
  if (checkFiles.length === 0) throw new CheckDeclarationStop(`the checks folder ${folder} holds no script of a failure; its file name is a failure marker, such as PF.mjs`);
  stopOnAMarkerOfTwoScripts(checkFiles);
  return checkFiles;
}

// A checks folder declares the enrichments that only its own checks read, beside those that the scripts of a source make.
export async function readEnrichmentDeclarationsOfTheFolder(folder) {
  const enrichmentsFile = path.resolve(folder, `${ENRICHMENTS_NAME}.mjs`);
  if (!fs.existsSync(enrichmentsFile)) return [];

  const declarations = await readDeclaration(enrichmentsFile, ENRICHMENTS_NAME);
  const key = new DeclarationKey(enrichmentsFile).createInnerKey(ENRICHMENTS_NAME);
  if (!Array.isArray(declarations) || !declarations.every(declaration => declaration instanceof EnrichmentDeclaration)) throw key.createStop("takes a list of enrichment declarations");
  const takenName = declarations.map(declaration => declaration.name).find((name, index, names) => isADeclarationOfASource(name) || names.indexOf(name) !== index);
  if (takenName !== undefined) throw key.createStop(`declares "${takenName}", which is declared already`);
  return declarations;
}

export async function readChecksOfTheFolder(folder) {
  const checks = [];
  const checkFiles = listCheckFiles(folder);
  const failureByMarkerMap = await readFailuresOfTheFolder(folder);
  for (const checkFile of checkFiles) {
    checks.push(...await readChecksOfTheScript(checkFile, failureByMarkerMap));
  }
  return checks;
}

export async function readRunSlotsOfTheFolder(folder) {
  const runFile = path.resolve(folder, `${RUN_SLOTS_NAME}.mjs`);
  if (!fs.existsSync(runFile)) return EMPTY_SLOTS_OF_THE_RUN;

  const declaration = await readDeclaration(runFile, RUN_SLOTS_NAME);
  const key = new DeclarationKey(runFile);
  key.stopOnUnknownOrMissingKeys(declaration, SLOT_NAMES_OF_THE_RUN);
  const slotNames = SLOT_NAMES_OF_THE_RUN.filter(slotName => slotName !== SlotName.PREPARE);
  return Object.freeze({ ...readSlots(declaration, slotNames, key), [SlotName.PREPARE]: readPreparation(declaration[SlotName.PREPARE], key.createInnerKey(SlotName.PREPARE)) });
}
