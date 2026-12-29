import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createAbstraction, createPlace, createRelation, createStatedText, createAbstractionsFile } from "./abstractionsFixture.mjs";
import { CHECKOUT_ID, DISCOUNT_ID, PARTY_ORDER_ID, PRICING_ID, createNarrowing, createPartyFile, createShopFile, createShopSourceTextByPathMap, createWritesRelation } from "./matchFixture.mjs";
import { ASK_SCRIPTS_FOLDER, readChecksOfTheSetup } from "./planFixture.mjs";
import {
  BASKET_NOTE_ID,
  BOTH_OTHERS_BY_RULE_ID_MAP,
  CHECKOUT_FOLDER_ID,
  CHECKOUT_HEADING_ID,
  CHECKS_OF_THE_COGNITIVE_FAILURES,
  FREE_SHIPPING_ID,
  RESULTS_FOLDER,
  SHIPPING_BANNER_ID,
  answerTheStages,
  createAnswerOfTheCheckout,
  createAnswerOfTheComparedRules,
  createAnswerThatLeadsNowhere,
  createCheckoutFolder,
  createCheckoutHeading,
  createChecksThatAskTheWriter,
  createChecksWithTheDecision,
  createDecision,
  createMisleadingVerdicts,
  createRunFolder,
  createSameDecisionAnswer,
  createShippingRules,
  createVerdicts,
  findResult,
  readFindingsFile,
  writeDecidedFindingsFile,
  writeResults,
} from "./resultsFixture.mjs";
import { createAnswerThatFindsTheLast2Of4 } from "./unnamedPartFixture.mjs";

const { CheckState } = await import(path.join(RESULTS_FOLDER, "../checks/check-result/CheckState.mjs"));
const { ResultsStop } = await import(path.join(RESULTS_FOLDER, "ResultsStop.mjs"));
const { joinFindings } = await import(path.join(RESULTS_FOLDER, "joins/FindingJoining.mjs"));
const { listStandingFindings } = await import(path.join(RESULTS_FOLDER, "StandingFindings.mjs"));
const { Finding } = await import(path.join(RESULTS_FOLDER, "../../../review/scripts/results/Finding.mjs"));
const { AbstractionsFile } = await import(path.join(RESULTS_FOLDER, "../../../review/scripts/abstractions/file/AbstractionsFile.mjs"));
const { AskStop } = await import(path.join(ASK_SCRIPTS_FOLDER, "AskStop.mjs"));

const PARTY_LINES = ["# Shop plan", "## Party order", "Guest list", "Menu", "Balloon size", "Balloon colour"];

const CHECKS_OF_THE_PARTY = CHECKS_OF_THE_COGNITIVE_FAILURES.filter(check => ["PF/misleadingName", "UP/detailsAmongParts"].includes(check.id));

function createPartyFileWithItsRules() {
  const partyFile = createPartyFile();
  const createRuleOfThePart = part => ({ ...part, decision: createStatedText(part.name, part.namePlace) });
  return createAbstractionsFile(partyFile.abstractions.map(each => (each.id === PARTY_ORDER_ID ? each : createRuleOfThePart(each))), partyFile.relations, partyFile.changes);
}

const createPartyRun = checks => createRunFolder({ abstractionsFile: createPartyFile(), documentLines: PARTY_LINES }, checks);

const createRunOfThePartyRules = (checks = CHECKS_OF_THE_PARTY) => createRunFolder({ abstractionsFile: createPartyFileWithItsRules(), documentLines: PARTY_LINES }, checks);

const createAnswerOfTheParty = wrongNumbers => call => {
  if (call.label.startsWith("PF1 ")) return { prediction: "Holds what is ordered for a party" };
  if (call.label.startsWith("PF2 ")) return createVerdicts(wrongNumbers);
  if (call.label.startsWith("PF3 ")) return createMisleadingVerdicts(call);
  if (call.label.startsWith("PF4 ")) return { leads: true };
  return createAnswerThatFindsTheLast2Of4(call, "decoration");
};

