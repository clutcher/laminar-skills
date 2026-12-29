import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createClass, createFolder, createItem, createMethod, createPlace, createPlannedReview, FILE, FOLDER, scripts } from "./planned-review-fixture.mjs";

const { chooseJudgeCalls } = await import(path.join(scripts, "review/judges/ChoiceOfTheJudgeCalls.mjs"));
const { COMMENTS_WITH_THE_CODE_BELOW } = await import(path.join(scripts, "enrichments/declarations/CommentsWithTheCodeBelow.mjs"));
const { LOOPS_THROUGH_THE_METHOD } = await import(path.join(scripts, "enrichments/declarations/LoopsThroughTheMethod.mjs"));
const { REACHING_TESTS } = await import(path.join(scripts, "enrichments/declarations/ReachingTests.mjs"));
const { ReviewFilter } = await import(path.join(scripts, "review/prepare/ReviewFilter.mjs"));

const NO_CACHE = Object.freeze({ read: () => null });

const chooseFor = (review, ruleCache = NO_CACHE) => {
  const { contentOfTheFile, given } = createPlannedReview(review);
  return chooseJudgeCalls({ abstractionsFile: contentOfTheFile, enrichments: given.enrichments, runFacts: given.runFacts }, ruleCache);
};

const listCalls = ({ judgeCalls }) => judgeCalls.map(({ judgeType, target, checkIds }) => `${target.ids.join()} ${judgeType.replace("judge-", "")} ${checkIds.join()}`);

const listCallsAbout = (choice, id) => listCalls(choice).filter(call => call.startsWith(`${id} `));

const createReachingTests = items => ({ about: [REACHING_TESTS, [createItem("testedType", { name: "FareTable" }), ...items]], ids: ["A2"] });

test("should ask each judge of a new method, class and folder in the order of today, and 1 test plan of the class that owes a test", () => {
  // given
  const enrichments = [createReachingTests([createItem("memberCount", { value: 1 })])];

  // when
  const choice = chooseFor({ enrichments });

  // then
  assert.deepEqual(listCalls(choice), [
    "A1 simplicity-module S2,S5", "A1 simplicity-module-inner-abstractions S5", "A1 correctness-prevention CP1,CP3,CP4,CP7",
    "A2 simplicity-class S2,S5", "A2 simplicity-class-inner-abstractions S5", "A2 correctness-prevention CP1,CP3,CP4,CP7", "A2 performance-abstraction P2,P3,P4",
    "A3 simplicity-method S2,S5", "A3 correctness-prevention CP1,CP3,CP4,CP7", "A3 performance-abstraction P2,P3,P4",
    "A2 correctness-test-plan CD4,CD5,CD6,CD7",
  ]);
});

test("should ask the test method judge about a test, the method judge about its helper, and nobody about a hook", () => {
  // given
  const createTestMethod = (id, testRole, from) => createMethod({ id, name: `${testRole}Method`, testRole, from, to: from + 1, body: { stepCount: 1, phaseMarkCount: 3 } });
  const abstractions = [createFolder(), createClass({ testRole: "test" }), createTestMethod("A3", "test", 4), createTestMethod("A4", "helper", 6), createTestMethod("A5", "hook", 8)];

  // when
  const choice = chooseFor({ abstractions });

  // then
  assert.deepEqual(listCallsAbout(choice, "A3"), ["A3 correctness-simplicity-test-method S2,S4,S5,CD2"]);
  assert.deepEqual(listCallsAbout(choice, "A4"), ["A4 simplicity-method S2,S5"]);
  assert.deepEqual(listCallsAbout(choice, "A5"), []);
});

test("should keep only what the paths, the scales and the judges of the filter name, and count the folder that a path leaves out", () => {
  // when
  const byPathAndJudge = chooseFor({ filter: { paths: [FILE], judges: ["judge-simplicity-class", "judge-simplicity-module"] } });
  const byScale = chooseFor({ filter: { scales: ["METHOD"] } });
  const byMethod = chooseFor({ filter: { paths: [`${FILE}#anotherMethod`], judges: ["judge-simplicity-method"] } });

  // then
  assert.deepEqual(listCalls(byPathAndJudge), ["A2 simplicity-class S2,S5"]);
  assert.deepEqual(byPathAndJudge.leftOutByThePaths, { MODULE: 1 });
  assert.deepEqual([...new Set(byScale.judgeCalls.map(({ target }) => target.ids[0]))], ["A3"]);
  assert.deepEqual(byMethod.judgeCalls, []);
});

