import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { MARKS_OF_A_HEADING, createAbstractionsFile, createChange, createPlace, createRelation, createStatedText, withTheEnrichments } from "./abstractionsFixture.mjs";
import { CHECKOUT_ID, COUPON_RULE_ID, DELIVERY_ID, DISCOUNT_ID, ORDER_ID, PRICING_ID, SHIPPING_RULE_ID, createDiscountValue, createOrder, createRule, createService, createShopFile } from "./matchFixture.mjs";
import { ASK_SCRIPTS_FOLDER } from "./planFixture.mjs";
import { createTextsThatCheckARule } from "../../../../../plugins/laminar/skills/review/scripts/enrichments/declarations/TextsThatCheckARule.mjs";
import { createPossiblyTheSame } from "../../../../../plugins/laminar/skills/review/scripts/enrichments/declarations/PossiblyTheSame.mjs";

const { listAbstractionFields, holdsWhatTheCheckNeeds, listCitedPlaces } = await import("./handBuiltFilesFixture.mjs");

test("should number the visible part as a statement and no bare name of an inner abstraction", () => {
  // given
  const abstractionsFile = createShopFile();

  // when
  const { statements } = listAbstractionFields(abstractionsFile, ORDER_ID);

  // then
  assert.deepEqual(statements.map(({ number, text, abstractionId }) => [number, text, abstractionId]), [
    [1, "1 order of a customer, from checkout to delivery", ORDER_ID],
  ]);
});

test("should give each line of the internals its own statement and source line when they stand line for line", () => {
  // given
  const order = createOrder({ visiblePart: undefined, internals: createStatedText("takes the order\nsends the order", createPlace(5, 6)) });

  // when
  const { statements } = listAbstractionFields(createAbstractionsFile([order]), ORDER_ID);

  // then
  assert.deepEqual(statements.map(({ text, place }) => [text, place.fromLine, place.toLine]), [
    ["takes the order", 5, 5],
    ["sends the order", 6, 6],
  ]);
});

test("should state only the change text when the abstraction is partial", () => {
  // given
  const change = createChange(ORDER_ID, "modified", createStatedText("adds a gift note", createPlace(9)), { isStatedOnlyInPart: true });

  // when
  const { statements } = listAbstractionFields(createAbstractionsFile([createOrder()], [], [change]), ORDER_ID);

  // then
  assert.deepEqual(statements.map(statement => statement.text), ["adds a gift note"]);
});

test("should name the enclosing abstraction of the field and no enclosing abstraction of the order", () => {
  // given
  const abstractionsFile = createShopFile();

  // when
  const enclosingNames = [DISCOUNT_ID, ORDER_ID].map(abstractionId => listAbstractionFields(abstractionsFile, abstractionId).enclosing.name);

  // then
  assert.deepEqual(enclosingNames, ["Order", undefined]);
});

test("should list every other stated decision and leave out a removed one", () => {
  // given
  const removed = createRule(PRICING_ID, "Pricing rule", 24, "a price has 2 decimals");
  const abstractionsFile = createAbstractionsFile([
    createRule(COUPON_RULE_ID, "Coupon rule", 20, "a coupon is an amount"),
    createRule(SHIPPING_RULE_ID, "Shipping rule", 22, "an order over 50 euros ships free"),
    removed,
  ], [], [createChange(PRICING_ID, "removed", createStatedText("removed"))]);

  // when
  const { otherDecisions } = listAbstractionFields(abstractionsFile, COUPON_RULE_ID);

  // then
  assert.deepEqual(otherDecisions.map(({ number, path: namePath, decision }) => [number, namePath, decision]), [[1, "Shipping rule", "an order over 50 euros ships free"]]);
});

const createHeading = (id, name, line, enclosingAbstractionId) => ({ ...createService(id, name, line), ...MARKS_OF_A_HEADING, namePlace: createPlace(line, line, name), enclosingAbstractionId });