const createRunOfTheRules = answeredByIdMap => {
  const run = createRunFolder(createShippingRules());
  answerTheStages(run, createSameDecisionAnswer(answeredByIdMap));
  return run;
};

test("should fail a pair with the why and the cited lines that decide returns", () => {
  // given
  const run = createRunFolder(createCheckoutFolder());
  answerTheStages(run, createAnswerOfTheCheckout);

  // when
  const result = findResult(writeResults(run), "UP/detailsAmongParts", CHECKOUT_FOLDER_ID);

  // then
  assert.equal(result.state, CheckState.FAIL);
  assert.equal(result.findings[0].claim, "storage has no name here. Its details: CartRepository, VoucherRepository.");
  assert.deepEqual(result.findings[0].citations.map(({ field, place }) => [field, place.fromLine]), [["innerAbstractions", 5], ["innerAbstractions", 6]]);
  assert.deepEqual(result.findings[0].lines.map(line => [line.name, line.text, line.citations.map(({ place }) => place.fromLine)]), [["storage", "has no name here. Its details: CartRepository, VoucherRepository", [5, 6]]]);
});

test("should pass a pair where decide returns nothing and keep its answers", () => {
  // given
  const run = createRunFolder(createCheckoutFolder());
  answerTheStages(run, createAnswerOfTheCheckout);

  // when
  const result = findResult(writeResults(run), "PF/misleadingName", CHECKOUT_FOLDER_ID);

  // then
  assert.equal(result.state, CheckState.PASS);
  assert.deepEqual(result.steps.whatEachStatementDoes.calls[0].answer, createVerdicts([]));
});

test("should leave a pair with an unanswered step not judged, with the step", () => {
  // given
  const run = createRunFolder(createCheckoutFolder());
  answerTheStages(run, call => (call.label.startsWith("PF2 ") ? undefined : createAnswerOfTheCheckout(call)));

  // when
  const content = writeResults(run);
  const result = findResult(content, "PF/misleadingName", CHECKOUT_FOLDER_ID);

  // then
  assert.equal(result.state, CheckState.NOT_JUDGED);
  assert.deepEqual(result.notCheckedReason.unansweredStepNames, ["whatEachStatementDoes"]);
  assert.deepEqual(readFindingsFile(run.runFolder).findings.map(finding => finding.checkId), ["UP/detailsAmongParts"]);
});

test("should write a pair that no call asks as not asked, with the reason", () => {
  // given
  const run = createRunFolder(createCheckoutFolder(), CHECKS_OF_THE_COGNITIVE_FAILURES, [createNarrowing("UP/detailsAmongParts", CHECKOUT_FOLDER_ID)]);

  // when
  const result = findResult(writeResults(run), "UP/detailsAmongParts", CHECKOUT_FOLDER_ID);

  // then
  assert.equal(result.state, CheckState.NOT_ASKED);
  assert.equal(result.notCheckedReason.cause, "narrowed by the project");
});

const createRunOfTheOwnedDiscount = ownerIds => {
  const ownerships = ownerIds.map((ownerId, index) => createRelation({ kind: "owns", fromId: ownerId, toId: DISCOUNT_ID, text: "keeps the discount", place: createPlace(30 + index) }));
  const abstractionsFile = { ...createShopFile(), relations: [createWritesRelation(PRICING_ID, DISCOUNT_ID, 14), ...ownerships] };
  return createRunFolder({ abstractionsFile, documentLines: createShopSourceTextByPathMap().get("document.md") });
};

test("should write a pair as not asked, with the reason, when every step is left out and the check decides nothing", () => {
  // given
  const run = createRunOfTheOwnedDiscount([PRICING_ID]);

  // when
  const result = findResult(writeResults(run), "IM/changeInSeveralPlaces", DISCOUNT_ID);

  // then
  assert.equal(result.state, CheckState.NOT_ASKED);
  assert.equal(result.notCheckedReason.cause, "less than the check needs");
  assert.equal(result.steps.whoChangesTheOwnedData.state, "not asked");
});

