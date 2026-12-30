import test from "node:test";
import assert from "node:assert/strict";
import { createAnswersWithNoGroup, createDirectPartAnswer, createFields, createPlaceAnswer, importUnnamedPartModule, LATER_QUESTIONS } from "./unnamedPartFixture.mjs";

const { UP } = await importUnnamedPartModule("UP.mjs");

const { steps, decide } = UP.checks.detailsAmongParts;

const PICNIC = createFields("Picnic", { innerAbstractions: ["Bread", "Cheese", "Blanket corners", "Blanket colour"] });

const NO_GROUP_IN_THE_PICNIC = createAnswersWithNoGroup("innerAbstractions", 4);

const BLANKET_GROUP = Object.freeze({ anyGroup: "some", groups: [{ members: [3, 4], thing: "Blanket" }] });

const BLANKET_LINE = "Blanket has no name here. Its details: Blanket corners, Blanket colour";

const SHOP_ORDER = createFields("Order", { innerAbstractions: ["number", "total", "cardNumber", "cardExpiry", "placedOn"] });

const NO_GROUP_IN_THE_ORDER = createAnswersWithNoGroup("innerAbstractions", 5);

const listAskedSteps = (answers, fields) => Object.entries(steps).filter(([, { when }]) => when(answers, fields)).map(([stepName]) => stepName);

const listSentences = finding => (finding?.lines ?? []).map(({ name, text }) => `${name} ${text}`);

const listParts = finding => (finding?.lines ?? []).map(({ name, cites }) => [name, cites.innerAbstractions]);

const createTogether = (thing, members) => ({ anyGroup: "some", groups: [{ members, thing }] });

const createSmallerThing = (thing, members) => ({ first: "some about a smaller thing", groups: [{ thing, members }] });

test("should ask all 6 questions on a list at once when the check starts", () => {
  // when
  const askedSteps = listAskedSteps({}, PICNIC);
  const stepsThatWait = Object.values(steps).filter(({ after }) => after !== undefined);

  // then
  assert.deepEqual(askedSteps, ["WhichAreTogether", ...LATER_QUESTIONS].map(question => `innerAbstractions${question}`));
  assert.deepEqual(stepsThatWait, []);
});

test("should find nothing when only the question on what is together names a group", () => {
  // given
  const answers = { ...NO_GROUP_IN_THE_PICNIC, innerAbstractionsWhichAreTogether: BLANKET_GROUP };

  // when
  const finding = decide(answers, PICNIC);

  // then
  assert.equal(finding, undefined);
});

for (const [secondQuestion, answer] of [
  ["WhetherEachIsADirectPart", createDirectPartAnswer(4, { 3: "Blanket" })],
  ["WhereEachBelongs", createPlaceAnswer(4, { 3: "Blanket" })],
  ["WhichNamesOnlyListSteps", { numbers: [4] }],
]) {
  test(`should report the group when ${secondQuestion} names 1 of its entries`, () => {
    // given
    const answers = { ...NO_GROUP_IN_THE_PICNIC, innerAbstractionsWhichAreTogether: BLANKET_GROUP, [`innerAbstractions${secondQuestion}`]: answer };

    // when
    const finding = decide(answers, PICNIC);

    // then
    assert.equal(listSentences(finding)[0], BLANKET_LINE);
  });
}

for (const [question, answer] of [
  ["WhereEachBelongs", createPlaceAnswer(5, { 3: "Card" })],
  ["WhetherSomeTellOf1SmallerThing", createSmallerThing("Card", [3])],
]) {
  test(`should find nothing when ${question} alone names 1 entry alone`, () => {
    // given
    const answers = { ...NO_GROUP_IN_THE_ORDER, [`innerAbstractions${question}`]: answer };

    // when
    const finding = decide(answers, SHOP_ORDER);

    // then
    assert.equal(finding, undefined);
  });
}

test("should report 1 entry alone when the place question and the question on a smaller thing both name it", () => {
  // given
  const answers = {
    ...NO_GROUP_IN_THE_ORDER,
    innerAbstractionsWhereEachBelongs: createPlaceAnswer(5, { 3: "Card" }),
    innerAbstractionsWhetherSomeTellOf1SmallerThing: createSmallerThing("Card", [3]),
  };

  // when
  const finding = decide(answers, SHOP_ORDER);

  // then
  assert.deepEqual(listParts(finding), [["Card", [3]]]);
});

test("should find nothing when only the question on steps confirms the question on a smaller thing", () => {
  // given
  const answers = {
    ...NO_GROUP_IN_THE_ORDER,
    innerAbstractionsWhichNamesOnlyListSteps: { numbers: [3] },
    innerAbstractionsWhetherSomeTellOf1SmallerThing: createSmallerThing("Card", [3]),
  };

  // when
  const finding = decide(answers, SHOP_ORDER);

  // then
  assert.equal(finding, undefined);
});

