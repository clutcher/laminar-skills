import path from "node:path";
import { readFolderOptions } from "./stored-runs/CommandLine.mjs";
import { listExtractionInputs, readExtractedTexts, replayExtraction } from "./stored-runs/ExtractionReplay.mjs";
import { listRunNames, reportComparison } from "./stored-runs/RunComparison.mjs";

const USAGE = "usage: node compare-extraction.mjs --stored <stored runs folder> --out <new folder> [--baseline <baseline folder>]";
const OUTLINE_OF_A_RUN = "run/outline.json";
const ABSTRACTIONS_OF_A_RUN = "run/abstractions.json";

const { stored, out, baseline } = readFolderOptions(USAGE, process.argv.slice(2), { required: ["stored", "out"], optional: ["baseline"] });

const inputsByNameMap = listExtractionInputs(stored, listRunNames(stored, OUTLINE_OF_A_RUN));

function replayRun(name) {
  const input = inputsByNameMap.get(name);
  if (input === undefined) return { name, failure: "the input of the extraction is not there" };
  try {
    replayExtraction(input, path.join(out, name, "run"));
  } catch (error) {
    return { name, failure: `replay failed: ${error.message}` };
  }
  return { name, expected: readExtractedTexts(baseline ?? stored, name, input), replayed: readExtractedTexts(out, name, input) };
}

const names = baseline ? listRunNames(baseline, ABSTRACTIONS_OF_A_RUN) : [...inputsByNameMap.keys()];
reportComparison(names.map(replayRun));
