import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SHIPPING_DECISION_FIELDS, createDeciders, createFinderOfTheAgreeingSide, createPlaces, createSameDecision } from "./shippingDecisionFixture.mjs";

const CHECKS_FOLDER = fileURLToPath(new URL("../../../../../plugins/laminar/skills/review/analyse-abstractions/", import.meta.url));

const { PF } = await import(path.join(CHECKS_FOLDER, "simplicity/prediction-failure/PF.mjs"));
const { IM } = await import(path.join(CHECKS_FOLDER, "simplicity/incomplete-mental-model/IM.mjs"));

const MISLEADING_NAME = PF.checks.misleadingName;

const DECISION_IN_SEVERAL_PLACES = IM.checks.decisionInSeveralPlaces;

const CHANGE_IN_SEVERAL_PLACES = IM.checks.changeInSeveralPlaces;

const REPAIR_FIELDS = Object.freeze({
  name: "Repair watch",
  statements: [
    { number: 1, text: "replaces the broken wheel" },
    { number: 2, text: "raises the loyalty points of the customer" },
    { number: 3, text: "deletes the old repairs.." },
  ],
});

const PREDICTION_OF_THE_REPAIR = Object.freeze({ whatTheNamePredicts: { prediction: "Mends a broken watch." } });

const decideWhereBothSidesAgree = (answers, fields = SHIPPING_DECISION_FIELDS) => DECISION_IN_SEVERAL_PLACES.decide(answers, fields, createFinderOfTheAgreeingSide(answers));

const createVerdicts = verdicts => ({ verdicts: verdicts.map((verdict, index) => ({ number: index + 1, verdict })) });

test("should find a prediction failure that cites the statements when the second look calls 1 of the shown statements misleading", () => {
  // given
  const answers = { ...PREDICTION_OF_THE_REPAIR, whetherTheNameMisleads: { verdicts: [{ number: 2, verdict: "misleads" }, { number: 3, verdict: "fits" }] } };

  // when
  const finding = MISLEADING_NAME.decide(answers, REPAIR_FIELDS);

  // then
  assert.deepEqual(finding, {
    why: "A reader of Repair watch expects: Mends a broken watch. The source states: raises the loyalty points of the customer.",
    cites: { statements: [2] },
    shown: { sentence: "The name promises: Mends a broken watch." },
  });
});

test("should state each misleading statement and end each sentence with 1 end mark when the name misleads about 2 statements", () => {
  // given
  const answers = {
    whatTheNamePredicts: { prediction: "Mends a broken watch" },
    whetherTheNameMisleads: { verdicts: [{ number: 2, verdict: "misleads" }, { number: 3, verdict: "misleads" }] },
  };

  // when
  const finding = MISLEADING_NAME.decide(answers, REPAIR_FIELDS);

  // then
  assert.equal(finding.why, "A reader of Repair watch expects: Mends a broken watch. The source states: raises the loyalty points of the customer; deletes the old repairs.");
});

test("should ask the writer about the name when the name leads nowhere", () => {
  // given
  const answers = { ...PREDICTION_OF_THE_REPAIR, whetherTheNameLeadsToIt: { leads: false } };

  // when
  const decision = MISLEADING_NAME.decide(answers, REPAIR_FIELDS);

  // then
  const question = "Does the name Repair watch tell a reader what stands behind it?";
  assert.deepEqual(decision, { consider: question, cites: { name: [1] }, shown: { sentence: question, cites: { statements: [1, 2, 3] }, byLineNumberAlone: true } });
});

for (const [condition, laterAnswers] of [
  ["neither later step is asked", {}],
  ["every statement that was called wrong fits the name", { whetherTheNameMisleads: createVerdicts(["fits"]) }],
  ["the name leads to its statements", { whetherTheNameLeadsToIt: { leads: true } }],
]) {
  test(`should pass when ${condition}`, () => {
    // given
    const answers = { ...PREDICTION_OF_THE_REPAIR, ...laterAnswers };

    // when
    const finding = MISLEADING_NAME.decide(answers, REPAIR_FIELDS);

    // then
    assert.equal(finding, undefined);
  });
}