const LAKE_DAY = "Day at the lake: plan for June";

for (const enclosingName of [LAKE_DAY, "Day at the lake", "enclosing Day at the lake abstraction", "the enclosing Day at the lake", "enclosing section"]) {
  test(`should name no missing part when the details belong to the enclosing abstraction in the words ${enclosingName}`, () => {
    // given
    const answers = { ...NO_GROUP_IN_THE_PICNIC, innerAbstractionsWhetherEachIsADirectPart: createDirectPartAnswer(4, { 1: enclosingName, 2: enclosingName }) };

    // when
    const finding = decide(answers, { ...PICNIC, enclosing: { name: LAKE_DAY } });

    // then
    assert.equal(finding, undefined);
  });
}

test("should keep the group when the words after enclosing are another name than the enclosing abstraction", () => {
  // given
  const answers = { ...NO_GROUP_IN_THE_PICNIC, innerAbstractionsWhetherEachIsADirectPart: createDirectPartAnswer(4, { 1: "enclosing food section", 2: "enclosing food section" }) };

  // when
  const finding = decide(answers, { ...PICNIC, enclosing: { name: LAKE_DAY } });

  // then
  assert.deepEqual(listParts(finding), [["enclosing food section", [1, 2]]]);
});

test("should still confirm the group of another question when the place question answers the enclosing abstraction", () => {
  // given
  const answers = { ...NO_GROUP_IN_THE_PICNIC, innerAbstractionsWhichAreTogether: BLANKET_GROUP, innerAbstractionsWhereEachBelongs: createPlaceAnswer(4, { 3: "Day at the lake" }) };

  // when
  const finding = decide(answers, { ...PICNIC, enclosing: { name: LAKE_DAY } });

  // then
  assert.deepEqual(listSentences(finding), [BLANKET_LINE]);
});

test("should keep the group that is named after the enclosing abstraction when the names stand in code", () => {
  // given
  const answers = { ...NO_GROUP_IN_THE_PICNIC, innerAbstractionsWhetherEachIsADirectPart: createDirectPartAnswer(4, { 1: LAKE_DAY, 2: LAKE_DAY }) };

  // when
  const finding = decide(answers, { ...PICNIC, isNamedInCode: true, enclosing: { name: LAKE_DAY } });

  // then
  assert.deepEqual(listParts(finding), [[LAKE_DAY, [1, 2]]]);
});

const SALES_TABLE = createFields("Sales by shop", { innerAbstractions: ["Harbour", "Station", "All"] });

const TOTAL_ROW_LISTS_STEPS = Object.freeze({ ...createAnswersWithNoGroup("innerAbstractions", 3), innerAbstractionsWhichNamesOnlyListSteps: { numbers: [3] } });

test("should find nothing when the question on steps alone names 1 row of a document", () => {
  // when
  const finding = decide(TOTAL_ROW_LISTS_STEPS, SALES_TABLE);

  // then
  assert.equal(finding, undefined);
});

test("should report 1 row of a document when a second question names it too", () => {
  // given
  const answers = { ...TOTAL_ROW_LISTS_STEPS, innerAbstractionsWhereEachBelongs: createPlaceAnswer(3, { 3: "Summary" }) };

  // when
  const finding = decide(answers, SALES_TABLE);

  // then
  assert.deepEqual(listParts(finding), [["Summary", [3]]]);
});

test("should report 1 name in code when the question on steps alone names it", () => {
  // when
  const finding = decide(TOTAL_ROW_LISTS_STEPS, { ...SALES_TABLE, isNamedInCode: true });

  // then
  assert.deepEqual(listParts(finding), [["A part", [3]]]);
});

test("should report 1 entry alone when the direct part question alone names it", () => {
  // given
  const answers = { ...NO_GROUP_IN_THE_ORDER, innerAbstractionsWhetherEachIsADirectPart: createDirectPartAnswer(5, { 3: "Card" }) };

  // when
  const finding = decide(answers, SHOP_ORDER);

  // then
  assert.deepEqual(listParts(finding), [["Card", [3]]]);
});

test("should report the 1 entry that a group leaves out beside the group", () => {
  // given
  const basket = createFields("Basket", { innerAbstractions: ["voucherCode", "voucherRate", "items"] });
  const answers = {
    ...createAnswersWithNoGroup("innerAbstractions", 3),
    innerAbstractionsWhichAreTogether: createTogether("Voucher", [1, 2]),
    innerAbstractionsWhetherEachIsADirectPart: createDirectPartAnswer(3, { 1: "Voucher", 2: "Voucher" }),
  };

  // when
  const finding = decide(answers, basket);

  // then
  assert.deepEqual(listParts(finding), [["Voucher", [1, 2]], ["A part", [3]]]);
});

