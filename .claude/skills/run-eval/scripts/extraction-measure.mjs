import fs from "node:fs";
import path from "node:path";
import { readAbstractionsFile } from "../../../../plugins/laminar/skills/review/scripts/enrichments/file/AbstractionsFileReading.mjs";
import { parseExpectedAbstractionsMarkdown } from "./abstraction-eval/ExpectedAbstractionsTable.mjs";
import { formatExtractionReport, measureExtraction, measureStability } from "./abstraction-eval/ExtractionMeasure.mjs";

const USAGE = "usage: node extraction-measure.mjs --case <case folder> --abstractions <abstractions.json> [--abstractions <second>] [--abstractions <third>]";
const EXPECTED_ABSTRACTIONS_FILE = "expected-abstractions.md";

function readOptions(words) {
  const caseFolders = [];
  const abstractionsPaths = [];
  for (let index = 0; index < words.length; index += 2) {
    if (words[index] === "--case") caseFolders.push(words[index + 1]);
    else if (words[index] === "--abstractions") abstractionsPaths.push(words[index + 1]);
    else return undefined;
  }
  if (caseFolders.length !== 1 || abstractionsPaths.length === 0 || abstractionsPaths.some(value => value === undefined)) return undefined;
  return { caseFolder: caseFolders[0], abstractionsPaths };
}

function runMeasure(options) {
  const expectedFile = parseExpectedAbstractionsMarkdown(fs.readFileSync(path.join(options.caseFolder, EXPECTED_ABSTRACTIONS_FILE), "utf8"));
  const abstractionsFiles = options.abstractionsPaths.map(readAbstractionsFile);
  const measures = abstractionsFiles.map(file => measureExtraction(expectedFile, file));
  const stability = abstractionsFiles.length > 1 ? measureStability(abstractionsFiles) : undefined;
  console.log(formatExtractionReport(expectedFile.caseName, measures, stability));
}

const options = readOptions(process.argv.slice(2));
if (options === undefined) {
  console.error(USAGE);
  process.exit(2);
}
try {
  runMeasure(options);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