test("should ask the writer which owner is right with no call when the text names 2 owners", () => {
  // given
  const run = createRunOfTheOwnedDiscount([PRICING_ID, CHECKOUT_ID]);

  // when
  const result = findResult(writeResults(run), "IM/changeInSeveralPlaces", DISCOUNT_ID);

  // then
  assert.equal(result.state, CheckState.TO_CONSIDER);
  assert.match(result.findings[0].claim, /Which 1 owns it\?$/);
});

test("should write a step left out by when as not asked, with the answers that when read", () => {
  // given
  const run = createRunOfTheRules({});

  // when
  const result = findResult(writeResults(run), "IM/decisionInSeveralPlaces", FREE_SHIPPING_ID);

  // then
  assert.equal(result.state, CheckState.PASS);
  assert.deepEqual(result.steps.repeatsOrContradicts, { state: "not asked", calls: [], answersRead: { whereElseItIsDecided: { samePoint: [] } } });
});

test("should ask the writer about a heading when no statement is expected and the name leads nowhere", () => {
  // given
  const run = createRunFolder(createCheckoutHeading());
  answerTheStages(run, createAnswerThatLeadsNowhere);

  // when
  const result = findResult(writeResults(run), "PF/misleadingName", CHECKOUT_HEADING_ID);

  // then
  assert.equal(result.state, CheckState.TO_CONSIDER);
  assert.equal(result.findings[0].claim, "Does the name checkout tell a reader what stands behind it?");
  assert.deepEqual(result.findings[0].citations.map(({ field }) => field), ["name"]);
});

test("should join 1 decision in 3 places into 1 finding under the first place", () => {
  // given
  const run = createRunOfTheRules(BOTH_OTHERS_BY_RULE_ID_MAP);

  // when
  writeResults(run);

  // then
  const { findings } = readFindingsFile(run.runFolder);
  assert.equal(findings.length, 1);
  assert.equal(findings[0].abstractionId, FREE_SHIPPING_ID);
  assert.deepEqual(findings[0].joinedAbstractionIds, [SHIPPING_BANNER_ID, BASKET_NOTE_ID]);
});

const createDecidersOfTheOnlyPlace = ([nameHere, nameElsewhere]) => ({ here: [createDecider(nameHere)], elsewhere: [{ place: 1, ...createDecider(nameElsewhere) }] });

test("should pass both decisions when only 1 side says that they contradict each other", () => {
  // given
  const run = createRunOfTheRules({ [SHIPPING_BANNER_ID]: [1] });

  // when
  const content = writeResults(run);

  // then
  assert.deepEqual([FREE_SHIPPING_ID, SHIPPING_BANNER_ID].map(abstractionId => findResult(content, "IM/decisionInSeveralPlaces", abstractionId).state), [CheckState.PASS, CheckState.PASS]);
  assert.deepEqual(readFindingsFile(run.runFolder).findings, []);
});

test("should stand under the first place also where only a later place failed", () => {
  // given
  const run = createRunFolder(createShippingRules());
  const deciderNamesByIdMap = { [FREE_SHIPPING_ID]: ["Cart", undefined], [SHIPPING_BANNER_ID]: ["Cart", "Basket page"] };
  answerTheStages(run, call => {
    const { abstractionId } = call.shownFields;
    if (call.label.startsWith("IM7 ")) return createDecidersOfTheOnlyPlace(deciderNamesByIdMap[abstractionId]);
    return createAnswerOfTheComparedRules(call, abstractionId === BASKET_NOTE_ID ? [] : [1], "repeats");
  });

  // when
  const content = writeResults(run);

  // then
  const { findings } = readFindingsFile(run.runFolder);
  assert.equal(findings[0].abstractionId, FREE_SHIPPING_ID);
  assert.deepEqual(findings[0].joinedAbstractionIds, [SHIPPING_BANNER_ID]);
  assert.equal(findResult(content, "IM/decisionInSeveralPlaces", FREE_SHIPPING_ID).state, CheckState.PASS);
});

