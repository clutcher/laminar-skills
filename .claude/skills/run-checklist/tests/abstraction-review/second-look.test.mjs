import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createCheckoutFolder, createRunFolder, answerTheStages, createAnswerOfTheCheckout, createDecision, writeDecidedFindingsFile, readFindingsFile, readReport, findResult, CHECKS_OF_THE_COGNITIVE_FAILURES, CHECKOUT_FOLDER_ID, RESULTS_FOLDER, STAGE_COSTS } from "./resultsFixture.mjs";
import { ASK_SCRIPTS_FOLDER } from "./planFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";

const { findAnswer, listPendingCalls, saveAnswers } = await import(path.join(ASK_SCRIPTS_FOLDER, "AnswerFolder.mjs"));
const { GivenFiles } = await import(path.join(ASK_SCRIPTS_FOLDER, "GivenFiles.mjs"));
const { PlannedRun } = await import(path.join(ASK_SCRIPTS_FOLDER, "../cli/PlannedRun.mjs"));
const { EMPTY_SLOTS_OF_THE_RUN, readSlots } = await import(path.join(ASK_SCRIPTS_FOLDER, "../checks/Slots.mjs"));
const { DeclarationKey } = await import(path.join(ASK_SCRIPTS_FOLDER, "../checks/DeclarationKey.mjs"));
const { ResultsStop } = await import(path.join(RESULTS_FOLDER, "ResultsStop.mjs"));
const { estimateDollarsOfACall } = await import(path.join(ASK_SCRIPTS_FOLDER, "CostPlan.mjs"));
const { writeResultsOfTheRun } = await import(path.join(RESULTS_FOLDER, "../cli/ResultsWriting.mjs"));
const { runPlanCommand, runNextCommand, runResultsCommand } = await import(path.join(ASK_SCRIPTS_FOLDER, "../cli/LaterCommands.mjs"));

const NAME_CHECK = "PF/misleadingName";

const PARTS_CHECK = "UP/detailsAmongParts";

const SERVICE_ID = `${CHECKOUT_FOLDER_ID}/checkoutservice`;

const BASKET_FOLDER_ID = "design:/basket";

const FIRST_PART = { innerAbstractions: [1] };

const SECOND_PART = { innerAbstractions: [2] };

const STORAGE_LINE = { source: "document.md", line: 5, text: "- CartRepository" };

const createFailure = (why, cites = FIRST_PART, extra = {}) => ({ why, cites, ...extra });

const createQuestion = (consider, cites = SECOND_PART) => ({ consider, cites });

const createCoveredPath = outcome => ({ outcome, test: { place: STORAGE_LINE, shownName: "CheckoutTest.emptyCart", recordId: SERVICE_ID }, callingTestNames: ["CheckoutTest.pay"], cites: SECOND_PART });

function createChecks(decisionsByCheckIdMap, { joinsFindings = false, checkWithNoSecondLook } = {}) {
  return CHECKS_OF_THE_COGNITIVE_FAILURES.map(check => ({ ...check, joinsFindings, takesNoSecondLook: check.id === checkWithNoSecondLook, decide: (answers, fields) => decisionsByCheckIdMap[check.id]?.[fields.abstractionId] }));
}

const formatResult = result => `${result.id} ${result.claim ?? result.outcome}`;

const formatAttempt = ({ resultId, line, rule, reason }) => `${resultId} ${line} ${rule ?? ""} ${reason}`;

function createSlot(slotName, takeAnswer, extra = {}) {
  return {
    ask: `${slotName}-fake`,
    agentType: `fake-${slotName}`,
    agentText: `the agent of ${slotName}`,
    model: "haiku",
    effort: "low",
    answerSchema: { type: "object" },
    writeMessage: input => [
      `${slotName}: ${[input.finding, input.coveredPath, ...(input.findings ?? []), ...(input.coveredPaths ?? [])].filter(Boolean).map(formatResult).join(", ")}`,
      ...(input.attempts ?? []).map(formatAttempt),
    ].join("\n"),
    takeAnswer,
    ...extra,
  };
}

// The refuter refutes each result whose claim or outcome holds one of the words.
const createRefuter = (words, extra) => createSlot("refute", ({ finding, coveredPath }) => {
  const result = finding ?? coveredPath;
  return { isRefuted: words.some(word => (result.claim ?? result.outcome).includes(word)), line: "line 3", rule: "", reason: "the parts are named" };
}, extra);

const createVerifier = (rule, extra) => createSlot("verify", ({ findings, coveredPaths }) => {
  const findIdByWord = word => [...findings, ...coveredPaths].find(result => (result.claim ?? result.outcome).includes(word))?.id;
  return rule(findIdByWord);
}, extra);

const createAnswerFinder = (answerOfTheFinding, extra) => createSlot("answerQuestions", ({ findings }) => findings.map(finding => ({ resultId: finding.id, ...answerOfTheFinding(finding) })), extra);

function createCheckoutAndBasketFolders() {
  const { abstractionsFile, documentLines } = createCheckoutFolder();
  const basket = abstractionsFile.abstractions.map(abstraction => ({
    ...abstraction,
    id: abstraction.id.replace(CHECKOUT_FOLDER_ID, BASKET_FOLDER_ID),
    ...(abstraction.enclosingAbstractionId === undefined ? {} : { enclosingAbstractionId: BASKET_FOLDER_ID }),
  }));
  return { abstractionsFile: { ...abstractionsFile, abstractions: [...abstractionsFile.abstractions, ...basket] }, documentLines };
}

function createRun(decisionsByCheckIdMap, runSlots, { folder = createCheckoutFolder(), checks, ...checkOptions } = {}) {
  const run = createRunFolder(folder, checks ?? createChecks(decisionsByCheckIdMap, checkOptions));
  answerTheStages(run, createAnswerOfTheCheckout);
  const abstractionsFile = JSON.parse(fs.readFileSync(path.join(run.runFolder, "abstractions.json"), "utf8"));
  return {
    ...run,
    abstractionsFile,
    runSlots: { ...EMPTY_SLOTS_OF_THE_RUN, ...runSlots },
    givenFiles: new GivenFiles(run.runFolder),
    sourceRootFolder: path.resolve(run.runFolder, abstractionsFile.sourceRoot),
  };
}

const createPlannedRun = run => new PlannedRun(run.runFolder, undefined, run);

// Each stage of the second look is planned anew from the stored answers, as a run that is taken up again does it.
function answerTheSecondLook(run, { unansweredStages = [], lastStage } = {}) {
  const askedStages = [];
  const stages = createPlannedRun(run).listStages().filter(stage => typeof stage === "string");
  for (const stage of stages) {
    const calls = createPlannedRun(run).createCallsWithNoAnswer(stage);
    askedStages.push([stage, calls.length]);
    if (!unansweredStages.includes(stage)) saveAnswers(run.runFolder, calls, { answers: calls.map(({ callHash }) => ({ callHash, answer: {} })) });
    if (stage === lastStage) break;
  }
  return askedStages;
}

const writeResults = (run, decidedFindingsFile) => writeResultsOfTheRun(run.runFolder, { ...run, stageCosts: STAGE_COSTS, decidedFindingsFile });

function lookAgain(decisionsByCheckIdMap, runSlots, options) {
  const run = createRun(decisionsByCheckIdMap, runSlots, options);
  const askedStages = answerTheSecondLook(run);
  return { run, askedStages, content: writeResults(run), isAsked: stage => askedStages.some(([asked, count]) => asked === stage && count > 0) };
}

const listShownClaims = run => readFindingsFile(run.runFolder).findings.map(({ why }) => why);

const listEveryFinding = content => [...content.checkResults.flatMap(({ findings }) => findings), ...content.joinedFindings];

const findFinding = (content, claim) => listEveryFinding(content).find(finding => finding.claim === claim);

const listRulings = content => (content.verdicts ?? []).map(({ resultId, ruling }) => [resultId, ruling]);

const TWO_FAILURES = { [NAME_CHECK]: { [CHECKOUT_FOLDER_ID]: createFailure("the name hides the storage") }, [PARTS_CHECK]: { [CHECKOUT_FOLDER_ID]: createFailure("the storage has no name", SECOND_PART, { confidence: "moderate" }) } };

