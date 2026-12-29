import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";
import { CHEESE_SHOP_LINES, createAnswersOnTheRules, createGroupsOfTheLines } from "./textFixture.mjs";

const { createReadingOfStage1, createReadingOfStage2, DropReason } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextReading.mjs"));
const { listSentencesOfTheGroup } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextGroups.mjs"));

const createStated = (text, fromLine, toLine = fromLine) => ({ text, fromLine, toLine });

const createGroups = arrows => createGroupsOfTheLines(CHEESE_SHOP_LINES).map(group => {
  const sentences = listSentencesOfTheGroup(group, { arrows });
  return { ...group, sentences, relationSentences: sentences };
});

const listAbstractions = reading => reading.readings.flatMap(each => each.abstractions);

const createAnswered = (ask, answer, target = {}) => ({ askedPart: { ask, groupNumber: 1, ...target }, answer });

const ORDER_SERVICE = createStated("Order service", 5);

const PICK_LIST = createStated("pick list", 5, 6);

const NAMES_BY_GROUP_NUMBER_MAP = new Map([[1, [ORDER_SERVICE, PICK_LIST]]]);

const TAKES_AN_ORDER = createStated("The Order service takes an order, e.g. Gouda.", 5);

const WRITES_THE_PICK_LIST = createStated("It writes the pick list.", 5, 6);

const CHEESES_OF_AN_ORDER = createStated("the cheeses of 1 order", 8);

test("should make a thing of each row and an owns relation to each thing of an owned column", () => {
  // given
  const columns = [{ number: 1, holds: "name" }, { number: 2, holds: "owned" }];

  // when
  const reading = createReadingOfStage1([createAnswered("EA1-what-each-column-holds", { columns }, { tableIndex: 0 })], createGroups());

  // then
  assert.deepEqual(reading.readings.map(each => each.origin), ["table", "sentence"]);
  assert.deepEqual(listAbstractions(reading).map(abstraction => [abstraction.key, abstraction.name]), [
    ["row-14", createStated("Order service", 14)],
    ["row-14-2-1", createStated("orders", 14)],
    ["row-14-2-2", createStated("carts", 15)],
  ]);
  assert.deepEqual(listAbstractions(reading)[0].sourceWord, { ...createStated("Service", 12), columnName: "Service" });
  assert.deepEqual(reading.readings[0].relations.map(relation => [relation.relation, relation.fromKey, relation.toKey]), [["owns", "row-14", "row-14-2-1"], ["owns", "row-14", "row-14-2-2"]]);
});

test("should put an item with a name under the item with a name above it when it is nested", () => {
  // given
  const items = [{ number: 1, starts: "name" }, { number: 2, starts: "name" }, { number: 3, starts: "statement" }];

  // when
  const reading = createReadingOfStage1([createAnswered("EA2-what-each-list-item-is", { items }, { listIndex: 0 })], createGroups());

  // then
  assert.deepEqual(listAbstractions(reading).map(abstraction => [abstraction.key, abstraction.enclosingKey]), [["item-8", undefined], ["item-9", "item-8"]]);
});

test("should drop and list a name when it does not stand in its sentence", () => {
  // given
  const names = [{ sentence: 1, name: "Order service" }, { sentence: 2, name: "warehouse" }];

  // when
  const reading = createReadingOfStage1([createAnswered("EA3-which-things-are-named", { names })], createGroups());

  // then
  assert.deepEqual(listAbstractions(reading).map(abstraction => abstraction.name), [ORDER_SERVICE]);
  assert.deepEqual(reading.dropped, [{ ask: "EA3-which-things-are-named", fromLine: 5, toLine: 6, text: "warehouse", reason: DropReason.NOT_IN_ITS_SENTENCE }]);
});

test("should list the lines of a question when no answer came back", () => {
  // given
  const answered = [createAnswered("EA3-which-things-are-named", undefined)];

  // when
  const reading = createReadingOfStage1(answered, createGroups());

  // then
  assert.deepEqual(reading.readings.flatMap(each => each.unread), [{ fromLine: 5, toLine: 15, reason: "no answer came back for EA3-which-things-are-named" }]);
});