test("should keep 2 findings that share a place where their check does not join findings", () => {
  // given
  const findings = ["a", "b"].map(abstractionId => createEntry({ abstractionId, checkId: "IM/changeInSeveralPlaces", citedIds: ["c"], joinsFindings: false, why: "w" }));

  // when
  const joined = joinTheFindings(findings);

  // then
  assert.deepEqual(joined.findings.map(finding => [finding.reportedAt.recordId, finding.joinedRecordIds]), [["a", []], ["b", []]]);
  assert.deepEqual(joined.takenIn, []);
});

test("should match a decided finding by a joined id", () => {
  // given
  const run = createRunOfTheRules(BOTH_OTHERS_BY_RULE_ID_MAP);
  const decision = createDecision({ abstractionId: BASKET_NOTE_ID });
  const decidedFile = writeDecidedFindingsFile(run.runFolder, [decision]);

  // when
  const content = writeResults(run, decidedFile);

  // then
  const [joinedFinding] = content.joinedFindings;
  assert.deepEqual(content.decidedFindings, [{ resultId: joinedFinding.id, decision }]);
});

const addAnotherAbstractionWithTheNameOf = (runFolder, abstractionId) => {
  const filePath = path.join(runFolder, "abstractions.json");
  const file = JSON.parse(fs.readFileSync(filePath, "utf8"));
  const otherId = `${abstractionId}-in-another-document`;
  file.abstractions.push({ ...file.abstractions.find(({ id }) => id === abstractionId), id: otherId });
  fs.writeFileSync(filePath, JSON.stringify(file));
  return otherId;
};

test("should match a decided finding of the scope name when the decision stands on another abstraction of the same name", () => {
  // given
  const run = createRunOfTheRules(BOTH_OTHERS_BY_RULE_ID_MAP);
  const idOfTheOtherAbstraction = addAnotherAbstractionWithTheNameOf(run.runFolder, FREE_SHIPPING_ID);
  const decidedFile = writeDecidedFindingsFile(run.runFolder, [createDecision({ scope: "name", abstractionId: idOfTheOtherAbstraction })]);

  // when
  const content = writeResults(run, decidedFile);

  // then
  assert.equal(content.decidedFindings.length, 1);
});

test("should refuse a file of decided findings with the scope item", () => {
  // given
  const run = createRunFolder(createShippingRules());
  const decidedFile = writeDecidedFindingsFile(run.runFolder, [createDecision({ scope: "item" })]);

  // when
  const writeTheResults = () => writeResults(run, decidedFile);

  // then
  assert.throws(writeTheResults, error => error instanceof ResultsStop && error.message.includes('has the scope "item", which is none of abstraction, name, section'));
});

test("should refuse a file of decided findings with a key outside its form", () => {
  // given
  const run = createRunFolder(createShippingRules());
  const decidedFile = writeDecidedFindingsFile(run.runFolder, [createDecision({ itemId: FREE_SHIPPING_ID })]);

  // when
  const writeTheResults = () => writeResults(run, decidedFile);

  // then
  assert.throws(writeTheResults, ResultsStop);
});

const writeFileOfDecidedFindings = (runFolder, content) => {
  const filePath = path.join(runFolder, "decided-findings.json");
  fs.writeFileSync(filePath, JSON.stringify(content));
  return filePath;
};

test("should refuse a file of decided findings when it holds no list", () => {
  // given
  const run = createRunFolder(createShippingRules());
  const decidedFile = writeFileOfDecidedFindings(run.runFolder, { version: 1, decided: createDecision() });

  // when
  const writeTheResults = () => writeResults(run, decidedFile);

  // then
  assert.throws(writeTheResults, error => error instanceof ResultsStop && error.message.includes('with a list in "decided"'));
});

test("should refuse a file of decided findings when its version is unknown", () => {
  // given
  const run = createRunFolder(createShippingRules());
  const unknownVersion = 2;
  const decidedFile = writeFileOfDecidedFindings(run.runFolder, { version: unknownVersion, decided: [createDecision()] });

  // when
  const writeTheResults = () => writeResults(run, decidedFile);

  // then
  assert.throws(writeTheResults, error => error instanceof ResultsStop && error.message.includes("has the version 2"));
});