for (const [condition, verdicts, expectedStepNames] of [
  ["1 statement is wrong and none is expected", ["new", "wrong", "new"], ["whetherTheNameMisleads"]],
  ["1 statement is expected and none is wrong", ["expected", "new", "new"], []],
  ["every statement is new", ["new", "new", "new"], ["whetherTheNameLeadsToIt"]],
]) {
  test(`should ask ${expectedStepNames.join() || "no later step"} when ${condition}`, () => {
    // given
    const answers = { whatEachStatementDoes: createVerdicts(verdicts) };

    // when
    const askedStepNames = ["whetherTheNameMisleads", "whetherTheNameLeadsToIt"].filter(stepName => MISLEADING_NAME.steps[stepName].when(answers, { mustBeOpened: true }));

    // then
    assert.deepEqual(askedStepNames, expectedStepNames);
  });
}

for (const [thing, fields, expectedAnswer] of [
  ["a name that a reader must open", { mustBeOpened: true }, true],
  ["a name whose text stands beside it", { mustBeOpened: false }, false],
]) {
  test(`should ${expectedAnswer ? "" : "not "}ask whetherTheNameLeadsToIt about ${thing} when every statement is new`, () => {
    // when
    const isTheStepAsked = MISLEADING_NAME.steps.whetherTheNameLeadsToIt.when({ whatEachStatementDoes: createVerdicts(["new", "new"]) }, fields);

    // then
    assert.equal(isTheStepAsked, expectedAnswer);
  });
}

const createDifferingCheck = check => ({
  whatItTellsForTheChecks: { tells: "rule" },
  whichTestsContradictIt: { differing: [check] },
  whatItGivesForEachTest: { checks: [{ check, byDecision: "the order pays the delivery", isAnotherResult: true }] },
});

const WORDS_OF_A_WRITE = "writes into the table";

const createStatedWriter = (number, name) => ({ number, name, statedAs: WORDS_OF_A_WRITE });

const WRITERS_OF_THE_CUSTOMER = Object.freeze({
  name: "Customer",
  statements: [],
  writers: ["Checkout", "Nightly job", "Profile page"].map((name, index) => createStatedWriter(index + 1, name)),
  owners: [],
  possiblePairs: [],
});

const createLastingTimes = writerCount => ({ times: Array.from({ length: writerCount }, (unused, index) => ({ number: index + 1, words: "", lasts: "stays" })) });

const createWritesThatChangeTheData = writerCount => ({ writes: Array.from({ length: writerCount }, (unused, index) => ({ number: index + 1, words: WORDS_OF_A_WRITE, does: "changes" })) });

const createChanges = ways => ({ changes: ways.map((change, index) => ({ number: index + 1, words: WORDS_OF_A_WRITE, change })) });

test("should find a decision with another answer when 1 place contradicts it", () => {
  // given
  const answers = { ...createSameDecision({ 1: "repeats", 2: "contradicts" }), whoDecidesIt: createDeciders("Cart", { 1: undefined }) };

  // when
  const finding = decideWhereBothSidesAgree(answers);

  // then
  assert.deepEqual(finding, {
    why: 'The text answers 1 question in different ways: "An order above 50 euros ships free" and "Each order pays 4 euros for delivery".',
    cites: { decision: [1], otherDecisions: [2] },
    shown: { rank: 0 },
  });
});

test("should find a repeated decision when 2 abstractions work out the answer on their own", () => {
  // given
  const answers = { ...createSameDecision(), whoDecidesIt: createDeciders("Cart", { 2: "Basket page" }) };

  // when
  const finding = decideWhereBothSidesAgree(answers);

  // then
  assert.deepEqual(finding, {
    why: "Cart and Basket page each decide on their own what this rule says: \"An order above 50 euros ships free\". A change of 1 leaves the others as they are.",
    cites: { decision: [1], otherDecisions: [2] },
    shown: { rank: 1 },
  });
});

