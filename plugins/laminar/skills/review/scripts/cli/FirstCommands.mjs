import { AbstractionsFile } from "../abstractions/file/AbstractionsFile.mjs";
import fs from "node:fs";
import path from "node:path";
import { readJsonFile } from "../files/jsonFile.mjs";
import { ABSTRACTIONS_FILE, RELATIONS_BESIDE_SENT_ANSWERS } from "../abstractions/Abstraction.mjs";
import { readAbstractionsFile } from "../enrichments/file/AbstractionsFileReading.mjs";
import { ENRICHMENTS_FILE } from "../enrichments/file/EnrichmentsFile.mjs";
import { addUpStageCosts, formatCostLine, listWarningsOnTheSize } from "../ask/CostPlan.mjs";
import { estimateExtractionCost } from "../document/abstractions/text/ExtractionCostEstimation.mjs";
import { stopOnAChangedSource, writeHashOfTheOutlinedSource, writeSourceHashes } from "../run-files/sources/SourceHashes.mjs";
import { NO_FILTER } from "../ask/StageCalls.mjs";
import { readWorkflowReturn } from "../ask/StageFiles.mjs";
import { readAbstractionsWithTheirCoverage, resolveSourceRootOfTheAbstractionsFile } from "../document/extract/abstractions-file/AbstractionsFileStep.mjs";
import { writeAbstractionsWithTheirCoverage } from "../document/abstractions/AbstractionsWithTheirCoverage.mjs";
import { COVERAGE_JSON_FILE, COVERAGE_MARKDOWN_FILE } from "../document/extract/CoverageReport.mjs";
import { OUTLINE_FILE } from "../document/extract/DocumentOutline.mjs";
import { readOutlineJson, writeDocumentAbstractionsFiles } from "../document/abstractions/DocumentAbstractionsStep.mjs";
import { FOUND_FILE } from "../document/abstractions/found/FoundText.mjs";
import { writeOutlineFiles } from "../document/abstractions/OutlineStep.mjs";
import { findEnrichmentsPathBeside, formatTheReadEnrichmentsFile } from "../enrichments/declarations/SourceEnrichments.mjs";
import { writeRequestTextAsSource } from "../document/extract/RequestText.mjs";
import { countCallsOfTheTextStages, openNextTextStage, saveTextAnswers } from "../document/abstractions/text/TextStageStep.mjs";
import { FINDINGS_FILE, REPORT_FILE } from "../report/ReviewResult.mjs";
import { createResult } from "./ResultLine.mjs";
import { chooseRunFolderOfTheFirstCommand, readRunFolderOfALaterCommand } from "./RunFolders.mjs";
import { RunStop } from "./RunStop.mjs";

const SOURCE_FORM_LINES = Object.freeze([
  "extract --document <document.md>: a markdown document",
  'extract --text - [--title "<name>"]: text from the request, read from standard input',
  "extract --by-failure --abstractions <abstractions.json>: an abstractions file",
  "extract --by-failure --repo <path> with --range <a>..<b>, --files <path ...> or both, or --diff <patch>: code",
]);

export const FILES_OF_AN_EARLIER_REVIEW = Object.freeze([OUTLINE_FILE, ABSTRACTIONS_FILE, ENRICHMENTS_FILE, COVERAGE_JSON_FILE, COVERAGE_MARKDOWN_FILE, FOUND_FILE, FINDINGS_FILE, REPORT_FILE]);

const createRunFolderLine = runFolder => `run folder: ${runFolder}`;

const formatSavedAnswers = answers => (answers === undefined ? "" : `${answers.saved} answer(s) saved, ${answers.refused} refused for a wrong form, `);

function countFound(runFolder) {
  const abstractionsFile = readJsonFile(path.join(runFolder, ABSTRACTIONS_FILE));
  const { relations } = abstractionsFile;
  const abstractions = new AbstractionsFile(abstractionsFile).listAbstractionsAndDecisions();
  return { abstractions: abstractions.filter(abstraction => abstraction.name !== "").length, relations: relations.filter(({ kind }) => RELATIONS_BESIDE_SENT_ANSWERS.includes(kind)).length };
}

const readCoverageCounts = runFolder => readJsonFile(path.join(runFolder, COVERAGE_JSON_FILE)).countsByStatus;

const formatCoverageCounts = countsByStatus => Object.entries(countsByStatus).filter(([, count]) => count > 0).map(([status, count]) => `${count} ${status}`).join(", ");

const listWorkflowFiles = openStage => (openStage === undefined ? [] : openStage.workflowCall.files);

const createStageDetails = openStage =>
  openStage === undefined ? {} : { stage: openStage.stage, workflow: openStage.workflowCall.workflow, workflowArgs: openStage.workflowCall.args };

const formatStageLine = ({ stage, callCount, workflowCall }) => `text stage ${stage} is open with ${callCount} call(s) in ${workflowCall.files.join(", ")}`;

function createAbstractionsResult(runFolder, abstractionsFiles, answers) {
  const files = [...abstractionsFiles, writeSourceHashes(runFolder)];
  const countsByStatus = readCoverageCounts(runFolder);
  const counts = countFound(runFolder);
  return {
    lines: [
      `abstractions: ${formatSavedAnswers(answers)}${files.length} file(s) written, ${counts.abstractions} abstraction(s), ${counts.relations} relation(s), coverage: ${formatCoverageCounts(countsByStatus)}`,
      ...(files.includes(FOUND_FILE) ? [`found: ${path.join(runFolder, FOUND_FILE)}`] : []),
    ],
    result: createResult("abstractions", runFolder, files, { coverage: countsByStatus, ...counts, answers }),
  };
}