const TITLE_ID = "document:/shop-design";

const RULES_HEADING_ID = "document:/shop-design/rules";

const DELIVERY_HEADING_ID = "document:/shop-design/rules/delivery";

const createRuleUnderAHeading = ({ id = SHIPPING_RULE_ID, name = "Shipping rule", line = 10, heading = "Delivery", ...overrides } = {}) => ({
  ...createService(id, name, line),
  decision: createStatedText("an order over 50 euros ships free", createPlace(line, line, heading)),
  ...overrides,
});

const createFileUnderHeadings = (...rules) => createAbstractionsFile([
  createHeading(TITLE_ID, "Shop design", 1, undefined),
  createHeading(RULES_HEADING_ID, "Rules", 3, TITLE_ID),
  createHeading(DELIVERY_HEADING_ID, "Delivery", 5, RULES_HEADING_ID),
  ...rules,
]);

test("should give a decision the path of its headings without the title when it stands under a nested heading", () => {
  // given
  const abstractionsFile = createFileUnderHeadings(createRuleUnderAHeading());

  // when
  const { headingPath, path: namePath } = listAbstractionFields(abstractionsFile, SHIPPING_RULE_ID);

  // then
  assert.equal(headingPath, "Rules / Delivery");
  assert.equal(namePath, "Shipping rule");
});

test("should give a decision the heading of its place alone when no abstraction is that heading", () => {
  // given
  const abstractionsFile = createFileUnderHeadings(createRuleUnderAHeading({ heading: "Returns" }));

  // when
  const { headingPath } = listAbstractionFields(abstractionsFile, SHIPPING_RULE_ID);

  // then
  assert.equal(headingPath, "Returns");
});

test("should leave the name out of the path when the name repeats the decision", () => {
  // given
  const rule = createRuleUnderAHeading({ name: "an order over 50 euros ships free", enclosingAbstractionId: CHECKOUT_ID });
  const abstractionsFile = createFileUnderHeadings(createService(CHECKOUT_ID, "Checkout service", 8), rule);

  // when
  const { path: namePath } = listAbstractionFields(abstractionsFile, SHIPPING_RULE_ID);

  // then
  assert.equal(namePath, "Checkout service");
});

test("should give no path when only headings enclose a decision that is its own name", () => {
  // given
  const rule = createRuleUnderAHeading({ name: "an order over 50 euros ships free", enclosingAbstractionId: DELIVERY_HEADING_ID });

  // when
  const { path: namePath } = listAbstractionFields(createFileUnderHeadings(rule), SHIPPING_RULE_ID);

  // then
  assert.equal(namePath, undefined);
});

test("should give each of the other decisions its own heading path when 2 of them stand under 1 heading", () => {
  // given
  const createOtherRule = (name, line, heading) => createRuleUnderAHeading({ id: `design:/${name}`, name, line, heading });
  const otherRules = [createOtherRule("gift", 11, "Delivery"), createOtherRule("coupon", 12, "Delivery"), createOtherRule("banner", 13, "Rules")];

  // when
  const { otherDecisions } = listAbstractionFields(createFileUnderHeadings(createRuleUnderAHeading(), ...otherRules), SHIPPING_RULE_ID);

  // then
  assert.deepEqual(otherDecisions.map(({ headingPath }) => headingPath), ["Rules / Delivery", "Rules / Delivery", "Rules"]);
});

test("should list each writer of the field once", () => {
  // given
  const abstractionsFile = createShopFile();
  abstractionsFile.relations.push({ ...abstractionsFile.relations[0] });

  // when
  const { writers } = listAbstractionFields(abstractionsFile, DISCOUNT_ID);

  // then
  assert.deepEqual(writers.map(({ number, abstractionId }) => [number, abstractionId]), [
    [1, CHECKOUT_ID],
    [2, PRICING_ID],
  ]);
});

