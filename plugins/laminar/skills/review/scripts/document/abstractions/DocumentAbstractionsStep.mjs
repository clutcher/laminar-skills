import fs from "node:fs";
import path from "node:path";
import { readJsonFile } from "../../files/jsonFile.mjs";
import { writeAbstractionsWithTheirCoverage } from "./AbstractionsWithTheirCoverage.mjs";
import { COVERAGE_JSON_FILE, COVERAGE_MARKDOWN_FILE } from "../extract/CoverageReport.mjs";
import { createDocumentAbstractions } from "./DocumentAbstractions.mjs";
import { DocumentExtractStop } from "./DocumentExtractStop.mjs";
import { OUTLINE_FILE, OUTLINE_VERSION } from "../extract/DocumentOutline.mjs";
import { FOUND_FILE } from "./found/FoundText.mjs";
import { addPiecesOfTheInternals } from "../extract/InnerParts.mjs";
import { readSourceLines } from "../extract/StatedParts.mjs";
import { readTextReadings } from "./text/TextStageStep.mjs";

export function stopWhereTheCoverageReportIsMissing(runFolder) {
  const missingFiles = [COVERAGE_JSON_FILE, COVERAGE_MARKDOWN_FILE].filter(file => !fs.existsSync(path.join(runFolder, file)));
  if (missingFiles.length === 0) return;
  throw new DocumentExtractStop(`the plan does not run before the coverage files exist: ${missingFiles.join(" and ")} is missing in ${runFolder}; run extract first`);
}

export function readOutlineJson(runFolder) {
  const outlinePath = path.join(runFolder, OUTLINE_FILE);
  if (!fs.existsSync(outlinePath)) throw new DocumentExtractStop(`${outlinePath} is missing; run extract with the document first`);
  const outlineJson = readJsonFile(outlinePath);
  if (outlineJson.version !== OUTLINE_VERSION) throw new DocumentExtractStop(`${outlinePath} has the version ${JSON.stringify(outlineJson.version)}, and this step reads only the version ${OUTLINE_VERSION}`);
  return outlineJson;
}

function readSourceLinesOfTheOutline(outlineJson) {
  const sourceLines = readSourceLines(path.join(outlineJson.sourceRoot, outlineJson.source));
  if (sourceLines.length !== outlineJson.lineCount) {
    throw new DocumentExtractStop(`the source ${outlineJson.source} has ${sourceLines.length} lines, and the outline read ${outlineJson.lineCount}; the source changed after the outline step, so run it again`);
  }
  return sourceLines;
}

export function writeDocumentAbstractionsFiles(runFolder, textQuestions = undefined) {
  const outlineJson = readOutlineJson(runFolder);
  const sourceLines = readSourceLinesOfTheOutline(outlineJson);
  const readings = readTextReadings(runFolder, { questions: textQuestions });
  const { abstractionsFile, enrichments, coverage, found } = createDocumentAbstractions(outlineJson, readings, sourceLines);
  addPiecesOfTheInternals(enrichments, abstractionsFile, new Map([[outlineJson.source, sourceLines]]));

  const files = writeAbstractionsWithTheirCoverage(runFolder, { abstractionsFile, enrichments, coverage });
  fs.writeFileSync(path.join(runFolder, FOUND_FILE), found);
  return [...files, FOUND_FILE];
}