test("should refuse a file of decided findings when a decision is no object", () => {
  // given
  const run = createRunFolder(createShippingRules());
  const decidedFile = writeDecidedFindingsFile(run.runFolder, [createDecision(), "the banner is a teaser"]);

  // when
  const writeTheResults = () => writeResults(run, decidedFile);

  // then
  assert.throws(writeTheResults, error => error instanceof ResultsStop && error.message.includes("decided[1] is no object"));
});

test("should refuse a file of decided findings when a decision misses a text", () => {
  // given
  const run = createRunFolder(createShippingRules());
  const decidedFile = writeDecidedFindingsFile(run.runFolder, [createDecision({ reason: " ", decidedBy: undefined })]);

  // when
  const writeTheResults = () => writeResults(run, decidedFile);

  // then
  assert.throws(writeTheResults, error => error instanceof ResultsStop && error.message.includes('needs a text in "reason", "decidedBy"'));
});

test("should leave a finding undecided when the decision of the scope name names no abstraction of the run", () => {
  // given
  const run = createRunOfTheRules(BOTH_OTHERS_BY_RULE_ID_MAP);
  const decidedFile = writeDecidedFindingsFile(run.runFolder, [createDecision({ scope: "name", abstractionId: "design:/returns" })]);

  // when
  const content = writeResults(run, decidedFile);

  // then
  assert.equal(readFindingsFile(run.runFolder).findings.length, 1);
  assert.deepEqual(content.decidedFindings, []);
});

test("should stop where a source changed after its hash was taken", () => {
  // given
  const run = createRunFolder(createShippingRules());
  fs.appendFileSync(path.join(run.runFolder, "document.md"), "\nan added line");

  // when
  const writeTheResults = () => writeResults(run);

  // then
  assert.throws(writeTheResults, AskStop);
});

test("should decide PF/misleadingName as 1 question from its only answer", async () => {
  // given
  const run = createRunOfThePartyRules(await readChecksOfTheSetup("setup-pf-as-1-question"));
  answerTheStages(run, () => ({ prediction: "Holds an order.", ...createVerdicts([3]), leads: true }));

  // when
  const result = findResult(writeResults(run), "PF/misleadingName", PARTY_ORDER_ID);

  // then
  assert.equal(result.state, CheckState.FAIL);
  assert.equal(result.findings[0].claim, "A reader of Party order expects: Holds an order. The source states: Balloon size.");
});

const runTheCheckoutWithTheChecks = checks => {
  const run = createRunFolder(createCheckoutFolder(), checks);
  answerTheStages(run, createAnswerOfTheCheckout);
  return run;
};

const RECORD_IDS_OF_THE_JOINS = Object.freeze(["a", "b", "c", "free-shipping", "shipping-fee", "gift-wrap", "wrap-fee", "island-orders", "similar-products-index", "bestseller-score"]);

const INDEXED_FILE_OF_THE_JOINS = new AbstractionsFile(createAbstractionsFile(RECORD_IDS_OF_THE_JOINS.map(id => createAbstraction({ id }))));

const createEntry = ({ abstractionId, checkId = "IM/decisionInSeveralPlaces", line = 4, citedIds = [abstractionId], joinsFindings = true, why, consider }) => ({
  joinsFindings,
  checkId,
  state: why === undefined ? "to consider" : "fail",
  target: { ids: [abstractionId] },
  reportedAt: { recordId: abstractionId },
  claim: why ?? consider,
  citations: citedIds.map(citedId => ({ field: "decision", recordId: citedId, place: { source: "document.md", fromLine: line, toLine: line } })),
});