test("should state the 2 deciders and the contradiction and cite both places when 1 place repeats the decision and another contradicts it", () => {
  // given
  const answers = { ...createSameDecision({ 1: "contradicts", 2: "repeats" }), whoDecidesIt: createDeciders("Cart", { 2: "Basket page" }) };

  // when
  const finding = decideWhereBothSidesAgree(answers);

  // then
  assert.match(finding.why, /Cart and Basket page each decide on their own what this rule says: /);
  assert.match(finding.why, /The text answers 1 question in different ways: /);
  assert.deepEqual(finding.cites, { decision: [1], otherDecisions: [1, 2] });
});

test("should join the names of 3 abstractions with commas and 1 and when each works out the answer", () => {
  // given
  const answers = { ...createSameDecision({ 1: "repeats", 2: "repeats" }), whoDecidesIt: createDeciders("Cart", { 1: "a Basket page", 2: "Invoice" }) };

  // when
  const finding = decideWhereBothSidesAgree(answers);

  // then
  assert.ok(finding.why.startsWith("Cart, Basket page and Invoice each decide on their own what this rule says: "), finding.why);
});

test("should pass when 2 names of the deciders differ only by an article and by case", () => {
  // given
  const answers = { ...createSameDecision(), whoDecidesIt: createDeciders("Cart", { 2: "the cart " }) };

  // when
  const finding = decideWhereBothSidesAgree(answers);

  // then
  assert.equal(finding, undefined);
});

test("should leave out the decider of a place that does not repeat the decision", () => {
  // given
  const answers = { ...createSameDecision({ 1: "neither", 2: "repeats" }), whoDecidesIt: createDeciders("Cart", { 1: "Basket page", 2: undefined }) };

  // when
  const finding = decideWhereBothSidesAgree(answers);

  // then
  assert.equal(finding, undefined);
});

test("should pass when 2 places give the same answer and the text names no abstraction that works it out", () => {
  // given
  const answers = { ...createSameDecision(), whoDecidesIt: createDeciders(undefined, { 2: undefined }) };

  // when
  const decision = decideWhereBothSidesAgree(answers);

  // then
  assert.equal(decision, undefined);
});

test("should pass when no other place settles the same point", () => {
  // given
  const whereElseItIsDecided = { samePoint: [] };

  // when
  const finding = DECISION_IN_SEVERAL_PLACES.decide({ whereElseItIsDecided }, SHIPPING_DECISION_FIELDS);

  // then
  assert.equal(finding, undefined);
});

test("should pass when the comparison leaves out the only place that settles the same point", () => {
  // given
  const answers = { whereElseItIsDecided: { samePoint: [2] }, repeatsOrContradicts: createPlaces({}) };

  // when
  const finding = decideWhereBothSidesAgree(answers);

  // then
  assert.equal(finding, undefined);
});

test("should pass when the comparison names only a place that no earlier answer found", () => {
  // given
  const answers = { whereElseItIsDecided: { samePoint: [2] }, repeatsOrContradicts: createPlaces({ 1: "contradicts" }) };

  // when
  const finding = decideWhereBothSidesAgree(answers);

  // then
  assert.equal(finding, undefined);
});

for (const [condition, samePoint, isAsked] of [
  ["another place settles the same point", [2], true],
  ["no other place settles the same point", [], false],
]) {
  test(`should ${isAsked ? "" : "not "}ask whether a place repeats the decision when ${condition}`, () => {
    // given
    const answers = { whereElseItIsDecided: { samePoint } };

    // when
    const isTheStepAsked = DECISION_IN_SEVERAL_PLACES.steps.repeatsOrContradicts.when(answers);

    // then
    assert.equal(isTheStepAsked, isAsked);
  });
}