const PAYMENT = createFields("checkout", { innerAbstractions: ["CardPayment", "CashPayment", "Payment"] });

const KINDS_TOGETHER = Object.freeze({
  ...createAnswersWithNoGroup("innerAbstractions", 3),
  innerAbstractionsWhichAreTogether: createTogether("Payment", [1, 2]),
  innerAbstractionsWhereEachBelongs: createPlaceAnswer(3, { 1: "Payment" }),
});

test("should drop the group of the first question when the kinds stand beside their interface", () => {
  // when
  const finding = decide(KINDS_TOGETHER, PAYMENT);

  // then
  assert.equal(finding, undefined);
});

test("should keep the group of the first question when the direct part question calls a kind a detail", () => {
  // given
  const answers = { ...KINDS_TOGETHER, innerAbstractionsWhetherEachIsADirectPart: createDirectPartAnswer(3, { 1: "Payment" }) };

  // when
  const finding = decide(answers, PAYMENT);

  // then
  assert.deepEqual(listParts(finding), [["Payment", [1, 2]], ["Payment", [1]]]);
});

test("should report a group of the whole list when a second question names 1 of its entries", () => {
  // given
  const answers = {
    ...NO_GROUP_IN_THE_PICNIC,
    innerAbstractionsWhichAreTogether: createTogether("Outing", [1, 2, 3, 4]),
    innerAbstractionsWhichNamesOnlyListSteps: { numbers: [1] },
  };

  // when
  const finding = decide(answers, PICNIC);

  // then
  assert.deepEqual(listParts(finding).map(([, members]) => members), [[1, 2, 3, 4], [1]]);
});

for (const missingQuestion of ["WhichAreTogether", "WhereEachBelongs", "WhichSchemaTheListMatches", "WhichNamesOnlyListSteps", "WhetherSomeTellOf1SmallerThing"]) {
  test(`should keep the finding of the direct part question when the answer of ${missingQuestion} is missing`, () => {
    // given
    const answers = {
      ...NO_GROUP_IN_THE_PICNIC,
      innerAbstractionsWhetherEachIsADirectPart: createDirectPartAnswer(4, { 3: "Blanket", 4: "Blanket" }),
      [`innerAbstractions${missingQuestion}`]: undefined,
    };

    // when
    const finding = decide(answers, PICNIC);

    // then
    assert.deepEqual(listSentences(finding), [BLANKET_LINE]);
  });
}

test("should say that the part is in the list when the details belong to another entry", () => {
  // given
  const fields = createFields("Picnic", { innerAbstractions: ["Blanket", "Blanket corners", "Bread"] });
  const answers = {
    ...createAnswersWithNoGroup("innerAbstractions", 3),
    innerAbstractionsWhereEachBelongs: createPlaceAnswer(3, { 2: "1" }),
    innerAbstractionsWhetherSomeTellOf1SmallerThing: createSmallerThing("Blanket", [2]),
  };

  // when
  const finding = decide(answers, fields);

  // then
  assert.deepEqual(listSentences(finding), ["Blanket is in the list. Its detail stands beside it: Blanket corners"]);
});

for (const [reason, group] of [
  ["repeats the name of the whole", { members: [1, 2], thing: "Picnic" }],
  ["holds the whole list", { members: [1, 2, 3, 4], thing: "Outing" }],
]) {
  test(`should find nothing when the group ${reason}`, () => {
    // given
    const answers = { ...NO_GROUP_IN_THE_PICNIC, innerAbstractionsWhichAreTogether: { anyGroup: "some", groups: [group] } };

    // when
    const finding = decide(answers, PICNIC);

    // then
    assert.equal(finding, undefined);
  });
}

test("should find nothing when the head of a column already names the rows of the group", () => {
  // given
  const columnNames = ["Food", "Food", "Tool", "Tool"];
  const innerAbstractions = PICNIC.innerAbstractions.map((entry, index) => ({ ...entry, columnName: columnNames[index] }));
  const answers = { ...NO_GROUP_IN_THE_PICNIC, innerAbstractionsWhichAreTogether: BLANKET_GROUP, innerAbstractionsWhetherEachIsADirectPart: createDirectPartAnswer(4, { 3: "Blanket", 4: "Blanket" }) };

  // when
  const finding = decide(answers, { ...PICNIC, innerAbstractions });

  // then
  assert.equal(finding, undefined);
});