test("should ask nothing about a finding and list it nowhere when its check takes no second look", () => {
  // given
  const runSlots = { refute: createRefuter(["hides", "storage"]) };

  // when
  const { content, askedStages } = lookAgain(TWO_FAILURES, runSlots, { checkWithNoSecondLook: NAME_CHECK });

  // then
  assert.deepEqual(askedStages, [["refute", 1]]);
  assert.deepEqual(content.missingLooks.map(({ resultId }) => resultId), [findFinding(content, "the storage has no name").id]);
});

test("should not ask the verifier when the refuter refutes nothing", () => {
  // given
  const runSlots = { refute: createRefuter([]), verify: createVerifier(() => []) };

  // when
  const { isAsked, content, run } = lookAgain(TWO_FAILURES, runSlots);

  // then
  assert.equal(isAsked("verify"), false);
  assert.deepEqual(content.refutationAttempts.map(({ isRefuted, rule }) => [isRefuted, rule]), [[false, undefined], [false, undefined]]);
  assert.equal("verdicts" in content || "missingLooks" in content, false);
  assert.equal(listShownClaims(run).length, 2);
});

for (const [condition, verdict, expectedClaims, expectedConfidence] of [
  ["keeps a refuted finding", { ruling: "keep", fact: "the list names no storage" }, ["the name hides the storage", "the storage has no name"], "moderate"],
  ["rejects a refuted finding with a fact", { ruling: "reject", fact: "line 3 names it" }, ["the storage has no name"], "moderate"],
  ["rejects a refuted finding with no fact", { ruling: "reject", fact: " " }, ["the name hides the storage", "the storage has no name"], "moderate"],
]) {
  test(`should show what stands when the verifier ${condition}`, () => {
    // given
    const runSlots = { refute: createRefuter(["hides"]), verify: createVerifier(findId => [{ resultId: findId("hides"), ...verdict }]) };

    // when
    const { run, content } = lookAgain(TWO_FAILURES, runSlots);

    // then
    assert.deepEqual(listShownClaims(run), expectedClaims);
    assert.equal(findFinding(content, "the storage has no name").confidence, expectedConfidence);
    assert.deepEqual(listRulings(content), [[findFinding(content, "the name hides the storage").id, verdict.ruling]]);
    assert.equal(content.joinedFindings.length, 0);
  });
}

test("should drop and write down a verdict on no refuted result and a second verdict on 1 finding", () => {
  // given
  const verify = createVerifier(findId => [
    { resultId: "F99", ruling: "reject", fact: "no such line" },
    { resultId: findId("no name"), ruling: "reject", fact: "not refuted" },
    { resultId: findId("hides"), ruling: "keep", fact: "it hides it" },
    { resultId: findId("hides"), ruling: "reject", fact: "it does not" },
    { resultId: findId("hides"), ruling: "soften", fact: "" },
  ]);

  // when
  const { run, content } = lookAgain(TWO_FAILURES, { refute: createRefuter(["hides"]), verify });

  // then
  assert.equal(listShownClaims(run).length, 2);
  assert.deepEqual(content.verdicts.map(({ ruling }) => ruling), ["keep"]);
  assert.equal(content.droppedVerdicts.length, 4);
});

for (const [condition, stage, slotName] of [
  ["the refuter gives no answer", "refute", "refute"],
  ["the verifier gives no answer", "verify", "verify"],
]) {
  test(`should keep the finding and say that the look is missing when ${condition}`, () => {
    // given
    const run = createRun(TWO_FAILURES, { refute: createRefuter(["hides"]), verify: createVerifier(() => []) });

    // when
    answerTheSecondLook(run, { unansweredStages: [stage] });
    const content = writeResults(run);

    // then
    assert.equal(listShownClaims(run).length, 2);
    assert.deepEqual([...new Set(content.missingLooks.map(({ slot }) => slot))], [slotName]);
    assert.ok(readReport(run.runFolder).includes("## Not looked at again"));
  });
}

test("should ask only the verifier when a run is taken up again after the refuter answered", () => {
  // given
  const run = createRun(TWO_FAILURES, { refute: createRefuter(["hides"]), verify: createVerifier(findId => [{ resultId: findId("hides"), ruling: "keep", fact: "it does" }]) });
  answerTheSecondLook(run, { lastStage: "refute" });

  // when
  const askedStages = answerTheSecondLook(run);

  // then
  assert.deepEqual(askedStages, [["refute", 0], ["verify", 1]]);
});

const FOLDER_AND_SERVICE = {
  [NAME_CHECK]: { [CHECKOUT_FOLDER_ID]: createFailure("the name hides the storage", FIRST_PART, { confidence: "moderate", inChange: true }) },
  [PARTS_CHECK]: { [CHECKOUT_FOLDER_ID]: [createFailure("the storage has no name", SECOND_PART, { confidence: "low" }), createFailure("the payment has no name", FIRST_PART)] },
};

const createCombine = (findId, extra = {}) => ({ resultId: findId("hides"), ruling: "combine", fact: "1 storage", checkIds: [NAME_CHECK, PARTS_CHECK], summary: "the storage is  unnamed", ...extra });

test("should make 1 new finding when the verifier combines the findings of 2 checks", () => {
  // given
  const verify = createVerifier(findId => [createCombine(findId), { resultId: findId("hides"), ruling: "reject", fact: "line 3" }]);

  // when
  const { run, content } = lookAgain(FOLDER_AND_SERVICE, { refute: createRefuter(["hides"]), verify });

  // then
  const [combined] = content.joinedFindings;
  assert.deepEqual([combined.claim, combined.checkId, combined.state, combined.confidence, combined.inChange], ["the storage is unnamed", NAME_CHECK, "fail", "low", true]);
  assert.deepEqual(listEveryFinding(content).map(finding => finding.joinedInto), [combined.id, combined.id, combined.id, undefined]);
  assert.deepEqual(listShownClaims(run), ["the storage is unnamed"]);
});

test("should keep a combined finding outside the change and say what would confirm it when no member is on changed code", () => {
  // given
  const outsideTheChange = { inChange: false, confidence: "low" };
  const failures = {
    [NAME_CHECK]: { [CHECKOUT_FOLDER_ID]: createFailure("the name hides the storage", FIRST_PART, outsideTheChange) },
    [PARTS_CHECK]: { [CHECKOUT_FOLDER_ID]: createFailure("the storage has no name", SECOND_PART, outsideTheChange) },
  };
  const verify = createVerifier(findId => [createCombine(findId, { whatWouldConfirm: "Whether the storage is replaced next year." })]);

  // when
  const { content } = lookAgain(failures, { refute: createRefuter(["hides"]), verify });

  // then
  const [combined] = content.joinedFindings;
  assert.deepEqual([combined.inChange, combined.whatWouldConfirm], [false, "Whether the storage is replaced next year."]);
});

for (const [condition, extra] of [["names 1 check with 1 finding", { checkIds: [NAME_CHECK] }], ["gives no summary", { summary: "  " }]]) {
  test(`should leave each finding on its own when a combine ${condition}`, () => {
    // given
    const verify = createVerifier(findId => [createCombine(findId, extra)]);

    // when
    const { run, content } = lookAgain(FOLDER_AND_SERVICE, { refute: createRefuter(["hides"]), verify });

    // then
    assert.equal(listShownClaims(run).length, 3);
    assert.equal(content.joinedFindings.length, 0);
    assert.equal(content.droppedVerdicts.length, 1);
  });
}

test("should combine 2 findings of 1 check and take the first of 2 combines that name the check", () => {
  // given
  const verify = createVerifier(findId => [
    createCombine(findId, { resultId: findId("no name"), checkIds: [PARTS_CHECK], summary: "2 parts have no name" }),
    createCombine(findId, { resultId: findId("payment") }),
  ]);

  // when
  const { run, content } = lookAgain(FOLDER_AND_SERVICE, { refute: createRefuter(["payment", "no name"]), verify });

  // then
  assert.deepEqual(content.joinedFindings.map(({ claim }) => claim), ["2 parts have no name"]);
  assert.deepEqual(listShownClaims(run), ["the name hides the storage", "2 parts have no name"]);
});

