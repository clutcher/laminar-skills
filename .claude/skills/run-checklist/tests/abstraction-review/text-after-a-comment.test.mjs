import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createAbstractionsOfTheReadings, EXTRACT_SCRIPTS_FOLDER, SAMPLE_SOURCE } from "./documentExtractFixture.mjs";
import { createGroupsOfTheLines } from "./textFixture.mjs";
import { REVIEW_DOCUMENT_SCRIPTS_FOLDER } from "./abstractionsFixture.mjs";

const { DocumentOutline } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "extract/DocumentOutline.mjs"));
const { listSentencesOfTheGroup } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextGroups.mjs"));

const listShownSentences = lines => createGroupsOfTheLines(lines).flatMap(group => listSentencesOfTheGroup(group)).map(({ text, fromLine }) => `${fromLine}: ${text}`);

const listPlacesOfTheComments = lines => new DocumentOutline(".", SAMPLE_SOURCE, lines).linesLeftOutByTheScript.map(({ reason, place }) => `${reason} ${place.fromLine}-${place.toLine}`);

test("should read the text after a comment when both stand on 1 line", () => {
  // given
  const lines = ["# Shop", "", "<!-- anchor --> The Billing service writes the ledger."];

  // when
  const sentences = listShownSentences(lines);

  // then
  assert.deepEqual(sentences, ["3: The Billing service writes the ledger."]);
  assert.deepEqual(listPlacesOfTheComments(lines), []);
});

test("should read the text and its next line when a comment of many lines ends before the text", () => {
  // given
  const lines = ["# Shop", "", "<!--", "a note", "--> The Ledger table", "holds the money."];

  // when
  const sentences = listShownSentences(lines);

  // then
  assert.deepEqual(sentences, ["5: The Ledger table holds the money."]);
  assert.deepEqual(listPlacesOfTheComments(lines), ["comment 3-4"]);
});

test("should leave out each comment and read no text when only comments stand on the line", () => {
  // given
  const lines = ["# Shop", "", "<!-- a --> <!-- b -->", "", "<!-- c --> <!-- d", "e -->", "", "The shop sells cheese."];

  // when
  const sentences = listShownSentences(lines);

  // then
  assert.deepEqual(sentences, ["8: The shop sells cheese."]);
  assert.deepEqual(listPlacesOfTheComments(lines), ["comment 3-3", "comment 5-6"]);
});

test("should keep the text of a heading when a comment stands before a later sentence of it", () => {
  // given
  const lines = ["# Shop", "", "## Billing", "", "The Billing service sends the bill.", "", "<!-- anchor --> It writes the ledger."];

  // when
  const { abstractionsFile, failedSpans } = createAbstractionsOfTheReadings(lines, []);

  // then
  assert.deepEqual(failedSpans, []);
  const { internals } = abstractionsFile.abstractions.find(({ name }) => name === "Billing");
  assert.equal(internals.text, "The Billing service sends the bill.\n\nIt writes the ledger.");
});
