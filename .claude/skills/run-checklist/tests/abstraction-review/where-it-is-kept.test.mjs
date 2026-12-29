import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createAbstraction, createAbstractionsFile, createChange, createPlace, createRelation, createStatedText } from "./abstractionsFixture.mjs";
import { ASK_SCRIPTS_FOLDER, createAnswerBook, readShippedChecks } from "./planFixture.mjs";

const { createAnswerByStepNameMap, createCallsOfTheStage, createFinderOfTheOtherSide, listStepsOfThePair, matchChecksToAbstractions, NotCheckedCause } = await import("./handBuiltFilesFixture.mjs");

const CHANGE_IN_SEVERAL_PLACES = (await readShippedChecks()).find(({ id }) => id === "IM/changeInSeveralPlaces");

const LAST_STAGE = 4;

const PRICE_ID = "design:/price";

const PRICE_LIST_ID = "design:/price-list";

const WRITE_OF_THE_SHOP = Object.freeze({ from: "Web shop", to: PRICE_ID, text: "The Web shop sets the price in the `price_list` at noon.", line: 5 });

const WRITE_OF_THE_TILL = Object.freeze({ from: "Till", to: PRICE_ID, text: "The Till lowers the price in the evening.", line: 6 });

const createId = name => `design:/${name.toLowerCase().replaceAll(" ", "-")}`;

const createThing = (name, more = {}) => createAbstraction({ id: createId(name), name, ...more });

const PRICE = createThing("price", { mention: "in passing" });

function createBakery(writes, { changes = [], relations = [] } = {}) {
  const writers = [...new Set(writes.map(({ from }) => from))].map(name => createThing(name));
  const stated = writes.map(({ from, to, text, line }) => createRelation({ kind: "writes", fromId: createId(from), toId: to, place: createPlace(line, line), text }));
  return createAbstractionsFile([...writers, PRICE, createThing("price_list", { id: PRICE_LIST_ID })], [...stated, ...relations], changes);
}

const keepItInThePriceList = ({ shownFields: fields }) => ({ words: "sets the price in the price_list", keeper: fields.possibleKeepers.find(({ name }) => name === "price_list").number });

const keepItNowhere = () => ({ words: "", keeper: 0 });

const listEachWriter = (writers, createItem) => writers.map(({ number, statedAs }) => ({ number, ...createItem(statedAs) }));

const ANSWER_BY_QUESTION_ID_MAP = Object.freeze({
  IM8: ({ shownFields: fields }) => ({ shared: [{ data: "price", writers: fields.writers.map(({ number }) => number) }] }),
  IM9: ({ shownFields: fields }) => ({ changes: listEachWriter(fields.writers, statedAs => ({ words: statedAs, change: "itself" })) }),
  IM10: ({ shownFields: fields }) => ({ times: listEachWriter(fields.writersUnderTheirHeadings, () => ({ words: "", lasts: "stays" })) }),
  IM12: ({ shownFields: fields }) => ({ writes: listEachWriter(fields.writers, statedAs => ({ words: statedAs, does: "changes" })) }),
});

const findPairOf = (pairs, id) => pairs.find(({ target }) => target.ids[0] === id);

function decideOnThePrice(abstractionsFile, sayWhereItIsKept) {
  const { pairs } = matchChecksToAbstractions(abstractionsFile, [CHANGE_IN_SEVERAL_PLACES], []);
  const book = createAnswerBook();
  const askedLabels = [];
  const messageByQuestionIdMap = new Map();
  for (let stage = 1; stage <= LAST_STAGE; stage += 1) {
    book.answerTheCalls(createCallsOfTheStage(pairs, book.findAnswerByHash, stage), call => {
      askedLabels.push(call.label);
      messageByQuestionIdMap.set(call.label.split(" ")[0], call.message);
      return { ...ANSWER_BY_QUESTION_ID_MAP, IM11: sayWhereItIsKept }[call.label.split(" ")[0]](call);
    });
  }
  const pair = findPairOf(pairs, PRICE_ID);
  const answers = createAnswerByStepNameMap(listStepsOfThePair(pair, book.findAnswerByHash));
  return { decision: CHANGE_IN_SEVERAL_PLACES.decide(answers, pair.fields, createFinderOfTheOtherSide(pair, book.findAnswerByHash)), askedLabels, messageByQuestionIdMap };
}

test("should find 2 owners of the abstraction that keeps the data when 2 writers change data that only a sentence names", () => {
  // when
  const { decision } = decideOnThePrice(createBakery([WRITE_OF_THE_SHOP, WRITE_OF_THE_TILL]), keepItInThePriceList);

  // then
  assert.equal(decision.why, "Web shop and Till each change price_list on their own: price. No 1 abstraction owns the change.");
  assert.deepEqual(decision.fieldsOfTheCites.writers.map(({ name }) => name), ["Web shop", "Till"]);
});

test("should take a name in code marks as the keeper when the file holds no abstraction with this name", () => {
  // given
  const writeIntoTheBook = { ...WRITE_OF_THE_SHOP, text: "The Web shop sets the price in the `price_book` at noon." };
  const keepItInTheBook = ({ shownFields: fields }) => ({ words: "sets the price in the price_book", keeper: fields.possibleKeepers.find(({ name }) => name === "price_book").number });

  // when
  const { decision } = decideOnThePrice(createBakery([writeIntoTheBook, WRITE_OF_THE_TILL]), keepItInTheBook);

  // then
  assert.equal(decision.why, "Web shop and Till each change price_book on their own: price. No 1 abstraction owns the change.");
});