test("should combine findings of 2 targets when groupResults puts them into 1 list", () => {
  // given
  const decisions = { [NAME_CHECK]: { [CHECKOUT_FOLDER_ID]: createFailure("the name hides the storage"), [BASKET_FOLDER_ID]: createFailure("the basket hides the storage") } };
  const verify = createVerifier(findId => [createCombine(findId, { checkIds: [NAME_CHECK] })], { groupResults: ({ findings }) => [findings.map(({ id }) => id)] });

  // when
  const { content } = lookAgain(decisions, { refute: createRefuter(["name hides"]), verify }, { folder: createCheckoutAndBasketFolders() });

  // then
  assert.deepEqual(content.joinedFindings.map(({ claim, target }) => [claim, target.ids]), [["the storage is unnamed", [CHECKOUT_FOLDER_ID]]]);
  assert.deepEqual(listEveryFinding(content).filter(({ joinedInto }) => joinedInto !== undefined).map(({ target }) => target.ids), [[CHECKOUT_FOLDER_ID], [BASKET_FOLDER_ID]]);
});

test("should combine a joined finding and leave its members at the join", () => {
  // given
  const decisions = {
    [NAME_CHECK]: { [CHECKOUT_FOLDER_ID]: createFailure("the name hides the storage") },
    [PARTS_CHECK]: { [CHECKOUT_FOLDER_ID]: [createFailure("the storage has no name"), createFailure("the payment has no name")] },
  };
  const verify = createVerifier(findId => [createCombine(findId)]);

  // when
  const { run, content } = lookAgain(decisions, { refute: createRefuter(["hides"]), verify }, { joinsFindings: true });

  // then
  const combined = content.joinedFindings.find(({ claim }) => claim === "the storage is unnamed");
  const joinedParts = content.joinedFindings.find(finding => finding.checkId === PARTS_CHECK && finding !== combined);
  assert.equal(joinedParts.joinedInto, combined.id);
  assert.equal(findFinding(content, "the payment has no name").joinedInto, joinedParts.id);
  assert.deepEqual(listShownClaims(run), ["the storage is unnamed"]);
});

for (const [condition, decidedCheckIds, expectedOpen] of [["1 of its checks is decided", [NAME_CHECK], 1], ["each of its checks is decided", [NAME_CHECK, PARTS_CHECK], 0]]) {
  test(`should ${expectedOpen === 1 ? "keep a combined finding open" : "show a combined finding as decided"} when ${condition}`, () => {
    // given
    const run = createRun(FOLDER_AND_SERVICE, { refute: createRefuter(["hides"]), verify: createVerifier(findId => [createCombine(findId)]) });
    answerTheSecondLook(run);
    const decided = decidedCheckIds.map(checkId => createDecision({ checkId, abstractionId: CHECKOUT_FOLDER_ID }));

    // when
    writeResults(run, writeDecidedFindingsFile(run.runFolder, decided));

    // then
    assert.equal(readFindingsFile(run.runFolder).findings.length, expectedOpen);
  });
}

const createLowering = findId => [{ resultId: findId("hides"), ruling: "lower", fact: "1 line is missing", confidence: "low", whatWouldConfirm: "a line that names the storage" }];

for (const [condition, answer, expectedClaims, expectedConfidence] of [
  ["proves it", { outcome: "proved", lines: [STORAGE_LINE] }, 2, undefined],
  ["clears it", { outcome: "cleared", lines: [STORAGE_LINE] }, 1, undefined],
  ["finds no line", { outcome: "open", openQuestion: "is there a line?" }, 2, "low"],
  ["quotes with a wrong line number", { outcome: "cleared", lines: [{ ...STORAGE_LINE, line: 2 }] }, 1, undefined],
  ["quotes a text that its file does not hold", { outcome: "cleared", lines: [{ ...STORAGE_LINE, text: "- PaymentRepository" }] }, 2, "low"],
  ["quotes a file that is not there", { outcome: "cleared", lines: [{ ...STORAGE_LINE, source: "missing.md" }] }, 2, "low"],
]) {
  test(`should ask the answer finder about a lowered finding and take what it ${condition}`, () => {
    // given
    const runSlots = { refute: createRefuter(["hides"]), verify: createVerifier(createLowering), answerQuestions: createAnswerFinder(() => answer) };
    const run = createRun(TWO_FAILURES, runSlots);

    // when
    const askedStages = answerTheSecondLook(run);
    const content = writeResults(run);

    // then
    assert.deepEqual(askedStages.map(([stage]) => stage), ["answerQuestions", "refute", "verify", "answerQuestions-2"]);
    assert.equal(askedStages.at(-1)[1], 1);
    assert.equal(listShownClaims(run).length, expectedClaims);
    const verdicts = content.verdicts.filter(({ ruling }) => ruling === "lower");
    assert.equal(verdicts.at(-1).whatWouldConfirm, answer.openQuestion ?? "a line that names the storage");
    assert.equal(findFinding(content, "the name hides the storage").confidence, undefined);
  });
}

for (const [condition, source, expectedClaims] of [
  ["stands under the source root and in no source of the run", "notes.md", 1],
  ["leaves the source root", "../outside-of-the-source-root.md", 2],
]) {
  test(`should ${expectedClaims === 1 ? "take" : "not take"} a quoted line when its file ${condition}`, () => {
    // given
    const answer = { outcome: "cleared", lines: [{ source, line: 1, text: "the cart is stored here" }] };
    const runSlots = { refute: createRefuter(["hides"]), verify: createVerifier(createLowering), answerQuestions: createAnswerFinder(() => answer) };
    const run = createRun(TWO_FAILURES, runSlots);
    fs.writeFileSync(path.join(run.sourceRootFolder, source), "the cart is stored here\n");

    // when
    answerTheSecondLook(run);
    writeResults(run);

    // then
    assert.equal(listShownClaims(run).length, expectedClaims);
  });
}

test("should leave the call of the verifier open and ask it again when its answer rules on no refuted result", () => {
  // given
  const verify = createVerifier(findId => [{ resultId: findId("no name"), ruling: "keep", fact: "not refuted" }, { resultId: findId("hides"), ruling: "soften" }]);
  const run = createRun(TWO_FAILURES, { refute: createRefuter(["hides"]), verify });
  answerTheSecondLook(run, { lastStage: "refute" });
  const calls = createPlannedRun(run).createCallsWithNoAnswer("verify");
  const answers = { answers: calls.map(({ callHash }) => ({ callHash, answer: {} })) };

  // when
  const { savedCallHashes, refusedCallHashes } = saveAnswers(run.runFolder, calls, answers, "first ask");
  const pendingCalls = listPendingCalls(run.runFolder, createPlannedRun(run).createCalls("verify"));

  // then
  assert.deepEqual([savedCallHashes.length, refusedCallHashes.length, pendingCalls.length], [0, 1, 1]);
});

test("should count an answer that rules on 1 refuted result and say that the look is missing on the other", () => {
  // given
  const verify = createVerifier(findId => [{ resultId: findId("hides"), ruling: "keep", fact: "it does" }]);

  // when
  const { content } = lookAgain(TWO_FAILURES, { refute: createRefuter(["hides", "no name"]), verify });

  // then
  assert.deepEqual(content.verdicts.map(({ ruling }) => ruling), ["keep"]);
  assert.deepEqual(content.missingLooks, [{ resultId: findFinding(content, "the storage has no name").id, slot: "verify" }]);
});

test("should combine the finding that the verdict names with the findings of the 1 other check that it names", () => {
  // given
  const verify = createVerifier(findId => [createCombine(findId, { checkIds: [PARTS_CHECK] })]);

  // when
  const { content, run } = lookAgain(FOLDER_AND_SERVICE, { refute: createRefuter(["hides"]), verify });

  // then
  assert.deepEqual(listShownClaims(run), ["the storage is unnamed"]);
  assert.equal(content.droppedVerdicts, undefined);
});

test("should order the members of a combine by the order of the checks when the verdict names a finding of a later check", () => {
  // given
  const decisions = {
    [NAME_CHECK]: { [BASKET_FOLDER_ID]: createFailure("the basket hides the storage") },
    [PARTS_CHECK]: { [CHECKOUT_FOLDER_ID]: createFailure("the payment has no name") },
  };
  const verify = createVerifier(findId => [createCombine(findId, { resultId: findId("payment"), checkIds: [NAME_CHECK] })], { groupResults: ({ findings }) => [findings.map(({ id }) => id)] });

  // when
  const { content } = lookAgain(decisions, { refute: createRefuter(["payment"]), verify }, { folder: createCheckoutAndBasketFolders() });

  // then
  const [combined] = content.joinedFindings;
  assert.deepEqual([combined.checkId, combined.target.ids, combined.joinedRecordIds], [NAME_CHECK, [BASKET_FOLDER_ID], [CHECKOUT_FOLDER_ID]]);
});