const createWrite = (fromId, text, line) => createRelation({ kind: "writes", fromId, toId: DISCOUNT_ID, text, place: createPlace(line) });

const createShopFileWithRelations = relations => ({ ...createShopFile(), relations });

test("should state every distinct text of the writes of a writer in the order of the source", () => {
  // given
  const abstractionsFile = createShopFileWithRelations([
    createWrite(CHECKOUT_ID, "clears the discount", 40),
    createWrite(CHECKOUT_ID, "sets the discount", 30),
    createWrite(CHECKOUT_ID, "sets the  discount", 50),
  ]);

  // when
  const [writer] = listAbstractionFields(abstractionsFile, DISCOUNT_ID).writers;

  // then
  assert.equal(writer.statedAs, "sets the discount; clears the discount");
  assert.equal("asks" in writer, false);
});

test("should cite the line of each text of a writer", () => {
  // given
  const abstractionsFile = createShopFileWithRelations([createWrite(CHECKOUT_ID, "clears the discount", 40), createWrite(CHECKOUT_ID, "sets the discount", 30)]);
  const fields = listAbstractionFields(abstractionsFile, DISCOUNT_ID);

  // when
  const citedWriters = listCitedPlaces(fields, "writers", [1]);

  // then
  assert.deepEqual(citedWriters, [
    { abstractionId: CHECKOUT_ID, place: createPlace(30) },
    { abstractionId: CHECKOUT_ID, place: createPlace(40) },
  ]);
});

test("should give a writer as asks its calls to another writer and to the enclosing abstraction of the data", () => {
  // given
  const createCall = (relation, toId, text) => createRelation({ kind: relation, fromId: CHECKOUT_ID, toId, text, place: createPlace(60) });
  const abstractionsFile = createShopFileWithRelations([
    createWrite(CHECKOUT_ID, "sets the discount", 30),
    createWrite(PRICING_ID, "sets the discount", 31),
    createCall("calls", PRICING_ID, "asks for the price"),
    createCall("calls", ORDER_ID, "needs the order"),
    createCall("reads", PRICING_ID, "reads the price list"),
    createCall("calls", COUPON_RULE_ID, "asks for the coupon"),
  ]);

  // when
  const [writer] = listAbstractionFields(abstractionsFile, DISCOUNT_ID).writers;

  // then
  assert.equal(writer.asks, "Pricing service: asks for the price; Order: needs the order");
});

test("should give each of 2 writers of a service its own call to the service as asks", () => {
  // given
  const createCall = (fromId, line) => createRelation({ kind: "calls", fromId, toId: DISCOUNT_ID, text: "asks it to set the discount", place: createPlace(line) });
  const abstractionsFile = createShopFileWithRelations([
    createWrite(CHECKOUT_ID, "sets the discount", 30),
    createWrite(PRICING_ID, "sets the discount", 31),
    createCall(CHECKOUT_ID, 60),
    createCall(PRICING_ID, 61),
  ]);

  // when
  const { writers } = listAbstractionFields(abstractionsFile, DISCOUNT_ID);

  // then
  assert.deepEqual(writers.map(writer => writer.asks), ["discountValue: asks it to set the discount", "discountValue: asks it to set the discount"]);
});

const PRICE_CALCULATOR_ID = `${CHECKOUT_ID}/prices/price-calculator`;

const PRICES_ID = `${CHECKOUT_ID}/prices`;

const createCheckoutWithItsCalculator = () => [
  { ...createService(CHECKOUT_ID, "Checkout service", 12), innerAbstractionIds: [PRICES_ID] },
  { ...createService(PRICES_ID, "Prices", 13), enclosingAbstractionId: CHECKOUT_ID, innerAbstractionIds: [PRICE_CALCULATOR_ID] },
  { ...createService(PRICE_CALCULATOR_ID, "Price calculator", 14), enclosingAbstractionId: PRICES_ID },
];

