import fs from "node:fs";
import path from "node:path";
import { readAbstractionsFile } from "../../../enrichments/file/AbstractionsFileReading.mjs";
import { AbstractionsFileStop } from "../../../abstractions/AbstractionsFileStop.mjs";
import { createAbstractionsFileWithoutTheSaidNos } from "../../../abstractions/MarksSaidNotToHold.mjs";
import { AbstractionsFile } from "../../../abstractions/file/AbstractionsFile.mjs";
import { PartialMarks } from "../../../abstractions/PartialMarks.mjs";
import { readHeading } from "../../../abstractions/SourcePlace.mjs";
import { readEnrichmentsBeside, stopOnEnrichmentsThatDoNotFitTheFile } from "../../../enrichments/declarations/SourceEnrichments.mjs";
import { CoverageReport } from "../CoverageReport.mjs";
import { addPiecesOfTheInternals } from "../InnerParts.mjs";
import { QuotedTextCheck } from "../QuotedTextCheck.mjs";
import { PartForm, createPartId, readSourceLines } from "../StatedParts.mjs";
import { createFileWithTheMarksOfTheHeadings } from "./MarksOfTheHeadings.mjs";

const createStatedPartOfTheAbstraction = abstraction => {
  const form = abstraction.name === readHeading(abstraction.namePlace) ? PartForm.HEADING : PartForm.PARAGRAPH;
  return { partId: createPartId(abstraction.namePlace.source, abstraction.namePlace.fromLine, form), form, place: abstraction.namePlace };
};

export function resolveSourceRootOfTheAbstractionsFile(abstractionsFile, workingFolder) {
  return path.resolve(workingFolder, abstractionsFile.sourceRoot);
}

function stopOnASourceThatIsMissing(abstractionsFile, sourceRootFolder) {
  const missingPaths = abstractionsFile.sources.map(source => source.path).filter(sourcePath => !fs.existsSync(path.join(sourceRootFolder, sourcePath)));
  if (missingPaths.length === 0) return;
  throw new AbstractionsFileStop(
    `the source ${missingPaths.join(", ")} of the abstractions file is not under its source root ${sourceRootFolder}; a relative source root counts from the folder the command runs in`,
  );
}

function readSourceTextByPathMap(abstractionsFile, sourceRootFolder) {
  return new Map(abstractionsFile.sources.map(source => [source.path, readSourceLines(path.join(sourceRootFolder, source.path))]));
}

function nameTheHoldersOfTheSpans(itemPaths, enrichmentsPath) {
  if (itemPaths.every(itemPath => itemPath === undefined)) return "the abstractions file holds";
  if (itemPaths.every(itemPath => itemPath !== undefined)) return `the enrichments file ${enrichmentsPath} holds`;
  return `the abstractions file and the enrichments file ${enrichmentsPath} hold`;
}

function stopOnSpansThatFail(quotedTextCheck, enrichmentsPath) {
  const failedSpans = quotedTextCheck.listFailedSpans();
  if (failedSpans.length === 0) return;
  const itemPaths = failedSpans.map(failed => quotedTextCheck.findPlaceInTheEnrichmentsFile(failed));
  const lines = failedSpans.map((failed, index) => {
    const place = itemPaths[index] === undefined ? "" : `, at ${itemPaths[index]} of its enrichment`;
    return `  ${failed.abstractionId} ${failed.field}: ${failed.reason}${place}`;
  });
  const holdsAnIncompleteChange = quotedTextCheck.listIncompleteChanges().length > 0;
  const fault = holdsAnIncompleteChange ? "that the step cannot keep" : "that does not stand word for word in its cited lines";
  throw new AbstractionsFileStop(`${nameTheHoldersOfTheSpans(itemPaths, enrichmentsPath)} ${failedSpans.length} span ${fault}, so the step refuses it:\n${lines.join("\n")}`);
}

export function readAbstractionsWithTheirCoverage(abstractionsPath, workingFolder) {
  const abstractionsFile = readAbstractionsFile(abstractionsPath);
  const sourceRootFolder = resolveSourceRootOfTheAbstractionsFile(abstractionsFile, workingFolder);
  stopOnASourceThatIsMissing(abstractionsFile, sourceRootFolder);
  const sourceTextByPathMap = readSourceTextByPathMap(abstractionsFile, sourceRootFolder);
  const enrichments = readEnrichmentsBeside(abstractionsPath);
  stopOnEnrichmentsThatDoNotFitTheFile(enrichments, abstractionsFile);
  const quotedTextCheck = new QuotedTextCheck(abstractionsFile, sourceTextByPathMap, enrichments);
  stopOnSpansThatFail(quotedTextCheck, enrichments.filePath);
  const markedFile = new PartialMarks(createFileWithTheMarksOfTheHeadings(abstractionsFile, sourceTextByPathMap)).createAbstractionsFileWithThePartialMarks();
  const storedFile = createAbstractionsFileWithoutTheSaidNos(markedFile);
  const abstractions = new AbstractionsFile(storedFile).listAbstractionsAndDecisions();
  const coverage = new CoverageReport(abstractions.map(createStatedPartOfTheAbstraction), abstractions, [], []);
  addPiecesOfTheInternals(enrichments, storedFile, sourceTextByPathMap);
  return { abstractionsFile: { ...storedFile, sourceRoot: sourceRootFolder }, enrichments, coverage };
}