test("should ask about the values when the abstraction is a closed set of values", () => {
  // given
  const values = ["BREAKFAST", "LUNCH", "SERVED_HOT", "SERVED_COLD"];
  const fields = createFields("Meal", { innerAbstractions: values, publicFields: values });
  const answers = { publicFieldsWhichAreTogether: createTogether("Serving", [3, 4]), publicFieldsWhichNamesOnlyListSteps: { numbers: [3] } };

  // when
  const askedSteps = listAskedSteps({}, fields).filter(stepName => stepName.endsWith("WhichAreTogether"));
  const finding = decide(answers, fields);

  // then
  assert.deepEqual(askedSteps, ["publicFieldsWhichAreTogether"]);
  assert.deepEqual(finding.cites, { publicFields: [3, 4] });
});

test("should ask about the methods and the fields apart when a class shows 2 or more of each", () => {
  // given
  const fields = createFields("Basket", { publicMethods: ["open", "close"], publicFields: ["handleLength", "handleColour", "size"] });
  const answers = {
    ...createAnswersWithNoGroup("publicMethods", 2),
    publicFieldsWhichAreTogether: createTogether("Handle", [1, 2]),
    publicFieldsWhichNamesOnlyListSteps: { numbers: [1] },
  };

  // when
  const askedSteps = listAskedSteps({}, fields).filter(stepName => stepName.endsWith("WhichAreTogether"));
  const finding = decide(answers, fields);

  // then
  assert.deepEqual(askedSteps, ["publicMethodsWhichAreTogether", "publicFieldsWhichAreTogether"]);
  assert.deepEqual(finding.cites, { publicFields: [1, 2, 3] });
});

test("should name the enclosing abstraction among the seen fields of each question", () => {
  // when
  const stepsWithNoEnclosingName = Object.entries(steps).filter(([, { sees }]) => !sees.includes("enclosing.name")).map(([stepName]) => stepName);

  // then
  assert.deepEqual(stepsWithNoEnclosingName, []);
});

test("should ask no question on a list when it holds only 1 entry", () => {
  // given
  const fields = createFields("Basket", { publicMethods: ["open"], publicFields: ["handleLength", "size"] });

  // when
  const askedSteps = listAskedSteps({}, fields).filter(stepName => stepName.endsWith("WhichAreTogether"));

  // then
  assert.deepEqual(askedSteps, ["publicFieldsWhichAreTogether"]);
});

for (const [condition, enclosing, enclosingLine] of [
  ["without an enclosing abstraction", {}, ""],
  ["with the name of the enclosing abstraction", { enclosing: { name: "Day at the lake" } }, "Enclosing abstraction: Day at the lake\n"],
]) {
  test(`should send the same neutral message ${condition} to each of the 6 questions`, () => {
    // when
    const messages = Object.entries(steps).filter(([stepName]) => stepName.startsWith("innerAbstractions")).map(([, { writeMessage }]) => writeMessage({ ...PICNIC, ...enclosing }, {}));

    // then
    const message = `Name: Picnic\n${enclosingLine}Inner abstractions:\n1. Bread\n2. Cheese\n3. Blanket corners\n4. Blanket colour\n`;
    assert.deepEqual(messages, Array.from({ length: 6 }, () => message));
  });
}

const ORDER_FIELD_NAMES = Object.freeze([
  "id", "customerFirstName", "customerLastName", "customerEmail",
  "shippingStreet", "shippingCity", "shippingPostalCode", "shippingCountry",
  "billingStreet", "billingCity", "billingPostalCode", "billingCountry",
  "total", "status",
]);

const STORED_DIRECT_PART_ANSWER_ON_THE_ORDER = createDirectPartAnswer(14, {
  2: "customer", 3: "customer", 4: "customer",
  5: "shipping address", 6: "shipping address", 7: "shipping address", 8: "shipping address",
  9: "billing address", 10: "billing address", 11: "billing address", 12: "billing address",
});

for (const [storedRun, placeByNumber] of [
  ["every field at its place", {}],
  ["the later fields inside the first field of their part", { 3: "2", 4: "2", 6: "5", 7: "5", 8: "5", 10: "9", 11: "9", 12: "9" }],
]) {
  test(`should name the customer and both addresses of the order once each when the place question puts ${storedRun}`, () => {
    // given
    const order = createFields("Order", { publicFields: ORDER_FIELD_NAMES });
    const answers = {
      ...createAnswersWithNoGroup("publicFields", 14),
      publicFieldsWhetherEachIsADirectPart: STORED_DIRECT_PART_ANSWER_ON_THE_ORDER,
      publicFieldsWhereEachBelongs: createPlaceAnswer(14, placeByNumber),
    };

    // when
    const finding = decide(answers, order);

    // then
    assert.deepEqual(finding.lines.map(({ name, cites }) => [name, cites.publicFields]), [
      ["customer", [2, 3, 4]],
      ["shipping address", [5, 6, 7, 8]],
      ["billing address", [9, 10, 11, 12]],
    ]);
  });
}
