import fs from "node:fs";
import path from "node:path";
import { MARKS_OF_A_HEADING, createAbstractionsFile, createPlace, createStatedText } from "./abstractionsFixture.mjs";
import { NO_NARROWINGS, createRule, createService } from "./matchFixture.mjs";
import { ASK_SCRIPTS_FOLDER, createPlanFilter, readShippedChecks } from "./planFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";
import { createAnswerThatFindsTheLast2Of4 } from "./unnamedPartFixture.mjs";

export const RESULTS_FOLDER = path.join(ASK_SCRIPTS_FOLDER, "../results");

const { matchChecksToAbstractions, createCallsOfTheStage } = await import("./handBuiltFilesFixture.mjs");
const { findAnswer, saveAnswers } = await import(path.join(ASK_SCRIPTS_FOLDER, "AnswerFolder.mjs"));
const { writeSourceHashes } = await import(path.join(ASK_SCRIPTS_FOLDER, "../run-files/sources/SourceHashes.mjs"));
const { writeResultsOfTheRun } = await import(path.join(RESULTS_FOLDER, "../cli/ResultsWriting.mjs"));
const { listStagesOfTheCheck } = await import(path.join(ASK_SCRIPTS_FOLDER, "../checks/CheckFolder.mjs"));
const { CHANGE_MODES } = await import(path.join(ASK_SCRIPTS_FOLDER, "../code/index.mjs"));
const { writeRunFacts } = await import(path.join(ASK_SCRIPTS_FOLDER, "../run-files/RunFactsFile.mjs"));

const MARKERS_OF_THE_COGNITIVE_FAILURES = Object.freeze(["IM", "PF", "UP"]);

export const CHECKS_OF_THE_COGNITIVE_FAILURES = (await readShippedChecks()).filter(({ failureMarker }) => MARKERS_OF_THE_COGNITIVE_FAILURES.includes(failureMarker));

export const STAGE_COSTS = Object.freeze([{ stage: 1, calls: 2, dollars: 0.01, model: "haiku" }]);

export const CHECKOUT_FOLDER_ID = "design:/checkout";

export const CHECKOUT_HEADING_ID = "document:/checkout";

const CHECKOUT_CLASS_NAMES = Object.freeze(["CheckoutController", "CheckoutService", "CartRepository", "VoucherRepository"]);

export const FREE_SHIPPING_ID = "design:/free-shipping";

export const SHIPPING_BANNER_ID = "design:/shipping-banner";

export const BASKET_NOTE_ID = "design:/basket-note";

function createFileWithItsDocument(abstractions, documentLines) {
  return { abstractionsFile: createAbstractionsFile(abstractions), documentLines };
}

export function createCheckoutFolder() {
  const createClassId = name => `${CHECKOUT_FOLDER_ID}/${name.toLowerCase()}`;
  const folder = {
    ...createService(CHECKOUT_FOLDER_ID, "checkout", 1),
    internals: createStatedText(CHECKOUT_CLASS_NAMES.map(name => `- ${name}`).join("\n"), createPlace(3, 6)),
  };
  const classes = CHECKOUT_CLASS_NAMES.map((name, index) => ({ ...createService(createClassId(name), name, 3 + index), enclosingAbstractionId: CHECKOUT_FOLDER_ID }));
  return createFileWithItsDocument([folder, ...classes], ["## checkout", "", ...CHECKOUT_CLASS_NAMES.map(name => `- ${name}`)]);
}

export function createCheckoutHeading() {
  const { abstractionsFile, documentLines } = createCheckoutFolder();
  const [folder, ...classes] = abstractionsFile.abstractions;
  const heading = { ...folder, ...MARKS_OF_A_HEADING, id: CHECKOUT_HEADING_ID, namePlace: { ...folder.namePlace, heading: folder.name } };
  const classesUnderTheHeading = classes.map(checkoutClass => ({ ...checkoutClass, enclosingAbstractionId: CHECKOUT_HEADING_ID }));
  return { abstractionsFile: { ...abstractionsFile, abstractions: [heading, ...classesUnderTheHeading] }, documentLines };
}

export function createShippingRules() {
  const rules = [
    createRule(FREE_SHIPPING_ID, "Free shipping", 1, "orders ship free above 50 euros"),
    createRule(SHIPPING_BANNER_ID, "Shipping banner", 2, "orders ship free above 60 euros"),
    createRule(BASKET_NOTE_ID, "Basket note", 3, "an order above 50 euros pays no shipping"),
  ];
  return createFileWithItsDocument(rules, rules.map(rule => rule.decision.text));
}

export const createChecksWithTheDecision = (checks, checkId, decide) => checks.map(check => (check.id === checkId ? { ...check, decide } : check));

export const createChecksThatAskTheWriter = (checks, checkId, question) => createChecksWithTheDecision(checks, checkId, () => ({ consider: question, cites: { innerAbstractions: [3, 4] } }));

