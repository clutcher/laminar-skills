import fs from "node:fs";
import path from "node:path";
import { readAbstractionsAskedByFailure } from "../../run-files/abstractions/AbstractionsWithTheirEnrichments.mjs";
import { COVERAGE_JSON_FILE, COVERAGE_MARKDOWN_FILE } from "../../document/extract/CoverageReport.mjs";
import { writeJsonFile } from "../../files/jsonFile.mjs";

// Writes what a review by failure of code asks about, what it leaves out and why, and gives the texts that do not stand in their source.
export function writeCoverageOfTheCode(runFolder) {
  const asked = readAbstractionsAskedByFailure(runFolder);
  const coverage = asked.createCoverageReport();
  writeJsonFile(path.join(runFolder, COVERAGE_JSON_FILE), coverage.createCoverageJson());
  fs.writeFileSync(path.join(runFolder, COVERAGE_MARKDOWN_FILE), coverage.formatCoverageMarkdown());
  return asked.listFailedSpans();
}
