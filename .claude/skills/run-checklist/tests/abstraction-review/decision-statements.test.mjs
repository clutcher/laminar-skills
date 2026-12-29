import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  createAbstraction,
  createAbstractionsFile,
  createPlace,
  createRelation,
  createStatedText,
  DOCUMENT_SOURCE,
  listRecords,
  REVIEW_DOCUMENT_SCRIPTS_FOLDER,
} from "./abstractionsFixture.mjs";
import { createAbstractionsOfTheReadings, createReading, createReadingAbstraction, createStatedTextOfTheLine } from "./documentExtractFixture.mjs";
import { codeRunOfVersion4 } from "./versionFourFixture.mjs";
import { RESULTS_FOLDER } from "./resultsFixture.mjs";

const { AbstractionsCheck } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "extract/AbstractionsCheck.mjs"));
const { createAbstractionsFileFromJson } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "../enrichments/file/AbstractionsFileReading.mjs"));
const { convertToVersion4, convertToVersion5, convertToEnrichments } = await import(path.resolve(import.meta.dirname, "../../../run-eval/scripts/version-5/convert-stored-run.mjs"));

const { AbstractionsFile } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "../abstractions/file/AbstractionsFile.mjs"));
const { joinFindings } = await import(path.join(RESULTS_FOLDER, "joins/FindingJoining.mjs"));
const { Finding } = await import(path.join(RESULTS_FOLDER, "../../../review/scripts/results/Finding.mjs"));

const TITLE_ID = "design:/approval";

const RULE = "An order over 500 euro needs a second approval.";

const OTHER_WORDS_OF_THE_RULE = "The order over 500 euro needs a second approval.";

const createCodePlace = (fromLine, source = "src/orders.mjs") => ({ source, fromLine, toLine: fromLine });

const createTitle = overrides => createAbstraction({ id: TITLE_ID, name: "approval", namePlace: createPlace(1), places: [createPlace(1)], ...overrides });

const createCheckOfTheLines = (abstractionsFile, ...lines) => new AbstractionsCheck(abstractionsFile, new Map([[DOCUMENT_SOURCE, lines]]));

const listTextsWithTheirLines = statements => statements.map(({ text, place }) => [text, place.fromLine]);

test("should keep the words of each place when a rule is told 2 times in nearly the same words", () => {
  // given
  const lines = ["# Shop", "", "## Orders", "", `- ${RULE}`, `- ${OTHER_WORDS_OF_THE_RULE}`];
  const rules = [[RULE, 5], [OTHER_WORDS_OF_THE_RULE, 6]].map(([text, line]) => createReadingAbstraction(`rule-${line}`, text, line, { decision: createStatedTextOfTheLine(text, line) }));

  // when
  const { abstractionsFile, failedSpans } = createAbstractionsOfTheReadings(lines, [createReading(rules, { origin: "sentence" })]);

  // then
  assert.deepEqual(failedSpans, []);
  assert.deepEqual(abstractionsFile.decisions.map(({ statements }) => listTextsWithTheirLines(statements)), [[[RULE, 5], [OTHER_WORDS_OF_THE_RULE, 6]]]);
});

for (const [condition, statementLines, expectedLines] of [
  ["the first statement stands in its line and a further one does not", [1, 2], [1]],
  ["a further statement stands in its line and another one does not", [1, 3, 2], [1, 3]],
]) {
  test(`should keep each statement that stands in its line when ${condition}`, () => {
    // given
    const statements = statementLines.map(line => createStatedText(RULE, createPlace(line)));
    const file = { ...createAbstractionsFile([]), decisions: [{ id: "document:/rule", statements }] };

    // when
    const kept = createCheckOfTheLines(file, RULE, "Another line.", RULE).createAbstractionsFileWithoutTheFailedSpans();

    // then
    assert.deepEqual(kept.decisions.map(decision => decision.statements.map(({ place }) => place.fromLine)), [expectedLines]);
  });
}

test("should keep a text of the visible part and the same text of a further statement apart by their places", () => {
  // given
  const abstraction = createTitle({ name: "approval", furtherStatements: [createStatedText(RULE, createPlace(2)), createStatedText(RULE, createPlace(3))] });

  // when
  const kept = createCheckOfTheLines(createAbstractionsFile([abstraction]), "approval", "Another line.", RULE).createAbstractionsFileWithoutTheFailedSpans();

  // then
  assert.deepEqual(kept.abstractions[0].furtherStatements.map(({ place }) => place.fromLine), [3]);
});

test("should keep the statement of a change that stands in its line when the same text does not stand in another line", () => {
  // given
  const statements = [1, 2, 3].map(line => createStatedText(RULE, createPlace(line)));
  const file = createAbstractionsFile([createTitle()], [], [{ abstractionId: TITLE_ID, kind: "added", statements }]);

  // when
  const kept = createCheckOfTheLines(file, `approval ${RULE}`, "Another line.", RULE).createAbstractionsFileWithoutTheFailedSpans();

  // then
  assert.deepEqual(kept.changes[0].statements.map(({ place }) => place.fromLine), [1, 3]);
});

test("should list the places of the further statements of a decision with a title", () => {
  // given
  const statements = [createStatedText(RULE, createPlace(1)), createStatedText(RULE, createPlace(9))];
  const file = { ...createAbstractionsFile([createTitle()]), decisions: [{ titleAbstractionId: TITLE_ID, statements }] };

  // when
  const [title] = listRecords(file);

  // then
  assert.deepEqual(title.places.map(({ fromLine }) => fromLine), [1, 9]);
});