const createFileWithTheCalculator = relations => createAbstractionsFile([createOrder(), createDiscountValue(), ...createCheckoutWithItsCalculator(), createService(PRICING_ID, "Pricing service", 16)], relations);

test("should give the only writer inside a writer that encloses it 2 levels above the line and keep the texts and the places of both", () => {
  // given
  const abstractionsFile = createFileWithTheCalculator([
    createWrite(PRICE_CALCULATOR_ID, "lowers the discount", 30),
    createWrite(CHECKOUT_ID, "sets the discount", 31),
    createWrite(CHECKOUT_ID, "lowers the discount", 32),
    createWrite(PRICING_ID, "clears the discount", 33),
  ]);
  const fields = listAbstractionFields(abstractionsFile, DISCOUNT_ID);

  // when
  const { writers } = fields;
  const citedLines = listCitedPlaces(fields, "writers", [1]).map(({ place }) => place.fromLine);

  // then
  assert.deepEqual(writers.map(({ name, statedAs }) => [name, statedAs]), [["Price calculator", "lowers the discount; sets the discount"], ["Pricing service", "clears the discount"]]);
  assert.deepEqual(citedLines, [30, 31, 32]);
});

const NIGHTLY_IMPORT_ID = `${CHECKOUT_ID}/nightly-import`;

const createFileWithTheCalculatorAndTheImport = relations => {
  const [checkout, ...prices] = createCheckoutWithItsCalculator();
  const nightlyImport = { ...createService(NIGHTLY_IMPORT_ID, "Nightly import", 15), enclosingAbstractionId: CHECKOUT_ID };
  return createAbstractionsFile([createOrder(), createDiscountValue(), { ...checkout, innerAbstractionIds: [PRICES_ID, NIGHTLY_IMPORT_ID] }, ...prices, nightlyImport], relations);
};

const WRITES_OF_THE_CALCULATOR_AND_THE_IMPORT = Object.freeze([createWrite(PRICE_CALCULATOR_ID, "lowers the discount", 30), createWrite(NIGHTLY_IMPORT_ID, "sets the discount", 31)]);

test("should keep only the 2 inner writers when the abstraction that encloses both also writes", () => {
  // given
  const abstractionsFile = createFileWithTheCalculatorAndTheImport([...WRITES_OF_THE_CALCULATOR_AND_THE_IMPORT, createWrite(CHECKOUT_ID, "changes the discount", 32)]);

  // when
  const { writers } = listAbstractionFields(abstractionsFile, DISCOUNT_ID);

  // then
  assert.deepEqual(writers.map(({ name, statedAs }) => [name, statedAs]), [["Price calculator", "lowers the discount"], ["Nightly import", "sets the discount"]]);
});

test("should give the texts of a writer on the middle of 3 levels to the only writer inside it when the outer one encloses 2", () => {
  // given
  const abstractionsFile = createFileWithTheCalculatorAndTheImport([
    ...WRITES_OF_THE_CALCULATOR_AND_THE_IMPORT,
    createWrite(CHECKOUT_ID, "changes the discount", 32),
    createWrite(PRICES_ID, "rounds the discount", 33),
  ]);

  // when
  const { writers } = listAbstractionFields(abstractionsFile, DISCOUNT_ID);

  // then
  assert.deepEqual(writers.map(({ name, statedAs }) => [name, statedAs]), [["Price calculator", "lowers the discount; rounds the discount"], ["Nightly import", "sets the discount"]]);
});

test("should give 1 writer the texts of all 3 levels when each level writes", () => {
  // given
  const abstractionsFile = createFileWithTheCalculator([
    createWrite(CHECKOUT_ID, "changes the discount", 30),
    createWrite(PRICES_ID, "rounds the discount", 31),
    createWrite(PRICE_CALCULATOR_ID, "lowers the discount", 32),
  ]);

  // when
  const { writers } = listAbstractionFields(abstractionsFile, DISCOUNT_ID);

  // then
  assert.deepEqual(writers.map(({ name, statedAs }) => [name, statedAs]), [["Price calculator", "changes the discount; rounds the discount; lowers the discount"]]);
});

