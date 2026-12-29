import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createAbstraction, createAbstractionsFile, createChange, createPlace, createRelation } from "./abstractionsFixture.mjs";
import { ASK_SCRIPTS_FOLDER, createAnswerBook, readShippedChecks } from "./planFixture.mjs";

const { createCallsOfTheStage, matchChecksToAbstractions } = await import("./handBuiltFilesFixture.mjs");
const { GivenFiles } = await import(path.join(ASK_SCRIPTS_FOLDER, "GivenFiles.mjs"));
const { decideTheRun } = await import(path.join(ASK_SCRIPTS_FOLDER, "../results/CheckResults.mjs"));
const { EMPTY_SLOTS_OF_THE_RUN } = await import(path.join(ASK_SCRIPTS_FOLDER, "../checks/Slots.mjs"));
const { Evidence } = await import(path.join(ASK_SCRIPTS_FOLDER, "../report/Evidence.mjs"));

const CHANGE_IN_SEVERAL_PLACES = (await readShippedChecks()).find(({ id }) => id === "IM/changeInSeveralPlaces");

const LAST_STAGE = 4;

const PRICE_ID = "design:/price";

const WEIGHT_ID = "design:/weight";

const FLOUR_LIST_ID = "design:/flour-list";

const createId = name => `design:/${name.toLowerCase().replaceAll(" ", "-")}`;

const createThing = (name, more = {}) => createAbstraction({ id: createId(name), name, ...more });

const createWrite = (writer, toId, text, line) => createRelation({ kind: "writes", fromId: createId(writer), toId, place: createPlace(line, line), text });

const createWritesInto = store => [
  createWrite("Web shop", PRICE_ID, `The Web shop sets the price in the \`${store}\`.`, 5),
  createWrite("Till", PRICE_ID, "The Till lowers the price in the evening.", 6),
  createWrite("Mill", WEIGHT_ID, `The Mill sets the weight in the \`${store}\`.`, 7),
  createWrite("Scale", WEIGHT_ID, "The Scale corrects the weight after each sack.", 8),
];

const WRITERS = Object.freeze(["Web shop", "Till", "Mill", "Scale"].map(name => createThing(name)));

const DATA = Object.freeze([createThing("price", { mention: "in passing" }), createThing("weight", { mention: "in passing" })]);

const BAKERY = createAbstractionsFile([...WRITERS, ...DATA, createThing("flour_list", { id: FLOUR_LIST_ID })], createWritesInto("flour_list"));

const BAKERY_WITH_NO_ENTRY_OF_THE_STORE = createAbstractionsFile([...WRITERS, ...DATA], createWritesInto("flour_book"));

const WRITES_OF_THE_PRICE = Object.freeze(createWritesInto("flour_list").slice(0, 2));

const WRITES_OF_THE_WHOLE_LIST = Object.freeze([
  createWrite("Import", FLOUR_LIST_ID, "The Import writes the flour_list each night.", 9),
  createWrite("Office", FLOUR_LIST_ID, "The Office writes the flour_list by hand.", 10),
]);

const BAKERY_WITH_WRITERS_OF_THE_WHOLE_LIST = createAbstractionsFile([...WRITERS, createThing("Import"), createThing("Office"), ...DATA, createThing("flour_list", { id: FLOUR_LIST_ID })], [...WRITES_OF_THE_PRICE, ...WRITES_OF_THE_WHOLE_LIST]);

const listEachWriter = (writers, createItem) => writers.map(({ number, statedAs }) => ({ number, ...createItem(statedAs) }));

const DATA_BY_TARGET_MAP = Object.freeze({ [PRICE_ID]: "price", [WEIGHT_ID]: "weight", [FLOUR_LIST_ID]: "flour_list" });

const changeItThemselves = () => "itself";

function shareTheDataOfTheTarget({ target: { ids: [targetId] }, shownFields: fields }) {
  const isOnlyThePriceWritten = fields.writers.every(({ statedAs }) => statedAs.includes("price"));
  const data = isOnlyThePriceWritten ? "price" : DATA_BY_TARGET_MAP[targetId];
  return { shared: [{ data, writers: fields.writers.filter(({ statedAs }) => statedAs.includes(data)).map(({ number }) => number) }] };
}

