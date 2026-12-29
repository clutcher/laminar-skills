import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  createAbstraction,
  createAbstractionsFile,
  createChange,
  createRelation,
  createStatedText,
  GARDEN_SHOP_FOLDER,
  readGardenShopAbstractionsJson,
  REVIEW_DOCUMENT_SCRIPTS_FOLDER,
  ABSTRACTIONS_FILE_STEP_PATH,
} from "../abstraction-review/abstractionsFixture.mjs";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const { createAbstractionsFileFromJson } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "../enrichments/file/AbstractionsFileReading.mjs"));
const { AbstractionsFileStop } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "../abstractions/AbstractionsFileStop.mjs"));
const { AbstractionsFile } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "../abstractions/file/AbstractionsFile.mjs"));
const { readAbstractionsWithTheirCoverage } = await import(ABSTRACTIONS_FILE_STEP_PATH);

const ID = "design:/get-delivery-slots";

function createFileOfTheFields(fields) {
  const file = createAbstractionsFile([createAbstraction()]);
  return { ...file, abstractions: [{ ...file.abstractions[0], ...fields }] };
}

const createFileOfTheChange = change => createAbstractionsFile([createAbstraction()], [], [change]);

const isStopThatNames = named => error => error instanceof AbstractionsFileStop && error.message.includes(named);

const RIGHT_MARKS = Object.freeze({
  shownName: "Slots.get",
  naming: { namesTheSubject: true, isGivenByAStandard: true, leftOutOuterTypeName: "Slots" },
  mention: "not as a part",
  body: { availability: "not given", hasTheListOfATemplate: true, stepCount: 2, phaseMarkCount: 0 },
  applicationRole: { testRole: "other test code", boundaryRank: "in code" },
  isAFileOfFunctions: true,
  lacksATestRunner: true,
  reviewScope: "whole",
  declaredTypes: [createStatedText("fee INT")],
});

const RIGHT_CHANGE = Object.freeze({
  isReferencedByTheChange: true,
  kindByItsLines: "renamed",
  limitedTo: ["comments", "placed test files"],
  addsAHiddenDependency: true,
  addsAnInteractionAssertion: true,
});

test("should read a file that holds every part, mark and field of a change", () => {
  // given
  const json = createAbstractionsFile([createAbstraction(RIGHT_MARKS)], [], [createChange(ID, "boundary modified", undefined, RIGHT_CHANGE)]);

  // when
  const readFile = () => createAbstractionsFileFromJson(json);

  // then
  assert.doesNotThrow(readFile);
});

for (const [condition, fields, named] of [
  ["a part is empty", { naming: {} }, "naming is an empty part"],
  ["a part is a text", { body: "must be opened" }, "body must be an object"],
  ["a part is null", { applicationRole: null }, "applicationRole must be an object"],
  ["a part holds an unknown mark", { naming: { isAHeading: true } }, '"isAHeading"'],
  ["a flag holds a text", { naming: { namesTheSubject: "yes" } }, "namesTheSubject must hold true or false"],
  ["a count holds a text", { body: { stepCount: "2" } }, "stepCount must hold a whole number"],
  ["a count is below 0", { body: { stepCount: -1 } }, "stepCount must hold a whole number"],
  ["the rank of a boundary is not listed", { applicationRole: { boundaryRank: "entry" } }, '"entry"'],
  ["a text of a part holds a number", { naming: { leftOutOuterTypeName: 1 } }, "leftOutOuterTypeName must hold a text"],
  ["the availability is not listed", { body: { availability: "open" } }, '"open"'],
  ["the mention is true", { mention: true }, "mention has the value true"],
  ["the review scope is not listed", { reviewScope: "all" }, '"all"'],
  ["the test role is false, which no person says", { applicationRole: { testRole: false } }, "testRole has the value false"],
  ["the shown name is no text", { shownName: 1 }, '"shownName"'],
  ["the declared types are no list", { declaredTypes: "INT" }, '"declaredTypes"'],
  ["the limits are null", { limits: null }, '"limits"'],
  ["a limit holds the mark of version 4", { limits: [{ ...createStatedText("fee INT"), isTheTypeOfAField: true }] }, '"isTheTypeOfAField"'],
  ["it holds a mark of version 4", { mustBeOpened: true }, '"mustBeOpened"'],
  ["it holds the change of version 4", { change: "modified" }, '"change"'],
  ["its id is empty", { id: "" }, "an empty id"],
]) {
  test(`should refuse the file and name it when ${condition}`, () => {
    // when
    const readFile = () => createAbstractionsFileFromJson(createFileOfTheFields(fields));

    // then
    assert.throws(readFile, isStopThatNames(named));
  });
}

for (const [condition, change, named] of [
  ["a change is a text", "modified", "changes[0] must be an object"],
  ["a change holds no kind and no line", { abstractionId: ID }, 'a "kind" or "statements"'],
  ["a kind of a change is not listed", createChange(ID, "rewritten"), '"rewritten"'],
  ["a change names an abstraction that is not there", createChange("design:/other", "created"), '"design:/other"'],
  ["a change has no lines in its list", createChange(ID, "created", undefined, { statements: [] }), "statements must be a list"],
  ["a change is limited to a text", createChange(ID, "modified", undefined, { limitedTo: "comments" }), "limitedTo must be a list"],
  ["a change holds changed lines", createChange(ID, "modified", undefined, { changedLines: { fromLine: 1, toLine: 2 } }), '"changedLines"'],
  ["a flag of a change holds a text", createChange(ID, "modified", undefined, { isStatedOnlyInPart: "yes" }), "isStatedOnlyInPart must hold true or false"],
  ["a change that is not modified is stated only in part", createChange(ID, "created", undefined, { isStatedOnlyInPart: true }), "stands only with the kind"],
]) {
  test(`should refuse the file and name it when ${condition}`, () => {
    // when
    const readFile = () => createAbstractionsFileFromJson(createFileOfTheChange(change));

    // then
    assert.throws(readFile, isStopThatNames(named));
  });
}