test("should keep 2 writers apart when the abstraction that encloses both writes nothing", () => {
  // given
  const abstractionsFile = createFileWithTheCalculatorAndTheImport(WRITES_OF_THE_CALCULATOR_AND_THE_IMPORT);

  // when
  const { writers } = listAbstractionFields(abstractionsFile, DISCOUNT_ID);

  // then
  assert.deepEqual(writers.map(writer => writer.name), ["Price calculator", "Nightly import"]);
});

test("should keep the writer that encloses a writer as a target of its asks", () => {
  // given
  const abstractionsFile = createFileWithTheCalculator([
    createWrite(PRICE_CALCULATOR_ID, "lowers the discount", 30),
    createWrite(CHECKOUT_ID, "sets the discount", 31),
    createRelation({ kind: "calls", fromId: PRICE_CALCULATOR_ID, toId: CHECKOUT_ID, text: "reports to the checkout", place: createPlace(60) }),
    createRelation({ kind: "calls", fromId: PRICE_CALCULATOR_ID, toId: ORDER_ID, text: "asks the order to change", place: createPlace(61) }),
  ]);

  // when
  const [writer] = listAbstractionFields(abstractionsFile, DISCOUNT_ID).writers;

  // then
  assert.equal(writer.asks, "Checkout service: reports to the checkout; Order: asks the order to change");
});

test("should give a writer as asks its call to an abstraction that encloses the data 2 levels above", () => {
  // given
  const orderServiceId = "design:/order-service";
  const orderService = { ...createService(orderServiceId, "Order service", 2), innerAbstractionIds: [ORDER_ID] };
  const abstractions = [orderService, createOrder({ enclosingAbstractionId: orderServiceId }), createDiscountValue(), createService(CHECKOUT_ID, "Checkout service", 12)];
  const call = createRelation({ kind: "calls", fromId: CHECKOUT_ID, toId: orderServiceId, text: "asks it to set the discount", place: createPlace(60) });
  const abstractionsFile = createAbstractionsFile(abstractions, [createWrite(CHECKOUT_ID, "sets the discount", 30), call]);

  // when
  const [writer] = listAbstractionFields(abstractionsFile, DISCOUNT_ID).writers;

  // then
  assert.equal(writer.asks, "Order service: asks it to set the discount");
});

test("should leave a dependency on what the writer writes and on what encloses it out of the asks", () => {
  // given
  const createDependency = (toId, line) => createRelation({ kind: "depends", fromId: CHECKOUT_ID, toId, text: "Checkout --> storage", place: createPlace(line) });
  const abstractionsFile = createShopFileWithRelations([
    createWrite(CHECKOUT_ID, "sets the discount", 30),
    createDependency(DISCOUNT_ID, 60),
    createDependency(ORDER_ID, 61),
  ]);

  // when
  const [writer] = listAbstractionFields(abstractionsFile, DISCOUNT_ID).writers;

  // then
  assert.equal("asks" in writer, false);
});

test("should hold what a check needs only when each field reaches its least count", () => {
  // given
  const fields = listAbstractionFields(createShopFile(), DISCOUNT_ID);

  // when
  const holds = [{ name: 1, writers: 2 }, { writers: 3 }, { decision: 1 }, { "enclosing.name": 1 }].map(needs => holdsWhatTheCheckNeeds(fields, { needs }));

  // then
  assert.deepEqual(holds, [true, false, false, true]);
});