const createAnswerByQuestionIdMap = chooseTheWayOfChange => ({
  IM8: shareTheDataOfTheTarget,
  IM9: ({ target: { ids: [targetId] }, shownFields: fields }) => ({ changes: listEachWriter(fields.writers, statedAs => ({ words: statedAs, change: chooseTheWayOfChange(targetId) })) }),
  IM10: ({ shownFields: fields }) => ({ times: listEachWriter(fields.writersUnderTheirHeadings, () => ({ words: "", lasts: "stays" })) }),
  IM11: ({ shownFields: fields }) => ({ words: fields.textsOnTheData[0].text, keeper: 1 }),
  IM12: ({ shownFields: fields }) => ({ writes: listEachWriter(fields.writers, statedAs => ({ words: statedAs, does: "changes" })) }),
});

function decideOnTheBakery(abstractionsFile, chooseTheWayOfChange = changeItThemselves) {
  const { pairs, unsent } = matchChecksToAbstractions(abstractionsFile, [CHANGE_IN_SEVERAL_PLACES], []);
  const book = createAnswerBook();
  for (let stage = 1; stage <= LAST_STAGE; stage += 1) {
    book.answerTheCalls(createCallsOfTheStage(pairs, book.findAnswerByHash, stage), call => createAnswerByQuestionIdMap(chooseTheWayOfChange)[call.label.split(" ")[0]](call));
  }
  const { checkResults, standingFindings } = decideTheRun({ givenFiles: new GivenFiles("unwritten-run-folder"), checks: [CHANGE_IN_SEVERAL_PLACES], pairs, unsent, runSlots: EMPTY_SLOTS_OF_THE_RUN }, abstractionsFile, book.findAnswerByHash);
  return { checkResults, findings: standingFindings.filter(finding => !finding.isAQuestion()), considerations: standingFindings.filter(finding => finding.isAQuestion()) };
}

const formatWhy = (writers, store, data) => `${writers} each change ${store} on their own: ${data}. No 1 abstraction owns the change.`;

test("should report 1 finding under the keeper when it keeps 2 pieces of data with several writers", () => {
  // when
  const { findings } = decideOnTheBakery(BAKERY);

  // then
  assert.deepEqual(findings.map(({ reportedAt, joinedRecordIds }) => ({ abstractionId: reportedAt.recordId, joinedAbstractionIds: joinedRecordIds })), [{ abstractionId: FLOUR_LIST_ID, joinedAbstractionIds: [PRICE_ID, WEIGHT_ID] }]);
  assert.equal(findings[0].claim, `${formatWhy("Web shop and Till", "flour_list", "price")} ${formatWhy("Mill and Scale", "flour_list", "weight")}`);
  assert.deepEqual(findings[0].citations.map(({ place }) => place.fromLine), [5, 6, 7, 8]);
});

test("should name the writers of the keeper and of its field when 2 other parts write each of them", () => {
  // when
  const { findings } = decideOnTheBakery(BAKERY_WITH_WRITERS_OF_THE_WHOLE_LIST);

  // then
  assert.deepEqual(findings.map(({ reportedAt, joinedRecordIds }) => [reportedAt.recordId, joinedRecordIds]), [[FLOUR_LIST_ID, [PRICE_ID]]]);
  assert.equal(findings[0].claim, `${formatWhy("Web shop and Till", "flour_list", "price")} Import and Office each change flour_list on their own. No 1 abstraction owns the change.`);
  assert.deepEqual(findings[0].citations.map(({ place }) => place.fromLine), [5, 6, 9, 10]);
});

test("should keep the question on the keeper beside the finding on its field", () => {
  // given
  const leaveTheWholeListOpen = target => (target === FLOUR_LIST_ID ? "not said" : "itself");

  // when
  const { findings, considerations } = decideOnTheBakery(BAKERY_WITH_WRITERS_OF_THE_WHOLE_LIST, leaveTheWholeListOpen);

  // then
  assert.equal(findings[0].claim, formatWhy("Web shop and Till", "flour_list", "price"));
  assert.equal(considerations[0].claim, "Import and Office change flour_list. Which 1 abstraction owns each piece of data, so that every other one asks it for the change?");
});

