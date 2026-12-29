import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";
import { answerTheOpenStage, createPlainAnswer, createQuestionsWithFakeAgents, readAskOfTheCall } from "./textFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";
import { REVIEW_DOCUMENT_SCRIPTS_FOLDER } from "./abstractionsFixture.mjs";

const { DocumentOutline } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "extract/DocumentOutline.mjs"));
const { createTextGroups } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextGroups.mjs"));
const { openNextTextStage, readTextReadings } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextStageStep.mjs"));
const { createDocumentAbstractions } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "DocumentAbstractions.mjs"));

const RINK_LINES = Object.freeze([
  "# Ice rink",
  "",
  "The rink opens at noon.",
  "May a child skate alone?",
  'The warden asks: "Is the blade dry?"',
  '"Is the gate shut?"',
  "",
  "- **Do you lend helmets?** Yes, for 1 visit.",
]);

const createNameAnswer = call => (readAskOfTheCall(call) === "EA2-what-each-list-item-is" ? { items: [{ number: 1, starts: "name" }] } : createPlainAnswer(call));

function readTheRinkDocument() {
  const runFolder = createTemporaryFolder("question-sentences-");
  const outline = new DocumentOutline(runFolder, "design.md", [...RINK_LINES]);
  const outlineJson = outline.createOutlineJson({ textGroups: createTextGroups(outline, outline.listStatedParts()), blockReadings: [] });
  fs.writeFileSync(path.join(runFolder, "outline.json"), JSON.stringify(outlineJson));
  const questions = createQuestionsWithFakeAgents();
  openNextTextStage(runFolder, { questions });
  answerTheOpenStage(runFolder, createNameAnswer);
  openNextTextStage(runFolder, { questions });
  const { calls } = JSON.parse(fs.readFileSync(path.join(runFolder, "extraction", "open-stage.json"), "utf8"));
  answerTheOpenStage(runFolder);
  return { calls, outlineJson, readings: readTextReadings(runFolder, { questions }) };
}

test("should ask no question of stage 2 about a sentence that ends with a question mark", () => {
  // when
  const { calls } = readTheRinkDocument();

  // then
  const askedSentences = calls.map(call => call.shownFields.sentences.map(sentence => sentence.text));
  const statedSentences = ["The rink opens at noon.", 'The warden asks: "Is the blade dry?"', "Do you lend helmets?: Yes, for 1 visit."];
  assert.deepEqual(askedSentences, calls.map(() => statedSentences));
});

test("should list a question of the document in found.md and keep it in the internals of its heading", () => {
  // given
  const { outlineJson, readings } = readTheRinkDocument();

  // when
  const { found, abstractionsFile } = createDocumentAbstractions(outlineJson, readings, [...RINK_LINES]);

  // then
  assert.match(found, /QUESTIONS OF THE DOCUMENT\nline 4 +"May a child skate alone\?"\nline 6 +""Is the gate shut\?""\n/);
  const heading = abstractionsFile.abstractions.find(abstraction => abstraction.name === "Ice rink");
  assert.ok(heading.internals.text.includes("May a child skate alone?"));
});