function joinTheFindings(entries) {
  const findings = entries.map(({ joinsFindings, ...finding }, index) => new Finding({ ...finding, id: `F${index + 1}` }));
  let lastNumber = findings.length;
  const joiningCheckIds = new Set(entries.filter(entry => entry.joinsFindings).map(entry => entry.checkId));
  const { findingByIdMap, joinedFindings } = joinFindings(findings, { joiningCheckIds, indexedFile: INDEXED_FILE_OF_THE_JOINS, sourcePaths: ["document.md"], createNextId: () => `F${++lastNumber}` });
  const content = { checkResults: [{ findings: findings.map(({ id }) => findingByIdMap.get(id)) }], joinedFindings };
  const standingFindings = listStandingFindings(content, INDEXED_FILE_OF_THE_JOINS);
  return {
    findings: standingFindings.filter(finding => !finding.isAQuestion()),
    considerations: standingFindings.filter(finding => finding.isAQuestion()),
    takenIn: [...findingByIdMap.values()].filter(finding => finding.joinedInto !== undefined).map(finding => [finding.claim, findingByIdMap.get(finding.joinedInto).claim]),
  };
}

test("should leave a pair to consider with the question and the cited lines that decide returns", () => {
  // given
  const run = runTheCheckoutWithTheChecks(createChecksThatAskTheWriter(CHECKS_OF_THE_COGNITIVE_FAILURES, "UP/detailsAmongParts", "Does the checkout read the carts on its own?"));

  // when
  const content = writeResults(run);
  const result = findResult(content, "UP/detailsAmongParts", CHECKOUT_FOLDER_ID);

  // then
  assert.equal(result.state, CheckState.TO_CONSIDER);
  assert.equal(result.findings[0].claim, "Does the checkout read the carts on its own?");
  assert.deepEqual(result.findings[0].citations.map(({ place }) => place.fromLine), [5, 6]);
  const { findings, considerations } = readFindingsFile(run.runFolder);
  assert.deepEqual(findings, []);
  assert.deepEqual(considerations.map(consideration => consideration.checkId), ["UP/detailsAmongParts"]);
});

test("should stop when decide returns both a why and a question", () => {
  // given
  const run = runTheCheckoutWithTheChecks(createChecksWithTheDecision(CHECKS_OF_THE_COGNITIVE_FAILURES, "UP/detailsAmongParts", () => ({ why: "w", consider: "q?", cites: {} })));

  // when
  const writeTheResults = () => writeResults(run);

  // then
  assert.throws(writeTheResults, error => error instanceof ResultsStop && error.message.includes('with "why" and "consider" together'));
});

test("should stop when decide returns cites with neither a why nor a question", () => {
  // given
  const run = runTheCheckoutWithTheChecks(createChecksWithTheDecision(CHECKS_OF_THE_COGNITIVE_FAILURES, "UP/detailsAmongParts", () => ({ cites: {} })));

  // when
  const writeTheResults = () => writeResults(run);

  // then
  assert.throws(writeTheResults, error => error instanceof ResultsStop && error.message.includes('with none of "why", "consider"'));
});

test("should match a decided finding with a question to the writer", () => {
  // given
  const run = runTheCheckoutWithTheChecks(createChecksThatAskTheWriter(CHECKS_OF_THE_COGNITIVE_FAILURES, "UP/detailsAmongParts", "q?"));
  const decision = createDecision({ checkId: "UP/detailsAmongParts", abstractionId: CHECKOUT_FOLDER_ID });
  const decidedFile = writeDecidedFindingsFile(run.runFolder, [decision]);

  // when
  const content = writeResults(run, decidedFile);

  // then
  const [question] = findResult(content, "UP/detailsAmongParts", CHECKOUT_FOLDER_ID).findings;
  assert.deepEqual(content.decidedFindings, [{ resultId: question.id, decision }]);
});

test("should join 2 questions of a check that share a cited place", () => {
  // given
  const considerations = ["a", "b"].map(abstractionId => createEntry({ abstractionId, citedIds: ["a", "b"], consider: `${abstractionId}?` }));

  // when
  const joined = joinTheFindings(considerations);

  // then
  assert.deepEqual(joined.considerations.map(finding => [finding.reportedAt.recordId, finding.claim, finding.joinedRecordIds]), [["a", "a?", ["b"]]]);
  assert.deepEqual(joined.takenIn, [["a?", "a?"], ["b?", "a?"]]);
});