export function createRunFolder({ abstractionsFile, documentLines }, checks = CHECKS_OF_THE_COGNITIVE_FAILURES, narrowings = NO_NARROWINGS) {
  const runFolder = createTemporaryFolder("abstraction-review-results-");
  fs.writeFileSync(path.join(runFolder, "document.md"), documentLines.join("\n"));
  fs.writeFileSync(path.join(runFolder, "abstractions.json"), JSON.stringify(abstractionsFile));
  fs.writeFileSync(path.join(runFolder, "enrichments.json"), JSON.stringify({ enrichments: [] }));
  writeSourceHashes(runFolder);
  const { pairs, unsent } = matchChecksToAbstractions(abstractionsFile, checks, narrowings, createPlanFilter({}));
  return { runFolder, checks, pairs, unsent };
}

export const writeFactsOfADocumentRun = runFolder => writeRunFacts(runFolder, {
  mode: CHANGE_MODES.DOCUMENT,
  modeReason: "the document",
  target: "document.md",
  counts: {},
  excluded: [],
  notParsed: [],
  dependencies: { identity: "", files: [] },
  publicChangeKinds: { kindBase: null, files: [], folders: [] },
  isAskedByFailure: true,
});

export function answerTheStages({ runFolder, pairs }, createAnswer) {
  const findAnswerByHash = callHash => findAnswer(runFolder, callHash);
  const stageCount = Math.max(0, ...pairs.map(pair => listStagesOfTheCheck(pair.check).length));
  for (let stage = 1; stage <= stageCount; stage += 1) {
    const calls = createCallsOfTheStage(pairs, findAnswerByHash, stage);
    const answers = calls.map(call => ({ callHash: call.callHash, answer: createAnswer(call) })).filter(({ answer }) => answer !== undefined);
    saveAnswers(runFolder, calls, { answers });
  }
}

export const writeResults = ({ runFolder, checks, pairs, unsent }, decidedFindingsFile) =>
  writeResultsOfTheRun(runFolder, { checks, pairs, unsent, stageCosts: STAGE_COSTS, decidedFindingsFile });

export const findResult = (content, checkId, abstractionId) => content.checkResults.find(result => result.checkId === checkId && result.target.ids[0] === abstractionId);

export const readReport = runFolder => fs.readFileSync(path.join(runFolder, "report.md"), "utf8");

export const readFindingsFile = runFolder => JSON.parse(fs.readFileSync(path.join(runFolder, "findings.json"), "utf8"));

export const writeDecidedFindingsFile = (runFolder, decided) => {
  const filePath = path.join(runFolder, "decided-findings.json");
  fs.writeFileSync(filePath, JSON.stringify({ version: 1, decided }));
  return filePath;
};

export const createDecision = overrides => ({ checkId: "IM/decisionInSeveralPlaces", abstractionId: FREE_SHIPPING_ID, scope: "abstraction", reason: "the banner is a teaser", decidedBy: "the writer", reasonClass: "project convention", ...overrides });

export const createVerdicts = wrongNumbers => ({ verdicts: [1, 2, 3, 4].map(number => ({ number, verdict: wrongNumbers.includes(number) ? "wrong" : "expected" })) });

export const createMisleadingVerdicts = ({ shownFields: fields }) => ({ verdicts: fields.statements.map(({ number }) => ({ number, verdict: "misleads" })) });

export function createAnswerOfTheCheckout(call) {
  if (call.label.startsWith("PF1 ")) return { prediction: "Holds the classes of a checkout." };
  if (call.label.startsWith("PF2 ")) return createVerdicts([]);
  if (call.label.startsWith("PF3 ")) return createMisleadingVerdicts(call);
  if (call.label.startsWith("PF4 ")) return { leads: true };
  return createAnswerThatFindsTheLast2Of4(call, "storage");
}

export function createAnswerThatLeadsNowhere(call) {
  if (call.label.startsWith("PF2 ")) return { verdicts: call.shownFields.statements.map(({ number }) => ({ number, verdict: "new" })) };
  return call.label.startsWith("PF4 ") ? { leads: false } : createAnswerOfTheCheckout(call);
}

export const createComparison = (samePoint, verdict) => ({
  settles: "when an order ships free",
  holdsFor: "each order",
  places: samePoint.map(place => ({ place, settles: "when an order ships free", holdsFor: "each order", verdict })),
});

const listShownPlaces = ({ shownFields: fields }) => fields.otherDecisions.map(({ number }) => number);

export function createAnswerOfTheComparedRules(call, samePoint, verdict) {
  if (call.label.startsWith("IM1 ")) return { samePoint };
  if (call.label.startsWith("IM5 ")) return { tells: "rule" };
  if (call.label.startsWith("IM6 ")) return { places: listShownPlaces(call).map(place => ({ place, moment: "each paid order", canBothHold: false })) };
  return createComparison(samePoint, verdict);
}

export const createSameDecisionAnswer = samePointByIdMap => call => createAnswerOfTheComparedRules(call, samePointByIdMap[call.shownFields.abstractionId] ?? [], "contradicts");

export const BOTH_OTHERS_BY_RULE_ID_MAP = Object.freeze({ [FREE_SHIPPING_ID]: [1, 2], [SHIPPING_BANNER_ID]: [1, 2], [BASKET_NOTE_ID]: [1, 2] });