test("should say it once when the finding of the keeper and the finding of its field have the same text", () => {
  // given
  const [writeOfTheShop, writeOfTheTill] = WRITES_OF_THE_PRICE;
  const isToldOfTheListToo = [writeOfTheShop, { ...writeOfTheTill, text: "The Till lowers the price in the `flour_list`." }];
  const bakery = createAbstractionsFile([...WRITERS, ...DATA, createThing("flour_list", { id: FLOUR_LIST_ID })], [...isToldOfTheListToo, ...isToldOfTheListToo.map(write => ({ ...write, toId: FLOUR_LIST_ID }))]);

  // when
  const { findings } = decideOnTheBakery(bakery);

  // then
  assert.deepEqual(findings.map(({ reportedAt, claim, joinedRecordIds }) => [reportedAt.recordId, claim, joinedRecordIds]), [[FLOUR_LIST_ID, "Web shop and Till each change flour_list on their own: price. No 1 abstraction owns the change.", [PRICE_ID]]]);
});

test("should record on each piece of data that its finding stands under the keeper", () => {
  // when
  const { checkResults, findings } = decideOnTheBakery(BAKERY);

  // then
  const [{ id: joinedInto }] = findings;
  const findingsOfThePairs = checkResults.flatMap(checkResult => checkResult.findings);
  assert.deepEqual(findingsOfThePairs.map(finding => [finding.target.ids, finding.joinedInto]), [[[PRICE_ID], joinedInto], [[WEIGHT_ID], joinedInto]]);
});

test("should ask 1 question under the keeper when the way of each change is open", () => {
  // when
  const { findings, considerations } = decideOnTheBakery(BAKERY, () => "not said");

  // then
  assert.deepEqual(findings, []);
  assert.deepEqual(considerations.map(({ reportedAt, joinedRecordIds }) => [reportedAt.recordId, joinedRecordIds]), [[FLOUR_LIST_ID, [PRICE_ID, WEIGHT_ID]]]);
});

test("should report 1 finding under the first piece of data when the file holds no abstraction for the keeper", () => {
  // when
  const { findings } = decideOnTheBakery(BAKERY_WITH_NO_ENTRY_OF_THE_STORE);

  // then
  assert.deepEqual(findings.map(({ reportedAt, joinedRecordIds }) => [reportedAt.recordId, joinedRecordIds]), [[PRICE_ID, [WEIGHT_ID]]]);
});

test("should quote the write of each piece of data when the finding stands under the keeper", () => {
  // given
  const [finding] = decideOnTheBakery(BAKERY).findings;
  const evidence = new Evidence(BAKERY, new Map([["document.md", Array.from({ length: 10 }, () => "a line")]]));

  // when
  const quotedTexts = evidence.listEvidenceOfTheCitations({ ...finding, recordId: finding.reportedAt.recordId }).flatMap(({ texts }) => texts);

  // then
  assert.deepEqual(quotedTexts, createWritesInto("flour_list").map(({ statement }) => statement.text));
});

test("should quote only the writer that stays when a removed one writes the same data on the same line", () => {
  // given
  const removedWriter = createThing("Old till");
  const writeOfTheOldTill = createWrite("Old till", PRICE_ID, "The Old till set the price.", 5);
  const [writeOfTheShop] = WRITES_OF_THE_PRICE;
  const bakery = createAbstractionsFile([...WRITERS, removedWriter, ...DATA], [writeOfTheOldTill, writeOfTheShop], [createChange(removedWriter.id, "removed")]);
  const evidence = new Evidence(bakery, new Map([["document.md", Array.from({ length: 10 }, () => "a line")]]));

  // when
  const [{ texts }] = evidence.listEvidenceOfTheCitations({
    recordId: PRICE_ID,
    joinedRecordIds: [],
    citations: [{ field: "writers", recordId: createId("Web shop"), place: { source: "document.md", fromLine: 5, toLine: 5 } }],
  });

  // then
  assert.deepEqual(texts, [writeOfTheShop.statement.text]);
});
