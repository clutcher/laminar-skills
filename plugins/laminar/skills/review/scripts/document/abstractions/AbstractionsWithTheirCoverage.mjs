import fs from "node:fs";
import path from "node:path";
import { writeJsonFile } from "../../files/jsonFile.mjs";
import { makeFilePrivate } from "../../files/privateFile.mjs";
import { ABSTRACTIONS_FILE } from "../../abstractions/Abstraction.mjs";
import { ENRICHMENTS_FILE } from "../../enrichments/file/EnrichmentsFile.mjs";
import { COVERAGE_JSON_FILE, COVERAGE_MARKDOWN_FILE } from "../extract/CoverageReport.mjs";

export function writeAbstractionsWithTheirCoverage(runFolder, { abstractionsFile, enrichments, coverage }) {
  fs.mkdirSync(runFolder, { recursive: true });
  for (const file of [ABSTRACTIONS_FILE, ENRICHMENTS_FILE]) makeFilePrivate(path.join(runFolder, file));
  writeJsonFile(path.join(runFolder, ABSTRACTIONS_FILE), abstractionsFile);
  writeJsonFile(path.join(runFolder, ENRICHMENTS_FILE), enrichments.convertToJson());
  writeJsonFile(path.join(runFolder, COVERAGE_JSON_FILE), coverage.createCoverageJson());
  fs.writeFileSync(path.join(runFolder, COVERAGE_MARKDOWN_FILE), coverage.formatCoverageMarkdown());
  return [ABSTRACTIONS_FILE, ENRICHMENTS_FILE, COVERAGE_JSON_FILE, COVERAGE_MARKDOWN_FILE];
}