for (const [condition, answers, isAsked] of [
  ["1 of 2 places repeats the decision", createSameDecision({ 1: "contradicts", 2: "repeats" }), true],
  ["no other place settles the same point", { whereElseItIsDecided: { samePoint: [] } }, false],
  ["the only other place contradicts the decision", createSameDecision({ 2: "contradicts" }), false],
]) {
  test(`should ${isAsked ? "" : "not "}ask who decides when ${condition}`, () => {
    // when
    const isTheStepAsked = DECISION_IN_SEVERAL_PLACES.steps.whoDecidesIt.when(answers);

    // then
    assert.equal(isTheStepAsked, isAsked);
  });
}

test("should find data without 1 owner and cite each writer once when 2 pieces of data share a writer", () => {
  // given
  const shared = [
    { data: "loyalty points", writers: [1, 2] },
    { data: "birthday", writers: [2, 3] },
  ];
  const answers = { whoWritesTheSameData: { shared }, whoChangesItWithoutTheOwner: createChanges(["itself", "itself", "itself"]), howLongEachWriterWrites: createLastingTimes(3), whoChangesWhatAnotherWrote: createWritesThatChangeTheData(3) };

  // when
  const finding = CHANGE_IN_SEVERAL_PLACES.decide(answers, WRITERS_OF_THE_CUSTOMER);

  // then
  assert.deepEqual(finding, {
    why: "Checkout and Nightly job each change Customer on their own: loyalty points. Nightly job and Profile page each change Customer on their own: birthday. No 1 abstraction owns the change.",
    cites: { writers: [1, 2, 3] },
  });
});

test("should join the names of 3 writers with commas and 1 and when each changes the same data itself", () => {
  // given
  const shared = [{ data: "loyalty points", writers: [1, 2, 3] }];
  const answers = { whoWritesTheSameData: { shared }, whoChangesItWithoutTheOwner: createChanges(["itself", "itself", "itself"]), howLongEachWriterWrites: createLastingTimes(3), whoChangesWhatAnotherWrote: createWritesThatChangeTheData(3) };

  // when
  const finding = CHANGE_IN_SEVERAL_PLACES.decide(answers, WRITERS_OF_THE_CUSTOMER);

  // then
  assert.equal(finding.why, "Checkout, Nightly job and Profile page each change Customer on their own: loyalty points. No 1 abstraction owns the change.");
});

test("should pass when 1 writer changes the data itself and every other one asks the owner", () => {
  // given
  const shared = [{ data: "loyalty points", writers: [1, 2] }];
  const answers = { whoWritesTheSameData: { shared }, whoChangesItWithoutTheOwner: createChanges(["itself", "asks the owner", "not said"]), howLongEachWriterWrites: createLastingTimes(3) };

  // when
  const finding = CHANGE_IN_SEVERAL_PLACES.decide(answers, WRITERS_OF_THE_CUSTOMER);

  // then
  assert.equal(finding, undefined);
});

test("should ask the writer for the owner of the data when the text does not say how 1 writer changes it", () => {
  // given
  const shared = [{ data: "loyalty points", writers: [1, 2] }];
  const answers = { whoWritesTheSameData: { shared }, whoChangesItWithoutTheOwner: createChanges(["itself", "not said", "asks the owner"]), howLongEachWriterWrites: createLastingTimes(3) };

  // when
  const decision = CHANGE_IN_SEVERAL_PLACES.decide(answers, WRITERS_OF_THE_CUSTOMER);

  // then
  assert.deepEqual(decision, {
    consider: "Checkout and Nightly job change Customer: loyalty points. Which 1 abstraction owns each piece of data, so that every other one asks it for the change?",
    cites: { writers: [1, 2] },
  });
});

test("should pass and not ask who changes the data when each piece of data has 1 writer", () => {
  // given
  const answers = { whoWritesTheSameData: { shared: [{ data: "loyalty points", writers: [1] }] } };

  // when
  const finding = CHANGE_IN_SEVERAL_PLACES.decide(answers, WRITERS_OF_THE_CUSTOMER);
  const isTheStepAsked = CHANGE_IN_SEVERAL_PLACES.steps.whoChangesItWithoutTheOwner.when(answers);

  // then
  assert.equal(finding, undefined);
  assert.equal(isTheStepAsked, false);
});