for (const model of ["sonnet", "opus"]) {
  test(`should price the calls of a slot on ${model} with the averages of the calls on sonnet`, () => {
    // given
    const run = createRun(TWO_FAILURES, { verify: createVerifier(() => [], { model }) });
    const sonnetAverages = { newTokens: 4_620, outputTokens: 560, cacheReadTokens: 21_190 };

    // when
    const { calls, dollars } = createPlannedRun(run).estimateCosts().find(cost => cost.stage === "verify");

    // then
    assert.equal(dollars, calls * estimateDollarsOfACall(model, sonnetAverages));
  });
}

const ONE_QUESTION = { [NAME_CHECK]: { [CHECKOUT_FOLDER_ID]: createQuestion("is it a shop?") } };

for (const [condition, answer, expectedFindings, expectedConsiderations, isRefuterAsked] of [
  ["proves it", { outcome: "proved", lines: [STORAGE_LINE] }, 1, 0, true],
  ["clears it", { outcome: "cleared", lines: [STORAGE_LINE] }, 0, 0, false],
  ["leaves it open", { outcome: "open" }, 0, 1, false],
  ["proves it with no line", { outcome: "proved", lines: [] }, 0, 1, false],
]) {
  test(`should close, keep or raise a question when the answer finder ${condition}`, () => {
    // given
    const refute = createRefuter([], { writeMessage: ({ finding, foundLines }) => `refute ${finding.id} ${foundLines.map(({ text }) => text).join()}` });

    // when
    const { run, isAsked } = lookAgain(ONE_QUESTION, { answerQuestions: createAnswerFinder(() => answer), refute });

    // then
    const shown = readFindingsFile(run.runFolder);
    assert.deepEqual([shown.findings.length, shown.considerations.length, isAsked("refute")], [expectedFindings, expectedConsiderations, isRefuterAsked]);
  });
}

const ONE_PATH = { [NAME_CHECK]: { [CHECKOUT_FOLDER_ID]: createCoveredPath("an empty cart is refused") } };

for (const [condition, ruling, expectedRulings] of [
  ["rejects it", "reject", [["C1", "reject"]]],
  ["lowers it", "lower", [["C1", "keep"]]],
  ["combines it", "combine", [["C1", "keep"]]],
]) {
  test(`should look at a covered path again and keep it unless it is rejected when the verifier ${condition}`, () => {
    // given
    const verify = createVerifier(findId => [{ resultId: findId("empty cart"), ruling, fact: "no test calls it" }]);

    // when
    const { content } = lookAgain(ONE_PATH, { refute: createRefuter(["empty cart"]), verify });

    // then
    const result = findResult(content, NAME_CHECK, CHECKOUT_FOLDER_ID);
    assert.deepEqual([result.state, result.coveredPaths.map(({ id, outcome }) => [id, outcome])], ["pass", [["C1", "an empty cart is refused"]]]);
    assert.deepEqual(listRulings(content), expectedRulings);
    assert.equal("droppedVerdicts" in content, false);
    assert.equal("missingLooks" in content, false);
  });
}

test("should ask 1 time for 2 findings with 1 equal message and give each its own attempt", () => {
  // given
  const refute = createRefuter(["storage"], { writeMessage: () => "refute the same" });

  // when
  const { askedStages, content } = lookAgain(TWO_FAILURES, { refute });

  // then
  assert.deepEqual(askedStages, [["refute", 1]]);
  assert.equal(content.refutationAttempts.length, 2);
});

test("should ask again when the file of a slot changes", () => {
  // given
  let rules = "a finding names a part";
  const refute = createRefuter([], { writeFile: ({ finding }) => `${finding.claim}\n${rules}`, writeMessage: ({ filePath }) => `Read ${filePath}` });
  const run = createRun(TWO_FAILURES, { refute });
  answerTheSecondLook(run);

  // when
  rules = "a finding names a place";
  const askedStages = answerTheSecondLook(run);

  // then
  assert.deepEqual(askedStages, [["refute", 2]]);
});

for (const [condition, slot, words] of [
  ["writes a file that its message does not name", createRefuter([], { writeFile: () => "the rules", writeMessage: () => "Read the rules" }), "its message does not name it"],
  ["returns an attempt with no reason", createSlot("refute", () => ({ isRefuted: true, line: "3" })), "with reason undefined"],
  ["returns an attempt with an unknown key", createSlot("refute", () => ({ isRefuted: true, line: "3", reason: "x", verdict: "reject" })), 'with the key "verdict"'],
]) {
  test(`should stop and say what to do when the refuter ${condition}`, () => {
    // when
    const look = () => lookAgain(TWO_FAILURES, { refute: slot });

    // then
    assert.throws(look, error => error instanceof ResultsStop && error.message.includes(words));
  });
}

test("should stop when groupResults does not hold each result 1 time", () => {
  // given
  const verify = createVerifier(() => [], { groupResults: ({ findings }) => [[findings[0].id]] });

  // when
  const look = () => lookAgain(TWO_FAILURES, { refute: createRefuter(["hides"]), verify });

  // then
  assert.throws(look, error => error instanceof ResultsStop && error.message.includes("each id it was given 1 time"));
});

test("should call the verifier 1 time on a list with 1 refuted result and give it every attempt of the list", () => {
  // given
  const attemptsOfTheCalls = [];
  const verify = createVerifier(() => [], {
    writeMessage: ({ findings, attempts }) => {
      attemptsOfTheCalls.push(attempts.map(({ isRefuted }) => isRefuted));
      return [`verify ${findings.map(formatResult).join(", ")}`, ...attempts.map(formatAttempt)].join("\n");
    },
  });

  // when
  const { askedStages } = lookAgain(TWO_FAILURES, { refute: createRefuter(["hides"]), verify });

  // then
  assert.deepEqual(askedStages, [["refute", 2], ["verify", 1]]);
  assert.deepEqual(attemptsOfTheCalls.at(-1), [true, false]);
});

test("should give the refuter a proved question with the found line and no finding that a join took in", () => {
  // given
  const messages = [];
  const refute = createRefuter([], {
    writeMessage: ({ finding, foundLines }) => {
      messages.push(`${finding.claim} | ${foundLines.map(({ text }) => text).join()}`);
      return messages.at(-1);
    },
  });
  const decisions = { [NAME_CHECK]: { [CHECKOUT_FOLDER_ID]: createQuestion("is it a shop?") }, [PARTS_CHECK]: { [CHECKOUT_FOLDER_ID]: [createFailure("the storage has no name"), createFailure("the payment has no name")] } };

  // when
  lookAgain(decisions, { refute, answerQuestions: createAnswerFinder(() => ({ outcome: "proved", lines: [STORAGE_LINE] })) }, { joinsFindings: true });

  // then
  assert.deepEqual([...new Set(messages)].sort(), ["is it a shop? | - CartRepository", "the storage has no name | "]);
});

test("should name the ids of its results and no target in a call of the refuter or the verifier", () => {
  // given
  const run = createRun(TWO_FAILURES, { refute: createRefuter(["hides"]), verify: createVerifier(() => []) });
  const listCalls = stage => createPlannedRun(run).createCallsWithNoAnswer(stage).map(({ resultIds, target }) => [resultIds.length, target]);

  // when
  const refuterCalls = listCalls("refute");
  answerTheSecondLook(run, { lastStage: "refute" });
  const verifierCalls = listCalls("verify");

  // then
  assert.deepEqual([refuterCalls, verifierCalls], [[[1, undefined], [1, undefined]], [[2, undefined]]]);
});

test("should show a covered path beside the findings of its result and in no list of findings", () => {
  // given
  const decisions = { [NAME_CHECK]: { [CHECKOUT_FOLDER_ID]: [createFailure("the name hides the storage"), createCoveredPath("an empty cart is refused")] } };

  // when
  const { run, content } = lookAgain(decisions, {});

  // then
  const result = findResult(content, NAME_CHECK, CHECKOUT_FOLDER_ID);
  assert.deepEqual([result.state, result.findings.length, result.coveredPaths.length, listShownClaims(run).length], ["fail", 1, 1, 1]);
  assert.equal(result.coveredPaths[0].test.shownName, "CheckoutTest.emptyCart");
});