test("should make rules, relations, statements and checking texts of the answers of stages 2 and 3", () => {
  // given
  const rules = [
    { number: 1, rule: "states" },
    { number: 2, rule: "none" },
    { number: 3, rule: "tries out" },
    { number: 4, rule: "none" },
    { number: 5, rule: "none" },
  ];
  const statements = [
    { sentence: 1, name: 1, says: "does" },
    { sentence: 3, name: 2, says: "is for" },
    { sentence: 4, name: 2, says: "is for" },
    { sentence: 5, name: 2, says: "is new" },
  ];
  const answered = [
    createAnswered("EA6-what-is-said-of-each-thing", { statements }),
    createAnswered("EA5-how-things-relate", { relations: [{ sentence: 2, from: 1, relation: "writes", to: 2 }] }),
    ...createAnswersOnTheRules(rules),
  ];

  // when
  const reading = createReadingOfStage2(answered, createGroups(), NAMES_BY_GROUP_NUMBER_MAP);

  // then
  assert.deepEqual(reading.abstractions, [
    { key: "order service", name: ORDER_SERVICE, internals: TAKES_AN_ORDER, limits: [], reason: "text: a sentence names it" },
    { key: "pick list in line 8", name: createStated("Pick list", 8), visiblePart: CHEESES_OF_AN_ORDER, limits: [], reason: "text: a sentence names it" },
    {
      key: "pick list",
      name: PICK_LIST,
      visiblePart: createStated("prints 1 label", 9),
      limits: [],
      reason: "text: a sentence names it",
      change: "created",
      changeText: createStated("Prints the list every morning.", 10),
    },
    { key: "label printer in line 9", name: createStated("Label printer", 9), internals: createStated("prints 1 label", 9), limits: [], reason: "text: a sentence names it" },
    { key: "rule-1-1", name: TAKES_AN_ORDER, limits: [], reason: "text: the sentence states a rule", decision: TAKES_AN_ORDER },
  ]);
  assert.deepEqual(reading.relations, [{ relation: "writes", fromKey: "order service", toKey: "pick list", text: WRITES_THE_PICK_LIST }]);
  assert.deepEqual(reading.checkingTexts, [CHEESES_OF_AN_ORDER]);
});

test("should leave a rule under its heading when its sentence names the thing that works it out", () => {
  // when
  const reading = createReadingOfStage2(createAnswersOnTheRules([{ number: 1, rule: "states" }]), createGroups(), NAMES_BY_GROUP_NUMBER_MAP);

  // then
  const [rule] = reading.abstractions.filter(each => each.decision !== undefined);
  assert.deepEqual([rule.decision, rule.enclosingKey], [TAKES_AN_ORDER, undefined]);
});

for (const [ruleAlone, checkingTexts] of [["none", []], ["tries out", [TAKES_AN_ORDER]]]) {
  test(`should make no rule of a sentence when the question on it alone answers ${ruleAlone}`, () => {
    // when
    const reading = createReadingOfStage2(createAnswersOnTheRules([{ number: 1, rule: "states", ruleAlone }]), createGroups(), NAMES_BY_GROUP_NUMBER_MAP);

    // then
    assert.deepEqual(reading.abstractions.filter(each => each.decision !== undefined), []);
    assert.deepEqual(reading.checkingTexts, checkingTexts);
  });
}

test("should list only the lines of 1 sentence when no answer came back on it alone", () => {
  // given
  const answered = [createAnswered("EA8-whether-it-states-a-rule", undefined, { sentenceNumber: 2 })];

  // when
  const reading = createReadingOfStage2(answered, createGroups(), NAMES_BY_GROUP_NUMBER_MAP);

  // then
  assert.deepEqual(reading.unread, [{ fromLine: 5, toLine: 6, reason: "no answer came back for EA8-whether-it-states-a-rule" }]);
});

test("should put the held thing inside its holder and make no relation when the word is holds", () => {
  // given
  const answered = [createAnswered("EA5-how-things-relate", { relations: [{ sentence: 2, from: 1, relation: "holds", to: 2 }] })];

  // when
  const reading = createReadingOfStage2(answered, createGroups(), NAMES_BY_GROUP_NUMBER_MAP);

  // then
  assert.equal(reading.abstractions[1].enclosingKey, "order service");
  assert.deepEqual(reading.relations, []);
});

test("should give the word of each arrow to its relation of the block, and depends for holds", () => {
  // given
  const createArrow = (text, relationIndex) => ({ text, shownName: "Cart -> Ledger", fromLine: 11, toLine: 11, arrow: { readingIndex: 0, relationIndex } });
  const groups = createGroups([createArrow("saves", 0), createArrow("feeds", 1)]);
  const relations = [{ sentence: 6, from: 1, relation: "writes", to: 2 }, { sentence: 7, from: 1, relation: "holds", to: 2 }];

  // when
  const reading = createReadingOfStage2([createAnswered("EA5-how-things-relate", { relations })], groups, NAMES_BY_GROUP_NUMBER_MAP);

  // then
  assert.deepEqual(reading.wordsOfTheArrows, [{ readingIndex: 0, relationIndex: 0, relation: "writes" }, { readingIndex: 0, relationIndex: 1, relation: "depends" }]);
  assert.deepEqual(reading.relations, []);
});

test("should name an owned thing by the known name at the start of a long cell and say the whole cell of it", () => {
  // given
  const lines = ["| Service | Owns |", "|---|---|", "| Checkout service | the cart until it is paid |"];
  const columns = [{ number: 1, holds: "name" }, { number: 2, holds: "owned" }];
  const groups = createGroupsOfTheLines(lines);

  // when
  const reading = createReadingOfStage1([createAnswered("EA1-what-each-column-holds", { columns }, { tableIndex: 0 })], groups, [createStated("cart", 1)]);

  // then
  const owned = reading.readings[0].abstractions[1];
  assert.deepEqual([owned.name, owned.visiblePart], [createStated("cart", 3), createStated("the cart until it is paid", 3)]);
});