const createOrderStatus = ({ writerNames = ["Order service", "Parcel job"], ownerNames = ["Order service"], possiblePairs = [] } = {}) => ({
  name: "order status",
  statements: [],
  writers: writerNames.map((name, index) => ({ ...createStatedWriter(index + 1, name), ...(ownerNames.includes(name) ? { isTheOwner: true } : {}) })),
  owners: ownerNames.map((name, index) => ({ number: index + 1, name, abstractionId: `design:/${name}` })),
  possiblePairs,
});

const createAnswersOfTheStatus = (...ways) => ({
  whoWritesTheSameData: { shared: [{ data: "the state of an order", writers: ways.map((way, index) => index + 1) }] },
  whoChangesItWithoutTheOwner: createChanges(ways),
  howLongEachWriterWrites: createLastingTimes(ways.length),
});

test("should ask whether 2 writers with 1 name are 1 thing when they are a possible pair", () => {
  // given
  const fields = createOrderStatus({ writerNames: ["Order", "Order"], ownerNames: [], possiblePairs: [["Order", "Order"]] });

  // when
  const decision = CHANGE_IN_SEVERAL_PLACES.decide(createAnswersOfTheStatus("itself", "itself"), fields);

  // then
  assert.ok(decision.consider.includes("Are they 1 thing?"));
});

test("should ask whether 2 writers are 1 thing when only a possible pair makes them 2 and nobody is stated as the owner", () => {
  // given
  const fields = createOrderStatus({ writerNames: ["Order service", "Orders service"], ownerNames: [], possiblePairs: [["Order service", "Orders service"]] });

  // when
  const decision = CHANGE_IN_SEVERAL_PLACES.decide(createAnswersOfTheStatus("itself", "itself"), fields);

  // then
  assert.deepEqual(decision, {
    consider: "The text names Order service and Orders service. Are they 1 thing? If they are 2, each changes the order status on its own.",
    cites: { writers: [1, 2] },
  });
});

const createAnswersOfTheOwnedStatus = (...ways) => ({ whoChangesTheOwnedData: createChanges(ways), howLongEachWriterWritesTheOwnedData: createLastingTimes(ways.length), whoChangesWhatTheOwnerWrote: createWritesThatChangeTheData(ways.length) });

const PAIR_OF_THE_OWNER = Object.freeze([["Order service", "Orders service"]]);

const OWNED_STATUS_RESULTS = [
  ["find a change beside the owner", "another writer changes the data itself", {}, ["itself", "itself"], { why: "Order service owns order status, and Parcel job changes it too.", cites: { owners: [1], writers: [2] } }],
  ["find a change beside the owner", "the only writer is another one and changes the data itself", { writerNames: ["Parcel job"] }, ["itself"], { why: "Order service owns order status, and Parcel job changes it too.", cites: { owners: [1], writers: [1] } }],
  [
    "find a change beside the owner that names both writers",
    "2 other writers change the data themselves",
    { writerNames: ["Order service", "Parcel job", "Till"] },
    ["itself", "itself", "itself"],
    { why: "Order service owns order status, and Parcel job and Till change it too.", cites: { owners: [1], writers: [2, 3] } },
  ],
  [
    "ask how the writer changes the data",
    "the text does not say it of another writer",
    {},
    ["itself", "not said"],
    { consider: "Order service owns order status. Does Parcel job ask it for the change, or does it change the data itself?", cites: { owners: [1], writers: [2] } },
  ],
  [
    "ask how the writer changes the data",
    "the text does not say it of the only writer, which is not the owner",
    { writerNames: ["Parcel job"] },
    ["not said"],
    { consider: "Order service owns order status. Does Parcel job ask it for the change, or does it change the data itself?", cites: { owners: [1], writers: [1] } },
  ],
  [
    "ask whether the writer is the owner",
    "the writer is a possible pair of the owner",
    { writerNames: ["Order service", "Orders service"], possiblePairs: PAIR_OF_THE_OWNER },
    ["itself", "itself"],
    { consider: "The text names Order service and Orders service. Are they 1 thing? If they are 2, each changes the order status on its own.", cites: { owners: [1], writers: [2] } },
  ],
  [
    "ask whether the writer is the owner",
    "the only writer is a possible pair of the owner",
    { writerNames: ["Orders service"], possiblePairs: PAIR_OF_THE_OWNER },
    ["itself"],
    { consider: "The text names Order service and Orders service. Are they 1 thing? If they are 2, each changes the order status on its own.", cites: { owners: [1], writers: [1] } },
  ],
  ["pass", "every other writer asks the owner", {}, ["itself", "asks the owner"], undefined],
  ["pass", "the only writer is another one and asks the owner", { writerNames: ["Parcel job"] }, ["asks the owner"], undefined],
];