test("should refuse the file and name the id when 2 changes stand on 1 abstraction", () => {
  // given
  const json = createAbstractionsFile([createAbstraction()], [], [createChange(ID, "created"), createChange(ID, "removed")]);

  // when
  const readFile = () => createAbstractionsFileFromJson(json);

  // then
  assert.throws(readFile, isStopThatNames(`"${ID}" stands on 2 changes`));
});

test("should read a sent answer as a relation and refuse it when 1 of its ends is not there", () => {
  // given
  const abstractions = [createAbstraction({ id: "design:/order-service" }), createAbstraction({ id: "design:/order-shipped" })];
  const right = createAbstractionsFile(abstractions, [createRelation({ kind: "returns" })]);
  const wrong = createAbstractionsFile(abstractions, [createRelation({ kind: "returns", toId: "design:/nobody" })]);

  // when
  const readRight = () => createAbstractionsFileFromJson(right);
  const readWrong = () => createAbstractionsFileFromJson(wrong);

  // then
  assert.doesNotThrow(readRight);
  assert.throws(readWrong, isStopThatNames('"design:/nobody"'));
});

test("should list the inner abstractions in the order of the file, also when an inner one stands before its enclosing one", () => {
  // given
  const later = createAbstraction({ id: "design:/cart/add", enclosingAbstractionId: "design:/cart" });
  const cart = createAbstraction({ id: "design:/cart" });
  const earlier = createAbstraction({ id: "design:/cart/remove", enclosingAbstractionId: "design:/cart" });
  const file = new AbstractionsFile(createAbstractionsFile([later, cart, earlier]));

  // when
  const inner = file.listInnerAbstractionsAndDecisions("design:/cart");
  const rootsAskedAsNobody = file.listInnerAbstractionsAndDecisions(undefined);

  // then
  assert.deepEqual(inner.map(({ id }) => id), ["design:/cart/add", "design:/cart/remove"]);
  assert.deepEqual(rootsAskedAsNobody, []);
});

function readAsAStoredFile(abstractionsFile) {
  const folder = createTemporaryFolder("abstraction-record-form-");
  const filePath = path.join(folder, "hand-written.abstractions.json");
  fs.writeFileSync(filePath, JSON.stringify({ ...abstractionsFile, sourceRoot: GARDEN_SHOP_FOLDER }));
  return readAbstractionsWithTheirCoverage(filePath, folder).abstractionsFile;
}

test("should set no mark and store no false when a person says false for each mark of a heading", () => {
  // given
  const json = readGardenShopAbstractionsJson();
  const heading = json.abstractions.find(({ id, name, namePlace }) => id.startsWith("document:") && name === namePlace.heading);
  Object.assign(heading, { naming: { namesTheSubject: false }, body: { availability: false }, mention: false, reviewScope: false });

  // when
  const stored = readAsAStoredFile(json).abstractions.find(({ id }) => id === heading.id);

  // then
  assert.deepEqual([stored.naming, stored.body, stored.mention, stored.reviewScope], [undefined, undefined, undefined, undefined]);
});

test("should not mark a change partial and store no false when a person says that it is not stated only in part", () => {
  // given
  const statement = { text: "Get delivery slots", place: createAbstraction().namePlace };
  const json = createAbstractionsFile([createAbstraction()], [], [createChange(ID, "modified", statement, { isStatedOnlyInPart: false })]);

  // when
  const [stored] = readAsAStoredFile(json).changes;

  // then
  assert.deepEqual(Object.keys(stored), ["abstractionId", "kind", "statements"]);
});

for (const [condition, change, named] of [
  ["a change stated only in part has no lines", createChange(ID, "modified", undefined, { isStatedOnlyInPart: true }), 'speaks about a stated line'],
]) {
  test(`should refuse the file and name it when ${condition}`, () => {
    // when
    const readFile = () => createAbstractionsFileFromJson(createFileOfTheChange(change));

    // then
    assert.throws(readFile, isStopThatNames(named));
  });
}

test("should read a change that only says that changed code uses the abstraction", () => {
  // given
  const json = createFileOfTheChange({ abstractionId: ID, isReferencedByTheChange: true });

  // when
  const stored = readAsAStoredFile(json).changes;

  // then
  assert.deepEqual(stored, [{ abstractionId: ID, isReferencedByTheChange: true }]);
});

test("should store no false when a person says false for the mark of a stated text", () => {
  // given
  const statement = { text: "Get delivery slots", place: createAbstraction().namePlace, saysNothingOfTheName: false };
  const json = createAbstractionsFile([createAbstraction({ limits: [statement] })], [], [createChange(ID, "modified", statement)]);

  // when
  const stored = readAsAStoredFile(json);

  // then
  const storedTexts = [stored.abstractions[0].limits[0], stored.changes[0].statements[0]];
  assert.deepEqual(storedTexts.map(statedText => Object.keys(statedText)), [["text", "place"], ["text", "place"]]);
});