const createDeclaredSlot = extra => ({ ask: "PF80-refute", model: "haiku", effort: "low", writeMessage: () => "m", takeAnswer: () => undefined, ...extra });

for (const [condition, declared, words] of [
  ["gives an agent, an answer schema and a file", { agent: "laminar:review-refuter", answerSchema: { type: "object" }, writeFile: () => "f" }, undefined],
  ["gives both forms of an answer", { answer: { words: { type: "text", words: 8 } }, answerSchema: { type: "object" } }, "exactly 1 of them"],
  ["gives no form of an answer", {}, "exactly 1 of them"],
  ["groups results, which the refuter cannot", { answerSchema: { type: "object" }, groupResults: () => [] }, "groupResults"],
]) {
  test(`should read or refuse a slot of the refuter when it ${condition}`, () => {
    // when
    const read = () => readSlots({ refute: createDeclaredSlot(declared) }, ["refute"], new DeclarationKey("Run.mjs"));

    // then
    if (words === undefined) assert.deepEqual(Object.keys(read().refute).filter(key => key in declared), Object.keys(declared));
    else assert.throws(read, error => error.message.includes(words));
  });
}

const listShownFindings = run => {
  const { findings, considerations } = readFindingsFile(run.runFolder);
  return { findings, considerations };
};

const PROVING_FINDER = () => createAnswerFinder(() => ({ outcome: "proved", lines: [STORAGE_LINE] }));

const QUESTION_WITH_ITS_CLAIM = { [NAME_CHECK]: { [CHECKOUT_FOLDER_ID]: { ...createQuestion("is it a shop?"), claimWhenProved: "the name hides the shop" } } };

test("should say the claim of a proved question and give it to the refuter when decide gives claimWhenProved", () => {
  // given
  const refute = createRefuter([]);

  // when
  const { run, content } = lookAgain(QUESTION_WITH_ITS_CLAIM, { answerQuestions: PROVING_FINDER(), refute });

  // then
  assert.deepEqual(listShownClaims(run), ["the name hides the shop"]);
  assert.ok(content.slotCalls.some(({ slot }) => slot === "refute"));
  assert.equal(findFinding(content, "is it a shop?").claimWhenProved, "the name hides the shop");
});

test("should write the open question as what would confirm when the answer finder finds nothing on a question", () => {
  // given
  const runSlots = { answerQuestions: createAnswerFinder(() => ({ outcome: "open", openQuestion: "is there a line?" })) };

  // when
  const { run } = lookAgain(ONE_QUESTION, runSlots);

  // then
  const [consideration] = listShownFindings(run).considerations;
  assert.equal(consideration.consider, "is there a line?");
  assert.ok(readReport(run.runFolder).includes("is there a line?"));
});

const EXISTING_CODE_START = "The change did not touch this code.";
const { EXISTING_CODE_QUESTION } = await import("../../../../../plugins/laminar/skills/review/scripts/review/render/verdicts/SettledFindings.mjs");

for (const [condition, decisions, runSlots] of [
  ["a verdict that keeps it gives inChange false", TWO_FAILURES, { refute: createRefuter(["hides"]), verify: createVerifier(findId => [{ resultId: findId("hides"), ruling: "keep", fact: "it does", inChange: false }]) }],
  ["the check gives inChange false", { [NAME_CHECK]: { [CHECKOUT_FOLDER_ID]: createFailure("the name hides the storage", FIRST_PART, { inChange: false }) } }, {}],
  ["the finder proves a question whose check gives inChange false", { [NAME_CHECK]: { [CHECKOUT_FOLDER_ID]: { ...createQuestion("is it a shop?"), inChange: false } } }, { answerQuestions: PROVING_FINDER() }],
]) {
  test(`should show a finding among the questions when ${condition}`, () => {
    // given
    const run = createRun(decisions, runSlots);
    answerTheSecondLook(run);

    // when
    writeResults(run);

    // then
    assert.ok(listShownFindings(run).considerations.some(({ consider }) => consider.startsWith(`${EXISTING_CODE_QUESTION} Found: `)));
    assert.ok(listShownFindings(run).findings.every(({ why }) => !why.includes("hides the storage") && !why.includes("shop")));
  });
}

test("should drop the second verdict on 1 finding when the first is a combine", () => {
  // given
  const verify = createVerifier(findId => [createCombine(findId), { resultId: findId("hides"), ruling: "reject", fact: "line 3" }]);

  // when
  const { content } = lookAgain(FOLDER_AND_SERVICE, { refute: createRefuter(["hides"]), verify });

  // then
  assert.deepEqual(content.verdicts.map(({ ruling }) => ruling), ["combine"]);
  assert.equal(content.droppedVerdicts.length, 1);
});

for (const [condition, line, text, isStanding] of [
  ["gives a line number off by 1", 4, "- CartRepository", true],
  ["quotes 2 lines", 5, "- CartRepository\n- PaymentGateway", false],
  ["names the file with ./", 5, "- CartRepository", true],
  ["quotes 1 character of the line", 5, "C", false],
]) {
  test(`should check a quoted line as the answer finder of the code review does when it ${condition}`, () => {
    // given
    const source = condition === "names the file with ./" ? "./document.md" : "document.md";
    const run = createRun(ONE_QUESTION, { answerQuestions: createAnswerFinder(() => ({ outcome: "proved", lines: [{ source, line, text }] })) });
    answerTheSecondLook(run);

    // when
    writeResults(run);

    // then
    assert.equal(listShownFindings(run).findings.length, isStanding ? 1 : 0);
  });
}

const createLoweringAndCombine = findId => [
  { resultId: findId("payment"), ruling: "lower", fact: "1 line is missing", confidence: "low", whatWouldConfirm: "a line of the payment" },
  createCombine(findId, { checkIds: [PARTS_CHECK] }),
];

const NAME_AND_PAYMENT = {
  [NAME_CHECK]: { [CHECKOUT_FOLDER_ID]: createFailure("the name hides the storage") },
  [PARTS_CHECK]: { [CHECKOUT_FOLDER_ID]: createFailure("the payment has no name", FIRST_PART) },
};

for (const [condition, outcome, expectedClaims] of [
  ["leaves it open", "open", ["the storage is unnamed"]],
  ["clears it", "cleared", ["the name hides the storage"]],
]) {
  test(`should ask about a lowered finding that a combine names and then combine when the finder ${condition}`, () => {
    // given
    const runSlots = { refute: createRefuter(["payment", "hides"]), verify: createVerifier(createLoweringAndCombine), answerQuestions: createAnswerFinder(() => ({ outcome, ...(outcome === "open" ? {} : { lines: [STORAGE_LINE] }) })) };

    // when
    const { run, isAsked } = lookAgain(NAME_AND_PAYMENT, runSlots);

    // then
    assert.equal(isAsked("answerQuestions-2"), true);
    assert.deepEqual(listShownClaims(run), expectedClaims);
  });
}

const ONE_PATH_WITH_ITS_CLAIM = { [NAME_CHECK]: { [CHECKOUT_FOLDER_ID]: { ...createCoveredPath("an empty cart is refused"), claimWhenRejected: "no test refuses an empty cart" } } };

const REJECTING_SLOTS = () => ({ refute: createRefuter(["empty cart"]), verify: createVerifier(findId => [{ resultId: findId("empty cart"), ruling: "reject", fact: "no test calls it" }]) });

test("should report a finding when the verifier rejects a covered path that says its claim", () => {
  // when
  const { run, content } = lookAgain(ONE_PATH_WITH_ITS_CLAIM, REJECTING_SLOTS());

  // then
  const result = findResult(content, NAME_CHECK, CHECKOUT_FOLDER_ID);
  assert.deepEqual([result.state, result.findings.map(({ claim }) => claim), listShownClaims(run)], ["fail", ["no test refuses an empty cart"], ["no test refuses an empty cart"]]);
});