for (const [result, condition, statusOverrides, ways, expectedDecision] of OWNED_STATUS_RESULTS) {
  test(`should ${result} when the text names 1 owner and ${condition}`, () => {
    // given
    const fields = createOrderStatus(statusOverrides);

    // when
    const decision = CHANGE_IN_SEVERAL_PLACES.decide(createAnswersOfTheOwnedStatus(...ways), fields);

    // then
    assert.deepEqual(decision, expectedDecision);
  });
}

const QUESTION_HOW_THE_WRITER_CHANGES_THE_STATUS = Object.freeze({
  consider: "Order service owns order status. Does Parcel job ask it for the change, or does it change the data itself?",
  cites: { owners: [1], writers: [1] },
});

const FINDING_ON_THE_WRITER = Object.freeze({ why: "Order service owns order status, and Parcel job changes it too.", cites: { owners: [1], writers: [1] } });

for (const [result, condition, words, expectedDecision] of [
  ["ask how the writer changes the data", "gives no words", "", QUESTION_HOW_THE_WRITER_CHANGES_THE_STATUS],
  ["ask how the writer changes the data", "gives words that the text does not hold", "corrects the list", QUESTION_HOW_THE_WRITER_CHANGES_THE_STATUS],
  ["find a change beside the owner", "quotes what the writer is stated as", "Writes into the table.", FINDING_ON_THE_WRITER],
  ["find a change beside the owner", "quotes a statement", "stamps the parcel", FINDING_ON_THE_WRITER],
  ["find a change beside the owner", "quotes a call of the writer", "sets the state", FINDING_ON_THE_WRITER],
]) {
  test(`should ${result} when an answer of itself ${condition}`, () => {
    // given
    const status = createOrderStatus({ writerNames: ["Parcel job"] });
    const fields = { ...status, statements: [{ text: "Each evening it stamps the parcel" }], writers: [{ ...status.writers[0], asks: "sets the state of Order" }] };
    const answers = { whoChangesTheOwnedData: { changes: [{ number: 1, words, change: "itself" }] }, howLongEachWriterWritesTheOwnedData: createLastingTimes(1), whoChangesWhatTheOwnerWrote: createWritesThatChangeTheData(1) };

    // when
    const decision = CHANGE_IN_SEVERAL_PLACES.decide(answers, fields);

    // then
    assert.deepEqual(decision, expectedDecision);
  });
}

const FIRST_STEPS_BY_WRITERS_AND_OWNERS = [
  ["the only writer is not the owner", { writerNames: ["Parcel job"] }, ["whoChangesTheOwnedData"]],
  ["another writer stands beside the owner", {}, ["whoChangesTheOwnedData"]],
  ["the only writer is the owner", { writerNames: ["Order service"] }, []],
  ["1 writer has no stated owner", { writerNames: ["Parcel job"], ownerNames: [] }, []],
  ["2 writers have no stated owner", { ownerNames: [] }, ["whoWritesTheSameData"]],
  ["2 writers have 2 stated owners", { ownerNames: ["Order service", "Checkout"] }, []],
  ["1 writer has 2 stated owners", { writerNames: ["Parcel job"], ownerNames: ["Order service", "Checkout"] }, []],
];