test("should keep 2 findings of 1 check apart when they cite 2 rules of 1 line", () => {
  // given
  const findings = [
    createEntry({ abstractionId: "free-shipping", citedIds: ["free-shipping", "shipping-fee"], why: "free or paid" }),
    createEntry({ abstractionId: "shipping-fee", citedIds: ["shipping-fee", "free-shipping"], why: "free or paid" }),
    createEntry({ abstractionId: "gift-wrap", citedIds: ["gift-wrap", "wrap-fee"], why: "wrapped or not" }),
  ];

  // when
  const joined = joinTheFindings(findings);

  // then
  assert.deepEqual(joined.findings.map(finding => [finding.reportedAt.recordId, finding.claim, finding.joinedRecordIds]), [["free-shipping", "free or paid", ["shipping-fee"]], ["gift-wrap", "wrapped or not", ["wrap-fee"]]]);
});

test("should state each contradiction when 1 rule contradicts 2 rules in 2 findings", () => {
  // given
  const findings = [
    createEntry({ abstractionId: "free-shipping", citedIds: ["free-shipping", "shipping-fee"], why: "free or paid." }),
    createEntry({ abstractionId: "island-orders", citedIds: ["island-orders", "free-shipping"], why: "free or never." }),
  ];

  // when
  const joined = joinTheFindings(findings);

  // then
  assert.deepEqual(joined.findings.map(({ claim }) => claim), ["free or paid. free or never."]);
});

test("should keep only the finding when a question of the same check shares its cited place", () => {
  // given
  const finding = createEntry({ abstractionId: "a", why: "w" });
  const consideration = createEntry({ abstractionId: "b", citedIds: ["b", "a"], consider: "q?" });

  // when
  const joined = joinTheFindings([finding, consideration]);

  // then
  assert.deepEqual(joined.considerations, []);
  assert.deepEqual(joined.findings.map(each => each.reportedAt.recordId), ["a"]);
  assert.deepEqual(joined.takenIn, [["q?", "w"]]);
});

test("should keep a question on other data when a finding of a check that joins no findings shares its cited place", () => {
  // given
  const finding = createEntry({ abstractionId: "similar-products-index", checkId: "IM/changeInSeveralPlaces", citedIds: ["c"], joinsFindings: false, why: "w" });
  const consideration = createEntry({ abstractionId: "bestseller-score", checkId: "IM/changeInSeveralPlaces", citedIds: ["c"], joinsFindings: false, consider: "q?" });

  // when
  const joined = joinTheFindings([finding, consideration]);

  // then
  assert.deepEqual(joined.findings.map(each => each.reportedAt.recordId), ["similar-products-index"]);
  assert.deepEqual(joined.considerations.map(each => each.reportedAt.recordId), ["bestseller-score"]);
  assert.deepEqual(joined.takenIn, []);
});

test("should keep a question when the finding at its cited place is of another check", () => {
  // given
  const finding = createEntry({ abstractionId: "a", checkId: "IM/changeInSeveralPlaces", why: "w" });
  const consideration = createEntry({ abstractionId: "a", consider: "q?" });

  // when
  const joined = joinTheFindings([finding, consideration]);

  // then
  assert.equal(joined.findings.length, 1);
  assert.equal(joined.considerations.length, 1);
  assert.deepEqual(joined.takenIn, []);
});

const DECIDER_NAMES_BY_OUTCOME = Object.freeze({ ownerStated: ["Cart"], twoDeciders: ["Cart", "Basket page"], nobody: [] });

const createDecider = name => ({ isNamed: name !== undefined, who: name ?? "" });

const createDeciders = ([nameHere, ...namesElsewhere]) => ({ here: [createDecider(nameHere)], elsewhere: [1, 2].map((place, index) => ({ place, ...createDecider(namesElsewhere[index]) })) });

