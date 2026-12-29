import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER, SAMPLE_LINES } from "./documentExtractFixture.mjs";
import { answerTheOpenStage, createPlainAnswer, createQuestionsWithFakeAgents, readAskOfTheCall } from "./textFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";

const { writeOutlineFiles } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "OutlineStep.mjs"));
const { stopWhereTheCoverageReportIsMissing, writeDocumentAbstractionsFiles } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "DocumentAbstractionsStep.mjs"));
const { openNextTextStage } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextStageStep.mjs"));
const { DocumentExtractStop } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "DocumentExtractStop.mjs"));

const createAnswerThatNamesTheRows = call =>
  readAskOfTheCall(call) === "EA1-what-each-column-holds"
    ? { columns: call.shownFields.columns.map(({ number }) => ({ number, holds: number === 1 ? "name" : "label" })) }
    : createPlainAnswer(call);

function writeSampleDocument(sourceFolder) {
  const sourcePath = path.join(sourceFolder, "design.md");
  fs.writeFileSync(sourcePath, `${SAMPLE_LINES.join("\n")}\n`);
  return sourcePath;
}

test("should write the outline file with the text groups and the block readings when the outline step reads a document outside a git working tree", () => {
  // given
  const sourcePath = writeSampleDocument(createTemporaryFolder("outline-source-"));
  const runFolder = createTemporaryFolder("outline-run-");

  // when
  const files = writeOutlineFiles(runFolder, sourcePath);

  // then
  assert.deepEqual(files, ["outline.json"]);
  const outlineJson = JSON.parse(fs.readFileSync(path.join(runFolder, "outline.json"), "utf8"));
  assert.equal(outlineJson.source, "design.md");
  assert.equal(outlineJson.sourceRoot, path.dirname(sourcePath));
  assert.equal(outlineJson.lineCount, SAMPLE_LINES.length);
  assert.equal(outlineJson.headingAbstractions.length, 3);
  assert.ok(outlineJson.textGroups.length > 0);
  assert.deepEqual(outlineJson.blockReadings.map(reading => reading.form), ["mermaid"]);
});

test("should stop the abstractions step when the source changed in its line count after the outline step", () => {
  // given
  const runFolder = createTemporaryFolder("abstractions-run-");
  const sourcePath = writeSampleDocument(createTemporaryFolder("abstractions-source-"));
  writeOutlineFiles(runFolder, sourcePath);
  fs.appendFileSync(sourcePath, "A line that came after the outline step.\n");

  // when
  const writeAbstractions = () => writeDocumentAbstractionsFiles(runFolder, createQuestionsWithFakeAgents());

  // then
  assert.throws(writeAbstractions, /the source changed after the outline step/);
});

test("should write the abstractions file, both coverage files and the found file when every text call has its answer", () => {
  // given
  const runFolder = createTemporaryFolder("abstractions-run-");
  writeOutlineFiles(runFolder, writeSampleDocument(createTemporaryFolder("abstractions-source-")));
  const questions = createQuestionsWithFakeAgents();
  while (openNextTextStage(runFolder, { questions }) !== undefined) answerTheOpenStage(runFolder, createAnswerThatNamesTheRows);

  // when
  const files = writeDocumentAbstractionsFiles(runFolder, questions);

  // then
  assert.deepEqual(files, ["abstractions.json", "enrichments.json", "coverage.json", "coverage.md", "found.md"]);
  const abstractionsJson = JSON.parse(fs.readFileSync(path.join(runFolder, "abstractions.json"), "utf8"));
  assert.equal(abstractionsJson.version, 5);
  assert.ok(abstractionsJson.abstractions.some(abstraction => abstraction.id === "design:/order-service"));
  assert.match(fs.readFileSync(path.join(runFolder, "found.md"), "utf8"), /^FOUND: /);
  assert.doesNotThrow(() => stopWhereTheCoverageReportIsMissing(runFolder));
});

test("should refuse to plan when the run folder holds no coverage report", () => {
  // given
  const runFolder = createTemporaryFolder("plan-run-");

  // when
  const plan = () => stopWhereTheCoverageReportIsMissing(runFolder);

  // then
  assert.throws(plan, DocumentExtractStop);
  assert.throws(plan, /coverage\.json and coverage\.md is missing/);
});