test("should keep the methods of a path when the filter copies its scales and when the facts of the run hold it", () => {
  // given
  const filter = new ReviewFilter({ paths: [`${FILE}#fareCentsFor`, "src/other"] });

  // when
  const copied = filter.copyWithScales(["method"]).convertToPathArguments();

  // then
  assert.deepEqual(copied.sort(), [`${FILE}#fareCentsFor`, "src/other"].sort());
  assert.deepEqual(filter.convertToFactsOfTheRun(), { paths: [`${FILE}#fareCentsFor`, "src/other"], scales: [], judges: [] });
});

test("should ask 1 I/O call for each end method, about the changed methods whose loops reach it and the end method itself", () => {
  // given
  const hop = createItem("hop", { name: "CrossingStore#save", place: createPlace(7), text: "store.save(it)" }, [createItem("call", { name: "save" })]);
  const endCall = createItem("endCall", { place: createPlace(23), text: "client.post(it)" }, [createItem("column", { value: 4 }), createItem("call", { name: "post" }), createItem("calledMethod", { name: "post" }), createItem("calledOn", { name: "org.example.Client" })]);
  const loop = createItem("loop", { kind: "for", place: createPlace(6), text: "for (var it : all)" }, [createItem("direction", { value: "down" }), createItem("endMethod", { name: "CrossingStore#save", place: createPlace(22, 24) }, [hop, endCall])]);
  const abstractions = [createFolder(), createClass(), createMethod(), createMethod({ id: "A4", name: "save", from: 22, to: 24 })];

  // when
  const choice = chooseFor({ abstractions, enrichments: [{ about: [LOOPS_THROUGH_THE_METHOD, [loop]], ids: ["A3"] }], filter: { judges: ["judge-performance-io-paths"] } });

  // then
  assert.deepEqual(listCalls(choice), ["A3,A4 performance-io-paths P1,P2"]);
});

test("should ask nobody about an abstraction that would show no line, and say which checks are not answered", () => {
  // given
  const folderThatShowsNothing = createFolder({ id: "A9", path: `${FOLDER}/fares` });
  const { contentOfTheFile, given } = createPlannedReview({ filter: { judges: ["judge-simplicity-module"] } });
  const abstractionsFile = { ...contentOfTheFile, abstractions: [...contentOfTheFile.abstractions, folderThatShowsNothing] };

  // when
  const choice = chooseJudgeCalls({ abstractionsFile, enrichments: given.enrichments, runFacts: { ...given.runFacts, judgedOrder: [...given.runFacts.judgedOrder, { id: "A9" }] } }, NO_CACHE);

  // then
  assert.deepEqual(listCallsAbout(choice, "A9"), []);
  assert.deepEqual(choice.notAnswered.map(({ classes }) => classes), [[{ name: `${FOLDER}/fares`, path: `${FOLDER}/fares` }]]);
  assert.match(choice.notAnswered[0].reason, /^S2 Prediction Failure, S5 Unnamed Part Failure not scheduled, because/);
});

test("should hand the comment judge only the notes that the script does not settle", () => {
  // given
  const createComment = (line, text, marks = []) => createItem("comment", { place: createPlace(line), text }, [createItem("codeBelow", { place: createPlace(line + 1), text: "return 1850;" }), ...marks]);
  const settled = [createComment(6, "TODO finish"), createComment(7, "Validate", [createItem("namesOnlyAPhase")])];
  const createReview = comments => ({ enrichments: [{ about: [COMMENTS_WITH_THE_CODE_BELOW, comments], ids: ["A3"] }], filter: { judges: ["judge-simplicity-comment"] } });

  // when
  const withSettledOnes = chooseFor(createReview(settled));
  const withAnotherOne = chooseFor(createReview([...settled, createComment(8, "The night fare is fixed by the harbour")]));

  // then
  assert.deepEqual(listCalls(withSettledOnes), []);
  assert.deepEqual(listCalls(withAnotherOne), ["A3 simplicity-comment S2,S5"]);
});

test("should give the cached I/O rules of the user and the key of the run", () => {
  // given
  const rules = [{ id: "R1", on: "org.example.*", callee: ["post"], answer: "io" }];

  // when
  const withRules = chooseFor({}, { read: () => rules });
  const withNone = chooseFor({});

  // then
  assert.deepEqual(withRules.ioCachedRules, rules);
  assert.equal(withRules.ioRuleKey, withNone.ioRuleKey);
  assert.equal("ioCachedRules" in withNone, false);
});
