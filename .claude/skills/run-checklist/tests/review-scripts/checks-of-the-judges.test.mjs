import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createClass, createFolder, createItem, createMethod, createPlace, createPlannedReview, FILE, scripts } from "./planned-review-fixture.mjs";

const { CHECKS_OF_THE_CODE_REVIEW } = await import(path.join(scripts, "../analyse-abstractions/ChecksOfTheCodeReview.mjs"));
const { readChecksOfTheFolder } = await import(path.join(scripts, "checks/CheckFolder.mjs"));
const { GivenFiles } = await import(path.join(scripts, "ask/GivenFiles.mjs"));
const { createCallsOfTheStage, matchChecksToAbstractions } = await import(path.join(scripts, "ask/StageCalls.mjs"));
const { addQuestionAgents, SHIPPED_CHECKS_FOLDER } = await import(path.join(scripts, "ask/QuestionAgents.mjs"));
const { IN_OUT_OPERATION } = await import(path.join(scripts, "enrichments/declarations/InOutOperation.mjs"));
const { LOOPS_THROUGH_THE_METHOD } = await import(path.join(scripts, "enrichments/declarations/LoopsThroughTheMethod.mjs"));
const { IoRuleCache } = await import(path.join(scripts, "review/judges/io/IoRuleCache.mjs"));
const { listUnknownEndMethods } = await import(path.join(scripts, "review/judges/io/EndMethodsOfTheRun.mjs"));
const { asksForTheIoRules, SCREEN_OF_THE_IO_RULES } = await import(path.join(scripts, "review/judges/IoRuleScreen.mjs"));
const { listFoundByTheScript, listJudgedForTheScript } = await import(path.join(scripts, "review/judges/settled/ScriptFindings.mjs"));
const { createItemsOfTheSettledFacts } = await import(path.join(scripts, "review/prepare/abstractions/walks/enrichments/SettledFolderFacts.mjs"));
const { MODULE_AROUND_THE_FOLDER } = await import(path.join(scripts, "enrichments/declarations/ModuleAroundTheFolder.mjs"));

const checksOfTheFolder = addQuestionAgents(await readChecksOfTheFolder(SHIPPED_CHECKS_FOLDER), SHIPPED_CHECKS_FOLDER);
const CHECKS = CHECKS_OF_THE_CODE_REVIEW.checkIds.map(checkId => checksOfTheFolder.find(({ id }) => id === checkId));

const EVERY_SCREEN_FIELD_NO = Object.freeze(Object.fromEntries(["repeatsWork", "callsOutsideProcess", "createsReusableResource", "changesStateBeyondTheCall", "encodesCaseAsPrimitiveOrFallback", "signalsFailureAsValueOrError", "recoversFromFailureInPlace", "namesMechanism", "decidesBusinessRule"].map(field => [field, false])));

const PREVENTION_CALL = Object.freeze({ id: "U1", judgeType: "judge-correctness-prevention", checkIds: ["CP1", "CP3"], target: { ids: ["A3"] } });

function matchPairs(review) {
  const { contentOfTheFile, given } = createPlannedReview(review);
  const runFolder = createTemporaryFolder("laminar-checks-of-the-judges-");
  const file = { ...contentOfTheFile, enrichments: given.enrichments };
  return matchChecksToAbstractions(file, CHECKS, [], { checkIds: [], idPrefixes: [] }, new Map(), new GivenFiles(runFolder), given.runFacts).pairs;
}

const answerWith = answerByAgent => call => Object.entries(answerByAgent).find(([agent]) => call.agentType.endsWith(agent))?.[1];

// Plays the stages of 1 run with the given answers, each as the run folder saves it for 1 abstraction, and lists the messages of each stage.
function playTheStages(pairs, readAnswer, stageCount = 2) {
  const answerByHashMap = new Map();
  return Array.from({ length: stageCount }, (_, index) => {
    const calls = [...new Map(createCallsOfTheStage(pairs, hash => answerByHashMap.get(hash), index + 1).map(call => [call.callHash, call])).values()];
    for (const call of calls) answerByHashMap.set(call.callHash, readAnswer(call));
    return [...new Set(calls.map(({ agentType, message }) => `${agentType.replace(/^.*review-/, "")} ${message.replace(/^\S+\n/, "")}`))];
  });
}

