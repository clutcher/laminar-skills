import path from "node:path";
import { RESULTS_FILE_VERSION } from "../../../../plugins/laminar/skills/review/scripts/results/CheckResults.mjs";
import { readJsonFile } from "../../../../plugins/laminar/skills/review/scripts/files/jsonFile.mjs";
import { formatFlipReport, measureFlips } from "./abstraction-eval/FlipMeasure.mjs";
import { listCheckResultsAsRuled } from "../../../../plugins/laminar/skills/review/scripts/results/StandingFindings.mjs";
import { readAnswerFilesOfTheRun } from "./abstraction-eval/StepGrade.mjs";

const USAGE = "usage: node flip-measure.mjs --document <name> --results <results.json of run 1> --results <run 2> --results <run 3>";
const REQUIRED_RUN_COUNT = 3;

function readOptions(words) {
  const documentNames = [];
  const resultsPaths = [];
  for (let index = 0; index < words.length; index += 2) {
    if (words[index] === "--document") documentNames.push(words[index + 1]);
    else if (words[index] === "--results") resultsPaths.push(words[index + 1]);
    else return undefined;
  }
  if (documentNames.length !== 1 || resultsPaths.length !== REQUIRED_RUN_COUNT || resultsPaths.some(value => value === undefined)) return undefined;
  return { documentName: documentNames[0], resultsPaths };
}

function readRun(resultsPath) {
  const resultsFile = path.resolve(resultsPath);
  const answerFiles = readAnswerFilesOfTheRun(path.dirname(resultsFile));
  const results = readJsonFile(resultsFile);
  if (results.version !== RESULTS_FILE_VERSION) throw new Error(`${resultsFile} holds the version ${results.version}; this measure reads the version ${RESULTS_FILE_VERSION}`);
  return {
    resultsFile: { ...results, checkResults: listCheckResultsAsRuled(results) },
    answerFormByCallHashMap: new Map(answerFiles.map(({ call }) => [call.callHash, call.answerForm])),
  };
}

const options = readOptions(process.argv.slice(2));
if (options === undefined) {
  console.error(USAGE);
  process.exit(2);
}
try {
  const measure = measureFlips(options.resultsPaths.map(readRun));
  console.log(formatFlipReport(options.documentName, measure));
  process.exit(measure.flips.length === 0 && measure.stepFlips.length === 0 ? 0 : 1);
} catch (error) {
  console.error(error.message);
  process.exit(2);
}