test("should give the abstraction and the source line of each cited number and of a cited text field", () => {
  // given
  const fields = listAbstractionFields(createAbstractionsFile([createOrder(), createDiscountValue()]), ORDER_ID);

  // when
  const citedInnerAbstractions = listCitedPlaces(fields, "innerAbstractions", [1]);
  const citedName = listCitedPlaces(fields, "name", [1]);

  // then
  assert.deepEqual(citedInnerAbstractions, [{ abstractionId: DISCOUNT_ID, place: createPlace(8) }]);
  assert.deepEqual(citedName, [{ abstractionId: ORDER_ID, place: createPlace(3) }]);
});

const createOwnership = (fromId, line) => createRelation({ kind: "owns", fromId, toId: DISCOUNT_ID, text: "keeps the discount", place: createPlace(line) });

test("should give each stated owner of the field and mark the writer that is the owner", () => {
  // given
  const abstractionsFile = createShopFileWithRelations([createWrite(CHECKOUT_ID, "sets the discount", 30), createWrite(PRICING_ID, "sets the discount", 31), createOwnership(PRICING_ID, 40)]);

  // when
  const { owners, writers } = listAbstractionFields(abstractionsFile, DISCOUNT_ID);

  // then
  assert.deepEqual(owners, [{ number: 1, name: "Pricing service", statedAs: "keeps the discount", abstractionId: PRICING_ID, place: createPlace(40) }]);
  assert.deepEqual(writers.map(writer => writer.isTheOwner), [undefined, true]);
});

test("should mark a writer as the owner and list only the inner owner when the owners enclose each other", () => {
  // given
  const abstractionsFile = createFileWithTheCalculator([createWrite(PRICE_CALCULATOR_ID, "lowers the discount", 30), createOwnership(CHECKOUT_ID, 40), createOwnership(PRICE_CALCULATOR_ID, 41)]);

  // when
  const { owners, writers } = listAbstractionFields(abstractionsFile, DISCOUNT_ID);

  // then
  assert.deepEqual(owners.map(owner => owner.name), ["Price calculator"]);
  assert.deepEqual(writers.map(writer => writer.isTheOwner), [true]);
});

for (const [relationToTheOwner, writerId, ownerId] of [
  ["encloses the owner", CHECKOUT_ID, PRICE_CALCULATOR_ID],
  ["is a part of the owner", PRICE_CALCULATOR_ID, CHECKOUT_ID],
]) {
  test(`should mark the only writer as the owner when it ${relationToTheOwner}`, () => {
    // given
    const abstractionsFile = createFileWithTheCalculator([createWrite(writerId, "lowers the discount", 30), createOwnership(ownerId, 40)]);

    // when
    const { writers } = listAbstractionFields(abstractionsFile, DISCOUNT_ID);

    // then
    assert.deepEqual(writers.map(writer => writer.isTheOwner), [true]);
  });
}

const createOwnershipOfTheCheckout = fromId => createRelation({ kind: "owns", fromId, toId: CHECKOUT_ID, text: "the checkout belongs to it", place: createPlace(41) });

for (const [ownerOfTheWriter, writerId, ownerOfTheCheckoutId, isTheOwner] of [
  ["the owner of the data", CHECKOUT_ID, PRICING_ID, true],
  ["another service", CHECKOUT_ID, DELIVERY_ID, undefined],
  ["the owner of the data by the whole that encloses it", PRICE_CALCULATOR_ID, PRICING_ID, true],
]) {
  test(`should give isTheOwner as ${isTheOwner} when the only writer belongs to ${ownerOfTheWriter}`, () => {
    // given
    const shopFile = createFileWithTheCalculator([createWrite(writerId, "lowers the discount", 30), createOwnership(PRICING_ID, 40), createOwnershipOfTheCheckout(ownerOfTheCheckoutId)]);
    const abstractionsFile = { ...shopFile, abstractions: [...shopFile.abstractions, createService(DELIVERY_ID, "Delivery service", 17)] };

    // when
    const { writers } = listAbstractionFields(abstractionsFile, DISCOUNT_ID);

    // then
    assert.deepEqual(writers.map(writer => writer.isTheOwner), [isTheOwner]);
  });
}