for (const [condition, statusOverrides, expectedStepNames] of FIRST_STEPS_BY_WRITERS_AND_OWNERS) {
  test(`should ask ${expectedStepNames.join() || "nothing"} first when ${condition}`, () => {
    // given
    const fields = createOrderStatus(statusOverrides);

    // when
    const askedStepNames = ["whoWritesTheSameData", "whoChangesTheOwnedData"].filter(stepName => CHANGE_IN_SEVERAL_PLACES.steps[stepName].when({}, fields));

    // then
    assert.deepEqual(askedStepNames, expectedStepNames);
  });
}

test("should pass when no step of the data is asked", () => {
  // given
  const fields = createOrderStatus({ writerNames: ["Order service"] });

  // when
  const decision = CHANGE_IN_SEVERAL_PLACES.decide({}, fields);

  // then
  assert.equal(decision, undefined);
});

for (const writerNames of [["Parcel job"], ["Order service", "Parcel job"]]) {
  test(`should ask with no answer which owner is right when the text names 2 owners and ${writerNames.length} writer(s)`, () => {
    // given
    const fields = createOrderStatus({ writerNames, ownerNames: ["Order service", "Checkout"] });

    // when
    const decision = CHANGE_IN_SEVERAL_PLACES.decide({}, fields);

    // then
    assert.deepEqual(decision, {
      consider: "The text names Order service and Checkout as the owner of order status. Which 1 owns it?",
      cites: { owners: [1, 2] },
    });
  });
}

test("should ask whether 2 deciders are 1 thing when only a possible pair makes them 2", () => {
  // given
  const answers = { ...createSameDecision(), whoDecidesIt: createDeciders("Cart", { 2: "Carts" }) };

  // when
  const decision = decideWhereBothSidesAgree(answers, { ...SHIPPING_DECISION_FIELDS, possiblePairs: [["cart", "Carts"]] });

  // then
  assert.deepEqual(decision, {
    consider: "The text names Cart and Carts. Are they 1 thing? If they are 2, each decides on its own what this rule says: \"An order above 50 euros ships free\".",
    cites: { decision: [1], otherDecisions: [2] },
  });
});

test("should pass when the only check expects the answer of the rule and no other place states the decision", () => {
  // given
  const answers = { whichTestsContradictIt: { differing: [] } };

  // when
  const finding = decideWhereBothSidesAgree(answers);

  // then
  assert.equal(finding, undefined);
});

test("should find a check with another answer and cite the decision and the check when a check differs", () => {
  // given
  const answers = createDifferingCheck(1);

  // when
  const finding = decideWhereBothSidesAgree(answers);

  // then
  assert.deepEqual(finding, {
    why: "A check in the text uses another answer than the rule that it checks: \"an order of 40 euros ships free\".",
    cites: { decision: [1], checkingTexts: [1] },
    shown: { rank: 0 },
  });
});

test("should pass when the text holds no check and no other place states the decision", () => {
  // when
  const finding = DECISION_IN_SEVERAL_PLACES.decide({}, SHIPPING_DECISION_FIELDS);
  const isTheStepAsked = DECISION_IN_SEVERAL_PLACES.steps.whichTestsContradictIt.when({}, { checkingTexts: [] });

  // then
  assert.equal(finding, undefined);
  assert.equal(isTheStepAsked, false);
});

test("should give the finding of the 2 deciders first and cite both sets of places when a check differs too", () => {
  // given
  const answers = { ...createSameDecision(), whoDecidesIt: createDeciders("Cart", { 2: "Basket page" }), ...createDifferingCheck(2) };

  // when
  const finding = decideWhereBothSidesAgree(answers);

  // then
  assert.deepEqual(finding, {
    why: "Cart and Basket page each decide on their own what this rule says: \"An order above 50 euros ships free\". A change of 1 leaves the others as they are. A check in the text uses another answer than the rule that it checks: \"an order of 20 euros ships free\".",
    cites: { decision: [1], otherDecisions: [2], checkingTexts: [2] },
    shown: { rank: 0 },
  });
});
