import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createAbstraction, createAbstractionsFile, createChange, createPlace, createRelation, createStatedText } from "./abstractionsFixture.mjs";
import { ASK_SCRIPTS_FOLDER } from "./planFixture.mjs";
import { readTheStages } from "./readStagesFixture.mjs";

const { listAbstractionFields } = await import("./handBuiltFilesFixture.mjs");

const PRICE_LIST_ID = "design:/price-list";

const IMPORT_ID = "design:/import";

const WRITE = "The Import writes the price list.";

const createThing = (id, name, more = {}) => createAbstraction({ id, name, ...more });

const createRule = (text, more = {}) => createThing(`${IMPORT_ID}/${text.toLowerCase().replaceAll(" ", "-")}`, text, { enclosingAbstractionId: IMPORT_ID, decision: createStatedText(text), ...more });

function readWhatIsSaidOfTheImport(theImport, rules = []) {
  const importWithItsRules = createThing(IMPORT_ID, "Import", theImport);
  const write = createRelation({ kind: "writes", fromId: IMPORT_ID, toId: PRICE_LIST_ID, place: createPlace(3), text: WRITE });
  const { writersUnderTheirHeadings } = listAbstractionFields(createAbstractionsFile([importWithItsRules, ...rules, createThing(PRICE_LIST_ID, "price list")], [write]), PRICE_LIST_ID);
  return writersUnderTheirHeadings[0].saidOfIt;
}

test("should say the rules and the limits of a writer beside its statements", () => {
  // given
  const theImport = { visiblePart: createStatedText("Reads the old book."), limits: [{ ...createStatedText("1 hour"), cell: { columnName: "Longest run" } }] };

  // when
  const saidOfIt = readWhatIsSaidOfTheImport(theImport, [createRule("It runs 1 time.")]);

  // then
  assert.equal(saidOfIt, "Reads the old book.; Longest run: 1 hour; It runs 1 time.");
});

test("should say nothing twice when a rule repeats a limit or the write", () => {
  // given
  const theImport = { limits: [createStatedText("It runs 1 time.")] };

  // when
  const saidOfIt = readWhatIsSaidOfTheImport(theImport, [createRule("It runs 1 time."), createRule(WRITE)]);

  // then
  assert.equal(saidOfIt, "It runs 1 time.");
});

test("should keep every sentence on the plan of a writer, and show a row with the heads of its columns", () => {
  // given
  const lines = [
    "# Bakery", "", "The Import writes the price list.", "",
    "| Month | Starts | Stops |", "|---|---|---|", "| May | Import | paper list |", "",
    "The Import keeps running after May.",
  ];
  const nameThem = ({ shownFields: fields }) => ({ names: fields.sentences.filter(({ text }) => text.includes("Import")).flatMap(({ number, text }) => ["Import", "price list"].filter(name => text.includes(name)).map(name => ({ sentence: number, name }))) });
  const findNumber = (names, searched) => names.find(({ name }) => name === searched).number;
  const readTheWrite = ({ shownFields: fields }) => ({ relations: [{ sentence: 1, from: findNumber(fields.names, "Import"), relation: "writes", to: findNumber(fields.names, "price list") }] });
  const readThePlan = ({ shownFields: fields }) => ({
    statements: fields.sentences.filter(({ text }) => /May/.test(text)).map(({ number, text }) => ({ sentence: number, name: findNumber(fields.names, "Import"), says: text.includes("keeps") ? "stays" : "is new" })),
  });

  // when
  const { abstractionsFile } = readTheStages(lines, { EA3: nameThem, EA5: readTheWrite, EA6: readThePlan });

  // then
  const { id } = abstractionsFile.abstractions.find(({ name }) => name === "price list");
  const theImport = abstractionsFile.abstractions.find(({ name }) => name === "Import");
  assert.equal(abstractionsFile.changes.find(change => change.abstractionId === theImport.id).kind, "created");
  assert.equal(listAbstractionFields(abstractionsFile, id).writersUnderTheirHeadings[0].saidOfIt, "Month: May | Starts: Import | Stops: paper list; The Import keeps running after May.");
});

const TILL_ID = "design:/till";

const OFFICE_COMPUTER_ID = "design:/office-computer";

function readWhatIsSaidOfTheWriters(plan, { placesOfTheImport = [createPlace(3), plan.place], heldBy = {} } = {}) {
  const writers = [createThing(IMPORT_ID, "Import", { places: placesOfTheImport }), createThing(TILL_ID, "Till", { places: [createPlace(4), plan.place] })];
  const writes = [
    createRelation({ kind: "writes", fromId: IMPORT_ID, toId: PRICE_LIST_ID, place: createPlace(3), text: WRITE }),
    createRelation({ kind: "writes", fromId: TILL_ID, toId: PRICE_LIST_ID, place: createPlace(4), text: "The Till writes the price list." }),
  ];
  const officeComputer = createThing(OFFICE_COMPUTER_ID, "office computer", heldBy);
  const changes = [createChange(OFFICE_COMPUTER_ID, "modified", plan)];
  const { writersUnderTheirHeadings } = listAbstractionFields(createAbstractionsFile([...writers, officeComputer, createThing(PRICE_LIST_ID, "price list")], writes, changes), PRICE_LIST_ID);
  return Object.fromEntries(writersUnderTheirHeadings.map(({ name, saidOfIt }) => [name, saidOfIt]));
}

const createPlan = (text, more = {}) => ({ text, place: createPlace(9), ...more });

test("should say the plan of a writer when the reading keeps the sentence on another abstraction", () => {
  // when
  const saidOfIt = readWhatIsSaidOfTheWriters(createPlan("The office computer with the Import is taken out of use in May."));

  // then
  assert.equal(saidOfIt.Import, "The office computer with the Import is taken out of use in May.");
});

test("should say a sentence that names 2 writers of each of them", () => {
  // given
  const text = "From May the Till writes in place of the Import.";

  // when
  const saidOfIt = readWhatIsSaidOfTheWriters(createPlan(text));

  // then
  assert.deepEqual(saidOfIt, { Import: text, Till: text });
});

test("should say a sentence once when 2 abstractions hold it", () => {
  // given
  const plan = createPlan("The office computer with the Import is taken out of use in May.");

  // when
  const saidOfIt = readWhatIsSaidOfTheWriters(plan, { heldBy: { visiblePart: { ...plan, text: `**${plan.text}**` } } });

  // then
  assert.equal(saidOfIt.Import, "**The office computer with the Import is taken out of use in May.**");
});

test("should leave out a sentence with the name of the writer when the reading gives the writer no place there", () => {
  // when
  const saidOfIt = readWhatIsSaidOfTheWriters(createPlan("The import of tea by the office computer stops in May."), { placesOfTheImport: [createPlace(3)] });

  // then
  assert.equal(saidOfIt.Import, undefined);
});

test("should leave out the other sentence of a line when it does not name the writer", () => {
  // given
  const plan = createPlan("The Import stops in May.");

  // when
  const saidOfIt = readWhatIsSaidOfTheWriters(plan, { heldBy: { visiblePart: createPlan("The office computer is grey.") } });

  // then
  assert.equal(saidOfIt.Import, "The Import stops in May.");
});

test("should name the row when a cell of another abstraction names the writer", () => {
  // when
  const saidOfIt = readWhatIsSaidOfTheWriters(createPlan("Import", { cell: { columnName: "Runs until May" } }));

  // then
  assert.equal(saidOfIt.Import, "office computer | Runs until May: Import");
});