test("should ask a judge that answers several failures 1 time, with the checks that the screen leaves open and its answers", () => {
  // given
  const pairs = matchPairs({ judgeCalls: [PREVENTION_CALL] });
  const answer = { abstractionId: "A3", ...EVERY_SCREEN_FIELD_NO, encodesCaseAsPrimitiveOrFallback: true };

  // when
  const [screenCalls, judgeCalls] = playTheStages(pairs, answerWith({ "screen-presence": answer }));

  // then
  assert.deepEqual(screenCalls, ["screen-presence Screen batch: B1\nAbstractions: 1"]);
  assert.equal(judgeCalls.length, 1);
  assert.match(judgeCalls[0], /^judge-correctness-prevention Checks to answer: CP1 .+\nScreen answers: .*encodesCaseAsPrimitiveOrFallback true/);
  assert.doesNotMatch(judgeCalls[0], /CP3/);
});

test("should ask no judge where the screen closes every check of its call", () => {
  // given
  const pairs = matchPairs({ judgeCalls: [PREVENTION_CALL] });

  // when
  const [, judgeCalls] = playTheStages(pairs, answerWith({ "screen-presence": { abstractionId: "A3", ...EVERY_SCREEN_FIELD_NO } }));

  // then
  assert.deepEqual(judgeCalls, []);
});

test("should ask a judge about test code at once, because the screen reads no test", () => {
  // given
  const abstractions = [createFolder(), createClass(), createMethod({ testRole: "test" })];
  const pairs = matchPairs({ abstractions, judgeCalls: [{ id: "U1", judgeType: "judge-correctness-simplicity-test-method", checkIds: ["S2", "CD2"], target: { ids: ["A3"] } }] });

  // when
  const [calls] = playTheStages(pairs, () => undefined, 1);

  // then
  assert.deepEqual(calls, ["judge-correctness-simplicity-test-method Checks to answer: S2 Prediction Failure, CD2 Test Behavior"]);
});

test("should ask nothing for the code review where the run plans no judge call", () => {
  // given
  const { contentOfTheFile, given } = createPlannedReview();

  // when
  const { pairs } = matchChecksToAbstractions({ ...contentOfTheFile, enrichments: given.enrichments }, CHECKS, [], { checkIds: [], idPrefixes: [] });

  // then
  assert.deepEqual(pairs, []);
});

test("should ask a check that waits for an answer which the screen left out, and show the judge no answer in its place", () => {
  // given
  const { decidesBusinessRule, ...answerWithNoBusinessRule } = EVERY_SCREEN_FIELD_NO;
  const pairs = matchPairs({
    enrichments: [{ about: [IN_OUT_OPERATION, [createItem("side", { value: "in", text: "a head line" })]], ids: ["A3"] }],
    judgeCalls: [{ id: "U1", judgeType: "judge-design-leaked-details", checkIds: ["D3"], enrichment: "inOutOperation", target: { ids: ["A3"] } }],
  });

  // when
  const [, judgeCalls] = playTheStages(pairs, answerWith({ "screen-presence": { abstractionId: "A3", ...answerWithNoBusinessRule } }));

  // then
  assert.equal(judgeCalls.length, 1);
  assert.match(judgeCalls[0], /^judge-design-leaked-details Checks to answer: D3 /);
  assert.doesNotMatch(judgeCalls[0], /decidesBusinessRule/);
});

const createLoopToTheOutside = () => {
  const hop = createItem("hop", { name: "CrossingStore#save", place: createPlace(7), text: "store.save(it)" }, [createItem("call", { name: "save" })]);
  const endCall = createItem("endCall", { place: createPlace(23), text: "client.post(it)" }, [createItem("column", { value: 4 }), createItem("call", { name: "client.post" }), createItem("calledMethod", { name: "post" }), createItem("calledOn", { name: "org.example.Client" })]);
  return createItem("loop", { kind: "for", place: createPlace(6), text: "for (var it : all)" }, [createItem("direction", { value: "down" }), createItem("endMethod", { name: "CrossingStore#save", place: createPlace(22, 24) }, [hop, endCall])]);
};