test("should put a decision in code after the abstractions", () => {
  // given
  const later = createAbstraction({ id: "design:/later", name: "later", namePlace: createCodePlace(10), places: [createCodePlace(10)] });
  const file = { ...createAbstractionsFile([later]), sources: [{ path: "src/orders.mjs", lineCount: 20 }], decisions: [{ id: "design:/check", statements: [{ text: "if (total > 500) {", place: createCodePlace(4) }] }] };

  // when
  const records = listRecords(file);

  // then
  assert.deepEqual(records.map(({ id }) => id), ["design:/later", "design:/check"]);
});

test("should stop when the place of a name in a document has no first line", () => {
  // given
  const file = createAbstractionsFile([createTitle({ namePlace: { source: DOCUMENT_SOURCE } })]);

  // when
  const readFile = () => createAbstractionsFileFromJson(file);

  // then
  assert.throws(readFile, error => error.message.includes('namePlace lacks the key "fromLine"'));
});

for (const [condition, source] of [["a folder", "src/orders"], ["a whole file of code", "src/orders.mjs"]]) {
  test(`should take the place of the name of ${condition} with only a source`, () => {
    // given
    const file = createAbstractionsFile([createTitle({ namePlace: { source }, places: [{ source }] })]);

    // when
    const readFile = () => createAbstractionsFileFromJson(file);

    // then
    assert.doesNotThrow(readFile);
  });
}

const FORMER_FILE_PATH = path.resolve(import.meta.dirname, "fixtures/garden-shop-former-form.abstractions.json");

test("should say what to write instead when a file of the former form is read", () => {
  // given
  const formerFile = JSON.parse(fs.readFileSync(FORMER_FILE_PATH, "utf8"));

  // when
  const readFile = () => createAbstractionsFileFromJson(formerFile);

  // then
  assert.throws(readFile, error => ['add the list "decisions"', '"statement"', '"surroundingBlocks"', '"cell"'].every(wayOut => error.message.includes(wayOut)));
});

for (const [condition, breakTheFile, namedWayOut] of [
  ["a relation holds its text and its place", file => ({ ...file, relations: [{ kind: "calls", fromId: TITLE_ID, toId: TITLE_ID, text: RULE, place: createPlace(1) }] }), 'as its "statement"'],
  ["a relation holds the text around it", file => ({ ...file, relations: [{ ...createRelation({ fromId: TITLE_ID, toId: TITLE_ID }), around: [] }] }), '"surroundingBlocks"'],
  ["a stated text holds the name of a column", file => ({ ...file, abstractions: [createTitle({ visiblePart: { ...createStatedText(RULE), columnName: "Limit" } })] }), 'in its part "cell"'],
]) {
  test(`should say what to write instead when ${condition}`, () => {
    // given
    const file = breakTheFile(createAbstractionsFile([createTitle()]));

    // when
    const readFile = () => createAbstractionsFileFromJson(file);

    // then
    assert.throws(readFile, error => error.message.includes(namedWayOut));
  });
}

for (const [condition, mark] of [["a cell", { cell: { columnName: "Limit" } }], ["a mark", { saysNothingOfTheName: true }]]) {
  test(`should stop the way back when the statement of a relation holds ${condition}`, () => {
    // given
    const converted = convertToVersion5(codeRunOfVersion4);
    const [first, second] = converted.abstractions;
    const relation = createRelation({ fromId: first.id, toId: second.id });
    const file = { ...converted, relations: [{ ...relation, statement: { ...relation.statement, ...mark } }] };

    // when
    const convertBack = () => convertToVersion4(file, convertToEnrichments(codeRunOfVersion4));

    // then
    assert.throws(convertBack, /cannot keep|back/);
  });
}

for (const [condition, line, expectedEntries] of [["1 line", 4, 1], ["2 lines", 6, 2]]) {
  test(`should show ${expectedEntries} of the 2 findings when 2 findings on a title rest on ${condition}`, () => {
    // given
    const createCitation = (field, fromLine) => ({ field, recordId: TITLE_ID, place: { source: DOCUMENT_SOURCE, fromLine, toLine: fromLine } });
    const findings = [["name", 4], ["decision", line]].map(([field, fromLine], index) =>
      new Finding({ id: `F${index + 1}`, checkId: "IM/decisionInSeveralPlaces", state: "fail", target: { ids: [TITLE_ID] }, reportedAt: { recordId: TITLE_ID }, citations: [createCitation(field, fromLine)], claim: field }));

    // when
    const joined = joinFindings(findings, { joiningCheckIds: new Set(["IM/decisionInSeveralPlaces"]), indexedFile: new AbstractionsFile(createAbstractionsFile([createAbstraction({ id: TITLE_ID })])), sourcePaths: [DOCUMENT_SOURCE], createNextId: () => "F3" });

    // then
    assert.equal([...joined.findingByIdMap.values()].filter(finding => finding.joinedInto === undefined).length, expectedEntries);
  });
}

test("should stop the conversion when the file of the old version holds a key that the new one has not", () => {
  // given
  const file = { ...codeRunOfVersion4, noteOfAPerson: "keep me" };

  // when
  const convert = () => convertToVersion5(file);

  // then
  assert.throws(convert, /noteOfAPerson/);
});