test("should count the writers of the keeper beside the writers of the data", () => {
  // given
  const writeOfTheImport = { from: "Import", to: PRICE_LIST_ID, text: "The Import writes the price_list.", line: 9 };

  // when
  const { decision } = decideOnThePrice(createBakery([WRITE_OF_THE_SHOP, WRITE_OF_THE_TILL, writeOfTheImport]), keepItInThePriceList);

  // then
  assert.deepEqual(decision.fieldsOfTheCites.writers.map(({ name }) => name).toSorted(), ["Import", "Till", "Web shop"]);
});

test("should count 1 write when 1 sentence tells it of the data and of its keeper", () => {
  // given
  const text = "The clerk types the price, and the Till saves it into the `price_list`.";
  const abstractionsFile = createBakery([WRITE_OF_THE_SHOP, { from: "clerk", to: PRICE_ID, text, line: 8 }, { from: "Till", to: PRICE_LIST_ID, text, line: 8 }]);

  // when
  const { decision } = decideOnThePrice(abstractionsFile, keepItInThePriceList);

  // then
  assert.deepEqual(decision.fieldsOfTheCites.writers.map(({ name }) => name).toSorted(), ["Till", "Web shop"]);
});

for (const [condition, sayWhereItIsKept] of [
  ["no text says where it is kept", keepItNowhere],
  ["the copied words stand in no text", call => ({ ...keepItInThePriceList(call), words: "the price stands in the book of the baker" })],
  ["the copied words stand in a text that does not name the keeper", call => ({ ...keepItInThePriceList(call), words: "lowers the price in the evening" })],
]) {
  test(`should ask nothing on the writers when ${condition}`, () => {
    // when
    const { decision, askedLabels } = decideOnThePrice(createBakery([WRITE_OF_THE_SHOP, WRITE_OF_THE_TILL]), sayWhereItIsKept);

    // then
    assert.equal(decision, undefined);
    assert.deepEqual(askedLabels, [`IM11 ${PRICE_ID}`]);
  });
}

test("should show under which heading each write stands when the data is kept in another abstraction", () => {
  // given
  const [writeOfTheShop, writeOfTheTill] = createBakery([WRITE_OF_THE_SHOP, WRITE_OF_THE_TILL]).relations;
  const standUnder = (write, place) => ({ ...write, statement: { ...write.statement, place } });
  const underHeadings = [standUnder(writeOfTheShop, createPlace(5, 5, "Bread")), standUnder(writeOfTheTill, createPlace(6, 6, "Parcels"))];
  const abstractionsFile = { ...createBakery([WRITE_OF_THE_SHOP, WRITE_OF_THE_TILL]), relations: underHeadings };

  // when
  const { messageByQuestionIdMap } = decideOnThePrice(abstractionsFile, keepItInThePriceList);

  // then
  for (const questionId of ["IM8", "IM9"]) assert.match(messageByQuestionIdMap.get(questionId), /under Bread: .*\n.*under Parcels: /);
});

const WRITE_WITH_NO_KEEPER = Object.freeze({ ...WRITE_OF_THE_SHOP, text: "The Web shop sets the price at noon." });

const READ_OF_THE_KEEPER = createRelation({ kind: "reads", fromId: PRICE_LIST_ID, toId: createId("Till"), place: createPlace(7, 7), text: "the price_list reads the Till" });

const OWNERSHIP_OF_THE_PRICE = createRelation({ kind: "owns", fromId: createId("Till"), toId: PRICE_ID, place: createPlace(7, 7), text: "the Till owns the price" });

for (const [condition, abstractionsFile] of [
  ["only 1 writer changes it", createBakery([WRITE_OF_THE_SHOP])],
  ["no text names a possible keeper beside it", createBakery([WRITE_WITH_NO_KEEPER, WRITE_OF_THE_TILL])],
  ["the only possible keeper does work itself", createBakery([WRITE_OF_THE_SHOP, WRITE_OF_THE_TILL], { relations: [READ_OF_THE_KEEPER] })],
  ["the only possible keeper is removed", createBakery([WRITE_OF_THE_SHOP, WRITE_OF_THE_TILL], { changes: [createChange(PRICE_LIST_ID, "removed", createStatedText("The price_list is taken out of use."))] })],
  ["the text gives it an owner", createBakery([WRITE_OF_THE_SHOP, WRITE_OF_THE_TILL], { relations: [OWNERSHIP_OF_THE_PRICE] })],
]) {
  test(`should not ask where data that only a sentence names is kept when ${condition}`, () => {
    // when
    const { pairs, unsent } = matchChecksToAbstractions(abstractionsFile, [CHANGE_IN_SEVERAL_PLACES], []);

    // then
    assert.equal(findPairOf(pairs, PRICE_ID), undefined);
    assert.equal(findPairOf(unsent, PRICE_ID).notCheckedReason.cause, NotCheckedCause.MENTIONED_IN_PASSING);
  });
}