test("should name a path as not covered with the fact when the rejected path says no claim", () => {
  // when
  const { run } = lookAgain(ONE_PATH, REJECTING_SLOTS());

  // then
  const report = readReport(run.runFolder);
  assert.ok(report.includes("## Found not covered"));
  assert.ok(report.includes("an empty cart is refused") && report.includes("no test calls it"));
});

const listClaimsAndOutcomes = ({ findings, coveredPaths }) => [findings.map(({ claim }) => claim), coveredPaths.map(({ outcome }) => outcome)];

const createListeningRefuter = lists => createRefuter([], {
  writeMessage: input => {
    lists.push(listClaimsAndOutcomes(input));
    return `refute ${formatResult(input.finding ?? input.coveredPath)}`;
  },
});

const FAILURES_AND_A_PATH = { [NAME_CHECK]: { [CHECKOUT_FOLDER_ID]: createFailure("the name hides the storage") }, [PARTS_CHECK]: { [CHECKOUT_FOLDER_ID]: [createFailure("the storage has no name", SECOND_PART), createCoveredPath("an empty cart is refused")] } };

test("should give the refuter every result of the record beside its own result when no slot groups them", () => {
  // given
  const lists = [];

  // when
  lookAgain(FAILURES_AND_A_PATH, { refute: createListeningRefuter(lists) });

  // then
  const everyResult = [["the name hides the storage", "the storage has no name"], ["an empty cart is refused"]];
  assert.ok(lists.length >= 3);
  assert.deepEqual(lists.slice(0, 3), [everyResult, everyResult, everyResult]);
});

test("should give the refuter the list that groupResults of the verifier makes", () => {
  // given
  const lists = [];
  const verify = createVerifier(() => [], { groupResults: ({ findings, coveredPaths }) => [...findings, ...coveredPaths].map(({ id }) => [id]) });

  // when
  lookAgain(TWO_FAILURES, { refute: createListeningRefuter(lists), verify });

  // then
  assert.deepEqual(lists.slice(0, 2), [[["the name hides the storage"], []], [["the storage has no name"], []]]);
});

test("should give the answer finder the results of the list of a lowered finding beside the finding it asks about", () => {
  // given
  const inputs = [];
  const answerQuestions = createAnswerFinder(() => ({ outcome: "open" }), {
    writeMessage: input => {
      inputs.push(input);
      return `finder ${input.findings.map(formatResult).join(", ")}`;
    },
  });

  // when
  lookAgain(TWO_FAILURES, { refute: createRefuter(["hides"]), verify: createVerifier(createLowering), answerQuestions });

  // then
  const { findings, findingsOfTheList, coveredPathsOfTheList } = inputs.at(-1);
  assert.deepEqual(findings.map(({ claim }) => claim), ["the name hides the storage"]);
  assert.deepEqual(findingsOfTheList.map(({ claim }) => claim), ["the name hides the storage", "the storage has no name"]);
  assert.deepEqual(coveredPathsOfTheList, []);
});

const REASON = "The merge leaves it out.";

const leaveOutTheStorage = input => ((input.finding?.claim ?? "").includes("no name") ? { leftOutBecause: REASON } : undefined);

for (const [functionName, extra] of [
  ["writeFile", { writeFile: input => leaveOutTheStorage(input) ?? "a file", writeMessage: ({ finding, filePath }) => `${formatResult(finding)} ${filePath}` }],
  ["writeMessage", { writeMessage: input => leaveOutTheStorage(input) ?? formatResult(input.finding) }],
]) {
  test(`should list a finding with the reason when ${functionName} of the refuter says why it leaves it out`, () => {
    // when
    const { run, content, askedStages } = lookAgain(TWO_FAILURES, { refute: createRefuter([], extra) });

    // then
    assert.deepEqual(askedStages, [["refute", 1]]);
    assert.deepEqual(content.missingLooks.map(({ slot, leftOutBecause }) => [slot, leftOutBecause]), [["refute", REASON]]);
    assert.ok(readReport(run.runFolder).includes(`finding "the storage has no name" · no call of refute: ${REASON}`));
  });
}

test("should list a question with the reason when the answer finder says why it leaves it out", () => {
  // given
  const answerQuestions = createAnswerFinder(() => ({ outcome: "open" }), { writeMessage: () => ({ leftOutBecause: REASON }) });

  // when
  const { run } = lookAgain(ONE_QUESTION, { answerQuestions });

  // then
  assert.ok(readReport(run.runFolder).includes(`finding "is it a shop?" · no call of answerQuestions: ${REASON}`));
});

test("should list a refuted finding with the reason when the verifier says why it leaves it out", () => {
  // given
  const verify = createVerifier(() => [], { writeMessage: () => ({ leftOutBecause: REASON }) });

  // when
  const { run, content } = lookAgain(TWO_FAILURES, { refute: createRefuter(["hides"]), verify });

  // then
  assert.deepEqual(content.missingLooks.map(({ slot, leftOutBecause }) => [slot, leftOutBecause]), [["verify", REASON]]);
  assert.ok(readReport(run.runFolder).includes(`finding "the name hides the storage" · no call of verify: ${REASON}`));
});

test("should count a rejected finding in the report and name it with its fact in findings.json only", () => {
  // given
  const verify = createVerifier(findId => [{ resultId: findId("hides"), ruling: "reject", fact: "the class states its storage" }]);

  // when
  const { run } = lookAgain(TWO_FAILURES, { refute: createRefuter(["hides"]), verify });

  // then
  const report = readReport(run.runFolder);
  const { findings, rejectedFindings } = readFindingsFile(run.runFolder);
  assert.match(report, /1 finding\(s\), 0 to consider, 1 rejected, /);
  assert.ok(!report.includes("the name hides the storage"));
  assert.equal(findings.length, 1);
  assert.deepEqual(rejectedFindings.map(({ finding, fact }) => [finding.why, fact]), [["the name hides the storage", "the class states its storage"]]);
});

test("should not list a member of a combine as rejected", () => {
  // given
  const verify = createVerifier(findId => [createCombine(findId), { resultId: findId("has no name"), ruling: "reject", fact: "line 3" }]);

  // when
  const { run } = lookAgain(FOLDER_AND_SERVICE, { refute: createRefuter(["hides", "has no name"]), verify });

  // then
  assert.ok(!("rejectedFindings" in readFindingsFile(run.runFolder)));
  assert.ok(!readReport(run.runFolder).includes("rejected"));
});

test("should write no list of rejected findings and no count of them when the second look rejects none", () => {
  // when
  const { run } = lookAgain(TWO_FAILURES, { refute: createRefuter([]) });

  // then
  assert.ok(!readReport(run.runFolder).includes("rejected"));
  assert.ok(!("rejectedFindings" in readFindingsFile(run.runFolder)));
});

test("should name each finding without a look with its claim and its slot and mark it in findings.json", () => {
  // given
  const run = createRun(TWO_FAILURES, { refute: createRefuter(["hides"]), verify: createVerifier(() => []) });
  answerTheSecondLook(run, { unansweredStages: ["refute"] });

  // when
  writeResults(run);

  // then
  const report = readReport(run.runFolder);
  assert.ok(report.includes('finding "the name hides the storage" · no answer of refute'));
  assert.ok(report.includes('finding "the storage has no name" · no answer of refute'));
  assert.deepEqual(listShownFindings(run).findings.map(({ missingLooks }) => missingLooks), [["refute"], ["refute"]]);
});

test("should list a refuted finding as not verified when no slot verifies", () => {
  // when
  const { run } = lookAgain(TWO_FAILURES, { refute: createRefuter(["hides"]) });

  // then
  assert.ok(readReport(run.runFolder).includes('finding "the name hides the storage" · refuted and not verified'));
  assert.deepEqual(listShownFindings(run).findings.map(({ missingLooks }) => missingLooks), [["verify"], undefined]);
});

test("should not list a member of a combine as not looked at", () => {
  // given
  const run = createRun(FOLDER_AND_SERVICE, { refute: createRefuter(["hides"]), verify: createVerifier(findId => [createCombine(findId)]) });
  answerTheSecondLook(run);
  const content = writeResults(run);

  // then
  assert.equal(content.missingLooks, undefined);
  assert.equal(readReport(run.runFolder).includes("Not looked at again"), false);
});