const createReviewWithALoop = (more = {}) => ({
  abstractions: [createFolder(), createClass(), createMethod(), createMethod({ id: "A4", name: "save", from: 22, to: 24 })],
  enrichments: [{ about: [LOOPS_THROUGH_THE_METHOD, [createLoopToTheOutside()]], ids: ["A3"] }],
  judgeCalls: [{ id: "U1", judgeType: "judge-performance-io-paths", checkIds: ["P1", "P2"], target: { ids: ["A3", "A4"] } }],
  ...more,
});

test("should name the I/O ends in the message of the I/O judge, and ask nothing where no rule says that a call runs I/O", () => {
  // given
  const createRule = answer => [{ id: "R1", on: "org.example.*", callee: ["post"], answer }];

  // when
  const [withIo] = playTheStages(matchPairs(createReviewWithALoop({ ioCachedRules: createRule("io") })), () => undefined, 1);
  const [withNone] = playTheStages(matchPairs(createReviewWithALoop({ ioCachedRules: createRule("not_io") })), () => undefined, 1);

  // then
  assert.deepEqual(withIo, ["judge-performance-io-paths Checks to answer: P1 Looped I/O, P2 Repeated Retrieval\nI/O ends: E1.1"]);
  assert.deepEqual(withNone, []);
});

test("should ask the screen of the I/O rules only where no rule is cached and an end call names a type", () => {
  // when
  const asksFor = review => asksForTheIoRules(createPlannedReview(review).given);

  // then
  assert.equal(asksFor(createReviewWithALoop()), true);
  assert.equal(asksFor(createReviewWithALoop({ ioCachedRules: [] })), false);
  assert.equal(asksFor({}), false);
});

test("should ask the screen a second time about the groups that its rules leave open, and join the rules of both answers", () => {
  // given
  const { given } = createPlannedReview(createReviewWithALoop());
  const { uncoveredGroups } = SCREEN_OF_THE_IO_RULES.steps;
  const answered = { rules: [{ on: "org.example.*", callee: ["post"], answer: "io" }] };
  const open = { rules: [{ on: "org.other.*", callee: ["post"], answer: "io" }] };

  // when
  const asksAgainAfter = endCalls => uncoveredGroups.when({ endCalls }, undefined, undefined, given);

  // then
  assert.deepEqual([asksAgainAfter(answered), asksAgainAfter(open)], [false, true]);
  assert.match(uncoveredGroups.writeMessage(undefined, { endCalls: open }, { ...given, filePath: "io.md" }), /^io\.md\nI\/O summary: 1 groups\nGroups to answer: G1$/);
  const [rules] = SCREEN_OF_THE_IO_RULES.createEnrichments({ endCalls: open, uncoveredGroups: answered });
  assert.deepEqual(rules.items.listByRole("rule").map(({ name, value }) => [name, value]), [["org.other.*", "io"], ["org.example.*", "io"]]);
});

test("should keep the rules of the first call and list the uncovered end methods as unknown when the second rule call returns nothing", () => {
  // given
  const { given } = createPlannedReview(createReviewWithALoop());
  const firstAnswer = { rules: [{ on: "org.other.*", callee: ["post"], answer: "io" }] };

  // when
  const [rules] = SCREEN_OF_THE_IO_RULES.createEnrichments({ endCalls: firstAnswer, uncoveredGroups: undefined });
  given.enrichments.addEnrichment(rules);

  // then
  assert.deepEqual(rules.items.listByRole("rule").map(({ name, value }) => [name, value]), [["org.other.*", "io"]]);
  assert.deepEqual(listUnknownEndMethods(given).map(({ endMethod }) => endMethod.name), ["CrossingStore#save"]);
});

test("should give the I/O rules back under their key alone, and forget nothing that another key holds", () => {
  // given
  const cache = new IoRuleCache(createTemporaryFolder("laminar-io-rules-"));
  const [rule] = [{ on: "org.example.*", callee: ["post"], answer: "io" }];

  // when
  cache.write("key-of-1-repository", [rule]);

  // then
  assert.deepEqual(cache.read("key-of-1-repository"), [{ id: "R1", ...rule }]);
  assert.equal(cache.read("key-of-another-repository"), null);
});