function removeFilesOfAnEarlierReview(runFolder) {
  for (const file of FILES_OF_AN_EARLIER_REVIEW) fs.rmSync(path.join(runFolder, file), { force: true });
}

function writeOutlineAfterTheMarkOfTheRun(runFolder, sourcePath) {
  removeFilesOfAnEarlierReview(runFolder);
  const hashesFile = writeHashOfTheOutlinedSource(runFolder, sourcePath);
  return [...writeOutlineFiles(runFolder, sourcePath), hashesFile];
}

function createOutlineResult(runFolder, files) {
  const outlineJson = readOutlineJson(runFolder);
  const stageCosts = estimateExtractionCost(countCallsOfTheTextStages(outlineJson));
  const openStage = openNextTextStage(runFolder);
  return {
    lines: [
      createRunFolderLine(runFolder),
      formatCostLine(stageCosts, NO_FILTER),
      ...listWarningsOnTheSize(outlineJson.statedParts.length),
      openStage === undefined ? "outline: no text stage opens; run extract --by-failure with --run alone" : `outline: ${formatStageLine(openStage)}`,
    ],
    result: createResult("outline", runFolder, [...files, ...listWorkflowFiles(openStage)], { ...addUpStageCosts(stageCosts), ...createStageDetails(openStage) }),
  };
}

function stopOnATextThatIsEmpty(text) {
  if (text.trim() !== "") return;
  throw new RunStop(`the text on standard input is empty, so the review has no source; it takes 1 source in ${SOURCE_FORM_LINES.length} forms:\n${SOURCE_FORM_LINES.map(line => `  ${line}`).join("\n")}`);
}

export function runOutlineCommand(options, workingFolder, readStandardInput) {
  if (options.text !== undefined) {
    const text = readStandardInput();
    stopOnATextThatIsEmpty(text);
    const runFolder = chooseRunFolderOfTheFirstCommand(options.run, { sourceFolder: workingFolder });
    const sourcePath = writeRequestTextAsSource(runFolder, text, options.title);
    return createOutlineResult(runFolder, [path.relative(runFolder, sourcePath).split(path.sep).join("/"), ...writeOutlineAfterTheMarkOfTheRun(runFolder, sourcePath)]);
  }
  const sourcePath = path.resolve(workingFolder, options.source);
  if (!fs.existsSync(sourcePath)) throw new RunStop(`the source ${sourcePath} does not exist`);
  if (fs.statSync(sourcePath).isDirectory()) throw new RunStop(`the source ${sourcePath} is a folder; give 1 markdown file`);
  const runFolder = chooseRunFolderOfTheFirstCommand(options.run, { sourceFolder: path.dirname(sourcePath), sourcePaths: [sourcePath] });
  return createOutlineResult(runFolder, writeOutlineAfterTheMarkOfTheRun(runFolder, sourcePath));
}

function runAbstractionsFileCommand(options, workingFolder) {
  const abstractionsPath = path.resolve(workingFolder, options.abstractions);
  if (!fs.existsSync(abstractionsPath)) throw new RunStop(`the abstractions file ${abstractionsPath} does not exist`);
  const abstractionsFile = readAbstractionsFile(abstractionsPath);
  const sourceRootFolder = resolveSourceRootOfTheAbstractionsFile(abstractionsFile, workingFolder);
  const enrichmentsPath = findEnrichmentsPathBeside(abstractionsPath);
  const sourcePaths = [abstractionsPath, enrichmentsPath, ...abstractionsFile.sources.map(source => path.join(sourceRootFolder, source.path))];
  const runFolder = chooseRunFolderOfTheFirstCommand(options.run, { sourceFolder: sourceRootFolder, sourcePaths });
  const abstractionsWithTheirCoverage = readAbstractionsWithTheirCoverage(abstractionsPath, workingFolder);

  removeFilesOfAnEarlierReview(runFolder);
  const files = writeAbstractionsWithTheirCoverage(runFolder, abstractionsWithTheirCoverage);
  const { lines, result } = createAbstractionsResult(runFolder, files);
  return { lines: [createRunFolderLine(runFolder), formatTheReadEnrichmentsFile(abstractionsWithTheirCoverage.enrichments, abstractionsPath), ...lines], result };
}

function createResultOfTheOpenStage(runFolder, openStage, answers) {
  return {
    lines: [`abstractions: ${formatSavedAnswers(answers)}${formatStageLine(openStage)}`],
    result: createResult("abstractions", runFolder, listWorkflowFiles(openStage), { calls: openStage.callCount, answers, ...createStageDetails(openStage) }),
  };
}

function saveReturnOfTheTextStage(runFolder, returnFile) {
  const { savedCallHashes, refusedCallHashes } = saveTextAnswers(runFolder, readWorkflowReturn(returnFile));
  return { saved: savedCallHashes.length, refused: refusedCallHashes.length };
}

function runTextStagesCommand(options, workingFolder) {
  const runFolder = readRunFolderOfALaterCommand(options.run);
  readOutlineJson(runFolder);
  stopOnAChangedSource(runFolder);
  const answers = options.returnFile === undefined ? undefined : saveReturnOfTheTextStage(runFolder, path.resolve(workingFolder, options.returnFile));
  const openStage = openNextTextStage(runFolder);
  if (openStage !== undefined) return createResultOfTheOpenStage(runFolder, openStage, answers);
  return createAbstractionsResult(runFolder, writeDocumentAbstractionsFiles(runFolder), answers);
}

export function runAbstractionsCommand(options, workingFolder) {
  if (options.abstractions !== undefined) return runAbstractionsFileCommand(options, workingFolder);
  return runTextStagesCommand(options, workingFolder);
}