test("should take the combine of the finding with the lower number first", () => {
  // given
  const verify = createVerifier(findId => [
    createCombine(findId, { resultId: findId("payment"), checkIds: [NAME_CHECK], summary: "the combine of the payment" }),
    createCombine(findId, { summary: "the combine of the name" }),
  ]);

  // when
  const { content } = lookAgain(FOLDER_AND_SERVICE, { refute: createRefuter(["payment", "hides"]), verify });

  // then
  assert.deepEqual(content.joinedFindings.map(({ claim }) => claim), ["the combine of the name"]);
});

test("should combine only the findings that a combine names as its members when a third finding has the same check", () => {
  // given
  const decisions = { [NAME_CHECK]: { [CHECKOUT_FOLDER_ID]: ["the name hides the storage", "the name hides the payment", "the name hides the basket"].flatMap(claim => createFailure(claim)) } };
  const verify = createVerifier(findId => [createCombine(findId, { resultId: findId("storage"), checkIds: undefined, memberIds: [findId("payment")] })]);

  // when
  const { content } = lookAgain(decisions, { refute: createRefuter(["storage"]), verify });

  // then
  const joinedClaims = listEveryFinding(content).filter(({ joinedInto }) => joinedInto !== undefined).map(({ claim }) => claim);
  assert.deepEqual(joinedClaims.sort(), ["the name hides the payment", "the name hides the storage"]);
});

test("should take the combine of the finding that stands first in the list of the verifier when its number is higher", () => {
  // given
  const verify = createVerifier(findId => [
    createCombine(findId, { summary: "the combine of the name" }),
    createCombine(findId, { resultId: findId("payment"), checkIds: [NAME_CHECK], summary: "the combine of the payment" }),
  ], { groupResults: ({ findings }) => [findings.map(({ id }) => id).reverse()] });

  // when
  const { content } = lookAgain(FOLDER_AND_SERVICE, { refute: createRefuter(["payment", "hides"]), verify });

  // then
  assert.deepEqual(content.joinedFindings.map(({ claim }) => claim), ["the combine of the payment"]);
});

test("should show the confidence and what would confirm when a verdict lowers a finding", () => {
  // when
  const { run } = lookAgain(TWO_FAILURES, { refute: createRefuter(["hides"]), verify: createVerifier(createLowering) });

  // then
  const [lowered] = listShownFindings(run).findings;
  assert.deepEqual([lowered.confidence, lowered.whatWouldConfirm], ["low", "a line that names the storage"]);
  assert.ok(readReport(run.runFolder).includes("- To confirm: a line that names the storage"));
});

test("should keep a finding as it is when a lowering names no confidence below the highest", () => {
  // given
  const verify = createVerifier(findId => [{ resultId: findId("hides"), ruling: "lower", fact: "1 line is missing", whatWouldConfirm: "a line" }]);

  // when
  const { run } = lookAgain(TWO_FAILURES, { refute: createRefuter(["hides"]), verify });

  // then
  const [kept] = listShownFindings(run).findings;
  assert.deepEqual([kept.confidence, kept.whatWouldConfirm], [undefined, undefined]);
});

for (const [condition, decidedCheckIds, expectedUndecided] of [["none of its checks is decided", [], undefined], ["1 of its checks is decided", [NAME_CHECK], [PARTS_CHECK]]]) {
  test(`should name every check of a combined finding when ${condition}`, () => {
    // given
    const run = createRun(FOLDER_AND_SERVICE, { refute: createRefuter(["hides"]), verify: createVerifier(findId => [createCombine(findId)]) });
    answerTheSecondLook(run);

    // when
    writeResults(run, writeDecidedFindingsFile(run.runFolder, decidedCheckIds.map(checkId => createDecision({ checkId, abstractionId: CHECKOUT_FOLDER_ID }))));

    // then
    const [combined] = listShownFindings(run).findings;
    const report = readReport(run.runFolder);
    assert.deepEqual([combined.checkIds, combined.undecidedCheckIds], [[NAME_CHECK, PARTS_CHECK], expectedUndecided]);
    assert.ok(report.includes(NAME_CHECK) && report.includes(PARTS_CHECK));
    assert.equal(report.includes(`Not decided yet: ${PARTS_CHECK}`), expectedUndecided !== undefined);
  });
}

test("should show a question again when the failure that a join took it into is rejected", () => {
  // given
  const decisions = { [NAME_CHECK]: { [CHECKOUT_FOLDER_ID]: [createFailure("the name hides the storage"), createQuestion("is the storage hidden on purpose?", FIRST_PART)] } };
  const verify = createVerifier(findId => [{ resultId: findId("hides"), ruling: "reject", fact: "line 3" }]);

  // when
  const { run } = lookAgain(decisions, { refute: createRefuter(["hides"]), verify }, { joinsFindings: true });

  // then
  assert.deepEqual(listShownFindings(run).considerations.map(({ consider }) => consider), ["is the storage hidden on purpose?"]);
});

test("should name the allowed words and the keys of a line when the finder returns another outcome", () => {
  // given
  const runSlots = { answerQuestions: createAnswerFinder(() => ({ outcome: "proves" })) };

  // when
  const look = () => lookAgain(ONE_QUESTION, runSlots);

  // then
  assert.throws(look, error => ["proved, cleared, open", "source, line, text"].every(words => error.message.includes(words)));
});

test("should not take the answer of another slot when 2 slots share 1 agent and 1 message", () => {
  // given
  const shared = { agentType: "fake-shared", agentText: "1 agent", writeMessage: () => "1 message" };
  const decisions = { [NAME_CHECK]: { [CHECKOUT_FOLDER_ID]: [createFailure("the name hides the storage"), createQuestion("is it a shop?")] } };
  const runSlots = { answerQuestions: createAnswerFinder(() => ({ outcome: "open" }), shared), refute: createRefuter([], shared) };

  // when
  const run = createRun(decisions, runSlots);
  answerTheSecondLook(run, { lastStage: "answerQuestions" });
  const content = writeResults(run);

  // then
  const [finderHash, refuterHash] = ["answerQuestions", "refute"].map(slotName => content.slotCalls.find(({ slot }) => slot === slotName).callHash);
  assert.notEqual(finderHash, refuterHash);
});

test("should stop when the message of the verifier stays the same for other attempts", () => {
  // given
  const verify = createVerifier(() => [], { writeMessage: ({ findings }) => findings.map(formatResult).join(", ") });
  const runSlots = { refute: createRefuter(["hides"]), verify };

  // when
  const look = () => lookAgain(TWO_FAILURES, runSlots);

  // then
  assert.throws(look, error => error.message.includes("the same message for other attempts"));
});

test("should give the folder of the given files to a run that is planned from its choices", async () => {
  // given
  const run = createRun(ONE_QUESTION, {});

  // when
  const planned = await PlannedRun.readFromTheChoices(run.runFolder, { projectRoot: run.runFolder, filter: { checkIds: [], idPrefixes: [] } });

  // then
  assert.ok(planned.givenFiles instanceof GivenFiles);
});

const REPOSITORY_ID = `${CHECKOUT_FOLDER_ID}/cartrepository`;

const createStepThatIsNotAsked = ({ ask, agentType, agentText, model, effort }) => ({ ask, agentType, agentText, model, effort, answerSchema: { type: "object" }, writeMessage: () => ask, when: () => false });

const createCheckOfSeveralTargets = ({ check, ids, decisions }) => ({
  ...check,
  needs: undefined,
  listTargets: () => [{ ids }],
  steps: { unasked: createStepThatIsNotAsked(Object.values(check.steps)[0]) },
  decide: () => decisions,
});

const createFailureAtARecord = (why, field, recordId, line) => ({
  why,
  citations: [{ field, recordId, place: { source: "document.md", fromLine: line, toLine: line } }],
  reportedAt: { recordId, shownName: "CheckoutService", place: { source: "document.md", fromLine: line, toLine: line } },
});

test("should keep every id of a target and both findings when 1 class holds a finding on each of 2 fields", () => {
  // given
  const ids = [SERVICE_ID, REPOSITORY_ID];
  const decisions = [createFailureAtARecord("the name hides the storage", "name", SERVICE_ID, 4), createFailureAtARecord("the place mixes 2 jobs", "places", SERVICE_ID, 5)];
  const nameCheck = CHECKS_OF_THE_COGNITIVE_FAILURES.find(({ id }) => id === NAME_CHECK);
  const checks = [createCheckOfSeveralTargets({ check: { ...nameCheck, joinsFindings: true }, ids, decisions })];

  // when
  const { content, run } = lookAgain({}, { refute: createRefuter([]) }, { checks });

  // then
  assert.deepEqual(listEveryFinding(content).map(({ target, joinedInto }) => [target.ids, joinedInto]), [[ids, undefined], [ids, undefined]]);
  assert.deepEqual(listShownClaims(run), ["the name hides the storage", "the place mixes 2 jobs"]);
});