const findOneOf = (name, checkId, review) => {
  const { given } = createPlannedReview(review);
  return listJudgedForTheScript(name, given).flatMap(judged => listFoundByTheScript(name, checkId, judged, given));
};

test("should find an application with no test runner by the script, and nothing where the filter leaves the test plan out", () => {
  // given
  const application = { id: "A0", scale: "system", name: "ferry", namePlace: { source: "ferry" }, places: [{ source: "folders.txt", heading: "ferry", fromLine: 1, toLine: 1 }], lacksATestRunner: true };
  const abstractions = [application, createFolder({ enclosingAbstractionId: "A0" }), createClass(), createMethod()];

  // when
  const [found] = findOneOf("applicationRoot", "CD4", { abstractions });
  const withAFilter = findOneOf("applicationRoot", "CD4", { abstractions, filter: { judges: ["judge-simplicity-class"] } });

  // then
  assert.equal(found.claim, "`ferry` has no test runner and no test, so no test can show that its main paths work");
  assert.deepEqual([found.recordId, found.citations[0].place, found.inChange], ["A0", { source: "ferry" }, false]);
  assert.deepEqual(withAFilter, []);
});

test("should leave a finding of the script to the project where a convention file overrides its rule", () => {
  // given
  const repository = createTemporaryFolder("laminar-conventions-");
  const conventions = path.join(repository, ".claude/rules/conventions");
  fs.mkdirSync(conventions, { recursive: true });
  fs.writeFileSync(path.join(conventions, "values.md"), "# Value types\n\n## 1. A plain factory named of\n\n- Overrides: code-style naming.md §3\n");
  const { given } = createPlannedReview({ target: repository, abstractions: [createFolder(), createClass(), createMethod({ name: "ofRoute" })] });
  const readItems = given.enrichments.findEnrichment.bind(given.enrichments);
  const head = [createItem("section", { name: "ownLines" }, [createItem("line", { place: createPlace(5), text: "static FareTable ofRoute(String routeCode) {" }), createItem("line", { place: createPlace(6), text: "return new FareTable(routeCode, 1850);" })])];
  given.enrichments.findEnrichment = (declaration, target) => (declaration.name === "slice" ? declaration.createEnrichment(head, target) : readItems(declaration, target));

  // when
  const [found] = listJudgedForTheScript("methodNameWithARelatingWord", given).flatMap(judged => listFoundByTheScript("methodNameWithARelatingWord", "S2", judged, given));

  // then
  assert.match(found.claim, /^`ofRoute` starts with `of`/);
  assert.equal(found.leftOutByTheProject.rule, "project values.md §1");
  assert.equal(found.leftOutByTheProject.overrides, "code-style naming.md §3");
});

test("should find the settled facts of a folder in the enrichment that the extract fills", () => {
  // given
  const settledTestFileNames = [{ test: { path: "ferry/src/test/java/CancelledFareTableTest.java", line: 1, text: "package org;" }, named: { name: "FareTable", path: FILE } }];
  const settledExposures = [{ type: { name: "Fare", path: FILE, line: 3, text: "class Fare" }, opening: { path: "ferry/index.ts", line: 4, text: "export { Fare }" }, module: "ferry/booking", users: ["web/a.ts", "web/b.ts"] }];
  const enrichments = [{ about: [MODULE_AROUND_THE_FOLDER, createItemsOfTheSettledFacts({ settledTestFileNames, settledExposures })], ids: ["A1"] }];

  // when
  const [testFile] = findOneOf("testFileName", "S2", { enrichments });
  const [exposure] = findOneOf("exposedDomainTypes", "S2", { enrichments });

  // then
  assert.match(testFile.claim, /^`CancelledFareTableTest\.java` names `FareTable` after its start: put `FareTable` first/);
  assert.equal(exposure.lines.find(({ name }) => name === "found").text, "`index.ts` opens `Fare` to other modules, and 2 files of other modules use it.");
  assert.deepEqual(exposure.citations.map(({ place }) => `${place.source}:${place.fromLine}`), [`${FILE}:3`, "ferry/index.ts:4"]);
});