const createOwnershipBetween = (fromId, toId, line) => createRelation({ kind: "owns", fromId, toId, text: "it belongs to it", place: createPlace(line) });

for (const [condition, linksAboveTheWriter, isTheOwner] of [
  ["belongs to a service that belongs to the owner", [createOwnershipBetween(DELIVERY_ID, CHECKOUT_ID, 41), createOwnershipBetween(PRICING_ID, DELIVERY_ID, 42)], true],
  ["stands in a circle without the owner", [createOwnershipBetween(DELIVERY_ID, CHECKOUT_ID, 41), createOwnershipBetween(CHECKOUT_ID, DELIVERY_ID, 42)], undefined],
]) {
  test(`should give isTheOwner as ${isTheOwner} when the only writer ${condition}`, () => {
    // given
    const shopFile = createShopFileWithRelations([createWrite(CHECKOUT_ID, "lowers the discount", 30), createOwnership(PRICING_ID, 40), ...linksAboveTheWriter]);
    const abstractionsFile = { ...shopFile, abstractions: [...shopFile.abstractions, createService(DELIVERY_ID, "Delivery service", 17)] };

    // when
    const { writers } = listAbstractionFields(abstractionsFile, DISCOUNT_ID);

    // then
    assert.deepEqual(writers.map(writer => writer.isTheOwner), [isTheOwner]);
  });
}

test("should not mark a writer as the owner when only written data that encloses it belongs to the owner", () => {
  // given
  const writeOnTheOrder = createRelation({ kind: "writes", fromId: DELIVERY_ID, toId: ORDER_ID, text: "closes the order", place: createPlace(31) });
  const shopFile = createShopFileWithRelations([createWrite(SHIPPING_RULE_ID, "lowers the discount", 30), writeOnTheOrder, createOwnership(PRICING_ID, 40), createOwnershipBetween(PRICING_ID, ORDER_ID, 42)]);
  const abstractions = shopFile.abstractions.map(abstraction => (abstraction.id === SHIPPING_RULE_ID ? { ...abstraction, enclosingAbstractionId: ORDER_ID } : abstraction));
  const abstractionsFile = { ...shopFile, abstractions: [...abstractions, createService(DELIVERY_ID, "Delivery service", 17)] };

  // when
  const { writers } = listAbstractionFields(abstractionsFile, DISCOUNT_ID);

  // then
  assert.deepEqual(writers.map(writer => writer.isTheOwner), [undefined]);
});

test("should give a writer as asks its call to the owner and no ownership of its own", () => {
  // given
  const call = createRelation({ kind: "calls", fromId: CHECKOUT_ID, toId: COUPON_RULE_ID, text: "asks it to set the discount", place: createPlace(60) });
  const ownershipOfTheWriter = createRelation({ kind: "owns", fromId: CHECKOUT_ID, toId: COUPON_RULE_ID, text: "keeps the coupon", place: createPlace(61) });
  const abstractionsFile = createShopFileWithRelations([createWrite(CHECKOUT_ID, "sets the discount", 30), createOwnership(COUPON_RULE_ID, 40), call, ownershipOfTheWriter]);

  // when
  const [writer] = listAbstractionFields(abstractionsFile, DISCOUNT_ID).writers;

  // then
  assert.equal(writer.asks, "Coupon rule: asks it to set the discount");
});

test("should give every checking text with the id of the asked abstraction", () => {
  // given
  const abstractionsFile = withTheEnrichments(createShopFile(), createTextsThatCheckARule([createStatedText("a coupon of 5 takes 5 off", createPlace(33))]));

  // when
  const { checkingTexts } = listAbstractionFields(abstractionsFile, COUPON_RULE_ID);

  // then
  assert.deepEqual(checkingTexts, [
    { number: 1, headingPath: "Delivery Service", text: "a coupon of 5 takes 5 off", sourceText: "a coupon of 5 takes 5 off", abstractionId: COUPON_RULE_ID, place: createPlace(33) },
  ]);
});