const createAnswerOfTheRulesThatAgree = call => createAnswerOfTheComparedRules(call, [1, 2], "repeats");

const createRunOfTheRulesThatAgree = deciderNames => {
  const run = createRunFolder(createShippingRules());
  answerTheStages(run, call => {
    if (call.label.startsWith("IM7 ")) return createDeciders(deciderNames);
    return createAnswerOfTheRulesThatAgree(call);
  });
  return run;
};

for (const [outcome, state, findingCount, considerationCount] of [
  ["ownerStated", CheckState.PASS, 0, 0],
  ["twoDeciders", CheckState.FAIL, 1, 0],
  ["nobody", CheckState.PASS, 0, 0],
]) {
  test(`should give a repeated decision the result ${state} by the abstractions that the last step names`, () => {
    // given
    const run = createRunOfTheRulesThatAgree(DECIDER_NAMES_BY_OUTCOME[outcome]);

    // when
    const content = writeResults(run);

    // then
    assert.equal(findResult(content, "IM/decisionInSeveralPlaces", FREE_SHIPPING_ID).state, state);
    const { findings, considerations } = readFindingsFile(run.runFolder);
    assert.equal(findings.length, findingCount);
    assert.equal(considerations.length, considerationCount);
  });
}

test("should write who decides as not asked when the places give different answers", () => {
  // given
  const run = createRunOfTheRules(BOTH_OTHERS_BY_RULE_ID_MAP);

  // when
  const result = findResult(writeResults(run), "IM/decisionInSeveralPlaces", FREE_SHIPPING_ID);

  // then
  assert.equal(result.state, CheckState.FAIL);
  assert.equal(result.steps.whoDecidesIt.state, "not asked");
});

test("should leave a repeated decision not judged when the last step has no answer", () => {
  // given
  const run = createRunFolder(createShippingRules());
  answerTheStages(run, call => (call.label.startsWith("IM7 ") ? undefined : createAnswerOfTheRulesThatAgree(call)));

  // when
  const result = findResult(writeResults(run), "IM/decisionInSeveralPlaces", FREE_SHIPPING_ID);

  // then
  assert.equal(result.state, CheckState.NOT_JUDGED);
  assert.deepEqual(result.notCheckedReason.unansweredStepNames, ["whoDecidesIt"]);
});

test("should leave data of 2 writers not judged when the second step has no answer", () => {
  // given
  const documentLines = createShopSourceTextByPathMap().get("document.md");
  const run = createRunFolder({ abstractionsFile: createShopFile(), documentLines });
  const whoWritesTheSameData = { shared: [{ data: "the discount", writers: [1, 2] }] };
  answerTheStages(run, call => (call.label.startsWith("IM8 ") ? whoWritesTheSameData : undefined));

  // when
  const result = findResult(writeResults(run), "IM/changeInSeveralPlaces", DISCOUNT_ID);

  // then
  assert.equal(result.state, CheckState.NOT_JUDGED);
  assert.deepEqual(result.notCheckedReason.unansweredStepNames, ["whoChangesItWithoutTheOwner", "howLongEachWriterWrites"]);
});

test("should keep the state fail and name the missing answer when a finding stands beside a missing answer on another target", () => {
  // given
  const decideBoth = () => [{ why: "it holds 2 details", cites: { innerAbstractions: [1] } }, { unansweredAbstractionIds: [`${CHECKOUT_FOLDER_ID}/cartrepository`] }];
  const run = createRunFolder(createCheckoutFolder(), createChecksWithTheDecision(CHECKS_OF_THE_COGNITIVE_FAILURES, "UP/detailsAmongParts", decideBoth));
  answerTheStages(run, createAnswerOfTheCheckout);

  // when
  const result = findResult(writeResults(run), "UP/detailsAmongParts", CHECKOUT_FOLDER_ID);

  // then
  assert.deepEqual([result.state, result.unansweredTargets.map(({ ids }) => ids)], ["fail", [[`${CHECKOUT_FOLDER_ID}/cartrepository`]]]);
});
