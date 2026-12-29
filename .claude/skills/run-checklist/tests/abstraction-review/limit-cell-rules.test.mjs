import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER, SAMPLE_SOURCE } from "./documentExtractFixture.mjs";
import { createAnswersOnTheRules, createGroupsOfTheLines } from "./textFixture.mjs";
import { REVIEW_DOCUMENT_SCRIPTS_FOLDER, listRecords } from "./abstractionsFixture.mjs";

const SCRIPTS_FOLDER = path.join(EXTRACT_SCRIPTS_FOLDER, "../..");

const { listAbstractionFields } = await import("./handBuiltFilesFixture.mjs");
const { DocumentOutline } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "extract/DocumentOutline.mjs"));
const { createDocumentAbstractions } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "DocumentAbstractions.mjs"));
const { createReadingOfStage2, DropReason } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextReading.mjs"));
const { listSentencesOfTheGroup } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextGroups.mjs"));

const LINES = Object.freeze([
  "# Shop",
  "",
  "A basket is returned within 14 days.",
  "",
  "| Thing | Return | Refund |",
  "|---|---|---|",
  "| Basket | 30 days | 5 days |",
]);

const NAMES = Object.freeze([{ text: "basket", fromLine: 3, toLine: 3 }]);

function createGroupOfTheTable() {
  const [group] = createGroupsOfTheLines([...LINES]);
  const columnsByTableLineMap = new Map([[group.tables[0].fromLine, { nameColumn: 0, textColumns: [], limitColumns: [1, 2], labelColumns: [] }]]);
  const sentences = listSentencesOfTheGroup(group, { columnsByTableLineMap });
  return { ...group, sentences, relationSentences: sentences };
}

const readAnswers = (answers, group) => createReadingOfStage2(answers, [group], new Map([[1, NAMES]]));

const createAnswered = (ask, answer) => ({ askedPart: { ask, groupNumber: 1 }, answer });

const listRules = reading => reading.abstractions.filter(abstraction => abstraction.decision !== undefined);

test("should make a rule of each limit cell in its row when no question answers", () => {
  // when
  const reading = readAnswers([], createGroupOfTheTable());

  // then
  assert.deepEqual(listRules(reading).map(rule => [rule.decision.text, rule.decisionLabel, rule.enclosingKey]), [["30 days", "Basket | Return", "basket in line 7"], ["5 days", "Basket | Refund", "basket in line 7"]]);
});

test("should show a decision of a limit cell after its row and its header and keep the cell text in the file", () => {
  // given
  const group = createGroupOfTheTable();
  const reading = readAnswers(createAnswersOnTheRules([{ number: 1, rule: "states" }]), group);
  const outlineJson = new DocumentOutline(".", SAMPLE_SOURCE, [...LINES]).createOutlineJson({ textGroups: [], blockReadings: [] });

  // when
  const { abstractionsFile, failedSpans } = createDocumentAbstractions(outlineJson, { readings: [reading], dropped: [] }, [...LINES]);

  // then
  const rules = listRecords(abstractionsFile).filter(abstraction => abstraction.decision !== undefined);
  const statedRule = rules.find(rule => rule.decisionLabel === undefined);
  const fields = listAbstractionFields(abstractionsFile, statedRule.id);
  assert.deepEqual(failedSpans, []);
  assert.deepEqual(rules.filter(rule => rule !== statedRule).map(rule => rule.decision.text), ["30 days", "5 days"]);
  assert.deepEqual(fields.otherDecisions.map(other => other.decision), ["Basket | Return: 30 days", "Basket | Refund: 5 days"]);
});

test("should keep the words of a text cell on its row when a limit cell of the row holds the same words", () => {
  // given
  const [group] = createGroupsOfTheLines(["| Thing | Retry | When it fails |", "|---|---|---|", "| Basket | none | none |"]);
  const columnsByTableLineMap = new Map([[group.tables[0].fromLine, { nameColumn: 0, textColumns: [2], limitColumns: [1], labelColumns: [] }]]);
  const sentences = listSentencesOfTheGroup(group, { columnsByTableLineMap });

  // when
  const reading = readAnswers([], { ...group, sentences, relationSentences: sentences });

  // then
  const row = reading.abstractions.find(({ decision }) => decision === undefined);
  assert.equal(row.internals.columnName, "When it fails");
});

test("should take no relation and no statement from a limit cell", () => {
  // given
  const group = createGroupOfTheTable();
  const answers = [
    createAnswered("EA5-how-things-relate", { relations: [{ sentence: 2, from: 1, relation: "depends", to: 1 }] }),
    createAnswered("EA6-what-is-said-of-each-thing", { statements: [{ sentence: 2, name: 1, says: "does" }] }),
  ];

  // when
  const reading = readAnswers(answers, group);

  // then
  assert.deepEqual([reading.abstractions.filter(({ decision }) => decision === undefined).map(({ name, internals }) => [name.text, internals]), reading.relations], [[["Basket", undefined]], []]);
  assert.deepEqual(reading.dropped, [{ ask: "EA5-how-things-relate", fromLine: 7, toLine: 7, text: "Basket | Return: 30 days", reason: DropReason.RELATION_OF_A_LIMIT_CELL }]);
});

test("should show a rule inside a thing as a statement after its row and its header, and as no inner abstraction", () => {
  // given
  const createRule = (name, header) => ({ id: `design:/payment-provider/${name}`, name, decision: { text: name, place: { fromLine: 3, toLine: 3 } }, decisionLabel: `Payment provider | ${header}`, enclosingAbstractionId: "design:/payment-provider", innerAbstractionIds: [], limits: [], namePlace: { fromLine: 3, toLine: 3 } });
  const rules = [createRule("2 s", "Timeout"), createRule("none", "Retry")];
  const thing = { id: "design:/payment-provider", name: "Payment provider", innerAbstractionIds: rules.map(rule => rule.id), limits: [], namePlace: { fromLine: 3, toLine: 3 } };

  // when
  const fields = listAbstractionFields({ abstractions: [thing, ...rules], sources: [], relations: [] }, thing.id);

  // then
  assert.deepEqual(fields.innerAbstractions, []);
  assert.deepEqual(fields.statements.map(statement => statement.text), ["Payment provider | Timeout: 2 s", "Payment provider | Retry: none"]);
});