for (const [condition, overridesOfTheRow, expectedText] of [
  ["its row has a name", {}, "Late parcel | Check: 1 day late gives 5 euros back"],
  ["the source names the thing on its line only in passing", { mention: "in passing" }, "Check: 1 day late gives 5 euros back"],
  ["the name on its line is another cell of the row", { mention: "not as a part" }, "Check: 1 day late gives 5 euros back"],
]) {
  test(`should give the text of a table cell that checks a rule as "${expectedText}" when ${condition}`, () => {
    // given
    const row = { ...createService("design:/late-parcel", "Late parcel", 33), ...overridesOfTheRow };
    const cell = { ...createStatedText("1 day late gives 5 euros back", createPlace(33)), cell: { columnName: "Check" } };
    const abstractionsFile = withTheEnrichments(createAbstractionsFile([createRule(COUPON_RULE_ID, "Coupon rule", 20, "a coupon is an amount"), row]), createTextsThatCheckARule([cell]));

    // when
    const [checkingText] = listAbstractionFields(abstractionsFile, COUPON_RULE_ID).checkingTexts;

    // then
    assert.equal(checkingText.text, expectedText);
    assert.equal(checkingText.sourceText, "1 day late gives 5 euros back");
  });
}

test("should give each possible pair as the 2 names", () => {
  // given
  const abstractionsFile = withTheEnrichments(createShopFile(), createPossiblyTheSame([{ ids: [CHECKOUT_ID, PRICING_ID], reason: "1 name has 1 more word at its end" }]));

  // when
  const { possiblePairs } = listAbstractionFields(abstractionsFile, ORDER_ID);

  // then
  assert.deepEqual(possiblePairs, [["Checkout service", "Pricing service"]]);
});

test("should state the further statements after the internals", () => {
  // given
  const order = createOrder({ internals: createStatedText("takes the order", createPlace(5)), furtherStatements: [createStatedText("sends the order", createPlace(9))] });

  // when
  const { statements } = listAbstractionFields(createAbstractionsFile([order, createDiscountValue()]), ORDER_ID);

  // then
  assert.deepEqual(statements.map(statement => statement.text), ["1 order of a customer, from checkout to delivery", "takes the order", "sends the order"]);
});

test("should show a write 1 time to the questions on the calls and on the users when 2 headings state it in the same words", () => {
  // given
  const abstractionsFile = createShopFileWithRelations([createWrite(CHECKOUT_ID, "sets the discount", 30), createWrite(CHECKOUT_ID, "sets the discount", 50)]);

  // when
  const { calls } = listAbstractionFields(abstractionsFile, CHECKOUT_ID);
  const { users } = listAbstractionFields(abstractionsFile, DISCOUNT_ID);

  // then
  assert.deepEqual([calls, users].map(lines => lines.map(({ place }) => place.fromLine)), [[30], [30]]);
});

test("should say the limits and the declared types of a writer in the order of their lines", () => {
  // given
  const writer = { ...createService(CHECKOUT_ID, "checkout service", 57), limits: [createStatedText("needs a signed in user", createPlace(58))], declaredTypes: [createStatedText("placeOrder returns an order", createPlace(60))] };
  const write = createRelation({ kind: "writes", fromId: CHECKOUT_ID, toId: ORDER_ID, place: createPlace(61), text: "the checkout service sets the order" });

  // when
  const [{ saidOfIt }] = listAbstractionFields(createAbstractionsFile([createOrder(), writer], [write]), ORDER_ID).writersUnderTheirHeadings;

  // then
  assert.ok(saidOfIt.indexOf("needs a signed in user") < saidOfIt.indexOf("placeOrder returns an order"), saidOfIt);
});