test("should give each of 2 findings with 1 equal refuter message its own attempt and its own verdict", () => {
  // given
  const refute = createRefuter(["storage"], { writeMessage: () => "refute the same" });
  const verify = createVerifier(findId => [{ resultId: findId("hides"), ruling: "reject", fact: "line 3" }, { resultId: findId("no name"), ruling: "keep", fact: "line 4" }]);

  // when
  const { run, content } = lookAgain(TWO_FAILURES, { refute, verify });

  // then
  const ids = ["the name hides the storage", "the storage has no name"].map(claim => findFinding(content, claim).id);
  assert.deepEqual(content.refutationAttempts.map(({ resultId }) => resultId), ids);
  assert.deepEqual(listRulings(content), [[ids[0], "reject"], [ids[1], "keep"]]);
  assert.deepEqual(listShownClaims(run), ["the storage has no name"]);
});

test("should not ask the answer finder again when the verifier lowers a proved question for a missing line", () => {
  // given
  const verify = createVerifier(findId => [{ resultId: findId("shop"), ruling: "lower", fact: "1 line is missing", confidence: "low", whatWouldConfirm: "a line" }]);
  const answerQuestions = createAnswerFinder(() => ({ outcome: "proved", lines: [STORAGE_LINE] }));

  // when
  const { askedStages, run } = lookAgain(ONE_QUESTION, { answerQuestions, refute: createRefuter(["shop"]), verify });

  // then
  assert.deepEqual(askedStages, [["answerQuestions", 1], ["refute", 1], ["verify", 1], ["answerQuestions-2", 0]]);
  assert.equal(listShownFindings(run).findings[0].confidence, "low");
});

test("should combine a member that the verifier rejected when the verdict of the combine names another member", () => {
  // given
  const verify = createVerifier(findId => [{ resultId: findId("no name"), ruling: "reject", fact: "line 3" }, createCombine(findId)]);

  // when
  const { run, content } = lookAgain(TWO_FAILURES, { refute: createRefuter(["hides", "no name"]), verify });

  // then
  const [combined] = content.joinedFindings;
  assert.deepEqual(listEveryFinding(content).map(({ joinedInto }) => joinedInto), [combined.id, combined.id, undefined]);
  assert.deepEqual(listShownClaims(run), ["the storage is unnamed"]);
});

const EXISTING_CODE_CHANGE = { inChange: false };

for (const [condition, verdict] of [
  ["a reject gives no fact", { ruling: "reject", fact: " " }],
  ["a combine that does not hold", { ruling: "combine", fact: "1 storage", checkIds: [NAME_CHECK], summary: "1 name" }],
]) {
  test(`should show a finding among the questions when ${condition} and says that the change did not touch the code`, () => {
    // given
    const verify = createVerifier(findId => [{ resultId: findId("hides"), ...verdict, ...EXISTING_CODE_CHANGE }]);

    // when
    const { run } = lookAgain(TWO_FAILURES, { refute: createRefuter(["hides"]), verify });

    // then
    const { findings, considerations } = listShownFindings(run);
    assert.deepEqual([findings.map(({ why }) => why), considerations.length], [["the storage has no name"], 1]);
    assert.ok(considerations[0].consider.startsWith(EXISTING_CODE_START));
  });
}

test("should keep a finding among the questions when the answer finder proves it after the verifier lowered it on code that the change did not touch", () => {
  // given
  const verify = createVerifier(findId => createLowering(findId).map(verdict => ({ ...verdict, ...EXISTING_CODE_CHANGE })));
  const answerQuestions = createAnswerFinder(() => ({ outcome: "proved", lines: [STORAGE_LINE] }));

  // when
  const { run, isAsked } = lookAgain(TWO_FAILURES, { refute: createRefuter(["hides"]), verify, answerQuestions });

  // then
  const { findings, considerations } = listShownFindings(run);
  assert.equal(isAsked("answerQuestions-2"), true);
  assert.deepEqual([findings.map(({ why }) => why), considerations.map(({ confidence }) => confidence)], [["the storage has no name"], [undefined]]);
});

const createAgentFile = (agentName, toolLines) => ["---", `name: ${agentName}`, ...toolLines, "---", "", "## The question", "", "What does the code show?", ""].join("\n");

const createStepText = (stepName, ask) => `${stepName}: { ask: "${ask}", answerSchema: { type: "object" }, writeMessage: () => "${stepName}" }`;

const createScriptOfTheAgents = () => `
export const UP = {
  failure: "Unnamed Part Failure",
  question: "Does each operation belong to what the name describes?",
  checks: {
    kinds: {
      guide: "Any operation that is not a part of what the name describes is a detail to extract.",
      guideSource: "book",
      listTargets: () => [{ ids: ["${SERVICE_ID}"] }],
      steps: { ${createStepText("searched", "UP91-search")}, ${createStepText("explored", "UP92-explore")} },
      decide: ({ searched, explored }, { abstractionId }) => ({
        why: searched.found + " and " + explored.found,
        citations: [],
        reportedAt: { recordId: abstractionId, shownName: "CheckoutService", place: { source: "document.md", fromLine: 4, toLine: 4 } },
      }),
    },
  },
  search: null,
  decideByModel: null,
};
`;

const TOOL_LINES_BY_ASK_MAP = Object.freeze({ "UP91-search": ["tools: Read, Grep, Glob"], "UP92-explore": [] });

function createRunOfTheAgents() {
  const { runFolder } = createRunFolder(createCheckoutFolder(), []);
  fs.writeFileSync(path.join(runFolder, "coverage.json"), "{}");
  fs.writeFileSync(path.join(runFolder, "coverage.md"), "");
  const workingFolder = createTemporaryFolder("agents-session-");
  const checksFolder = createTemporaryFolder("agents-checks-");
  fs.writeFileSync(path.join(checksFolder, "UP.mjs"), createScriptOfTheAgents());
  const agentsFolder = path.join(workingFolder, ".claude", "agents");
  fs.mkdirSync(agentsFolder, { recursive: true });
  const agentTypes = Object.entries(TOOL_LINES_BY_ASK_MAP).map(([ask, toolLines]) => {
    const agentName = `ab-arm-${path.basename(checksFolder)}-${ask}`;
    fs.writeFileSync(path.join(agentsFolder, `${agentName}.md`), createAgentFile(agentName, toolLines));
    return `ab-arm-${path.basename(checksFolder)}-${ask.toLowerCase()}`;
  });
  return { runFolder, workingFolder, checksFolder, agentTypes };
}

const readCallsOfTheStage = ({ workflowArgs }) => workflowArgs.stageFiles
  .flatMap(stageFile => fs.readFileSync(stageFile, "utf8").split("\n").filter(line => line.startsWith("{")))
  .map(line => JSON.parse(line.replace(/,$/, "")));

test("should ask a searcher and a free agent as steps and decide from their answers when plan, next and results run", async () => {
  // given
  const { runFolder, workingFolder, checksFolder, agentTypes } = createRunOfTheAgents();

  // when
  await runPlanCommand(runFolder, { checksFolder }, workingFolder);
  const { result: stage } = await runNextCommand(runFolder, { approved: true }, workingFolder);
  const calls = readCallsOfTheStage(stage);
  const returnFile = path.join(workingFolder, "return.json");
  fs.writeFileSync(returnFile, JSON.stringify({ answers: calls.map(({ callHash, agentType }) => ({ callHash, answer: { found: agentType.split("-").at(-1) } })) }));
  const { result: nextResult } = await runNextCommand(runFolder, { returnFile }, workingFolder);
  await runResultsCommand(runFolder, {}, workingFolder);

  // then
  assert.deepEqual(calls.map(({ agentType }) => agentType).sort(), agentTypes);
  assert.equal(nextResult.done, true);
  assert.deepEqual(listShownClaims({ runFolder }), ["search and explore"]);
});
