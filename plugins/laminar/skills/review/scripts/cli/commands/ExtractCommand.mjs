import { CHANGE_MODES } from "../../code/index.mjs";
import { extractTheCode, extractTheDocuments } from "./ExtractOfTheReview.mjs";
import { writeRunFacts } from "../../run-files/RunFactsFile.mjs";
import { runAbstractionsCommand, runOutlineCommand } from "../FirstCommands.mjs";
import { goesOnWithTheTextStages, namesADocument } from "./CommandOptions.mjs";
import { UsageStop } from "../UsageStop.mjs";

const MODE_REASON_BY_OPTION_MAP = new Map([["document", "the document"], ["text", "a text of the request"], ["abstractions", "the abstractions file"]]);

function writeFactsOfTheDocument(runFolder, options) {
  const [option, reason] = [...MODE_REASON_BY_OPTION_MAP].find(([key]) => options[key] !== undefined);
  writeRunFacts(runFolder, {
    mode: CHANGE_MODES.DOCUMENT,
    modeReason: option === "text" ? reason : `${reason} ${options[option]}`,
    target: option === "text" ? "" : options[option],
    counts: {},
    excluded: [],
    notParsed: [],
    dependencies: { identity: "", files: [] },
    publicChangeKinds: { kindBase: null, renames: [], applications: [], folders: [], files: [], removedPaths: [], pathsMovedAway: [] },
    isAskedByFailure: true,
  });
}

function extractTheDocumentByFailure(options, workingFolder, readStandardInput) {
  if (options.documents !== undefined) throw new UsageStop("extract --by-failure takes 1 document with --document, and no folder of documents; the judges take a folder, with no --by-failure");

  const { run, document, text, title, abstractions } = options;
  const extracted = abstractions === undefined
    ? runOutlineCommand({ run, source: document, text, title }, workingFolder, readStandardInput)
    : runAbstractionsCommand({ run, abstractions }, workingFolder);
  writeFactsOfTheDocument(extracted.result.runFolder, options);
  return extracted;
}

const nameTheCommand = ({ lines, result }) => ({ lines, result: { ...result, step: "extract" } });

export async function runExtractCommand(options, workingFolder, readStandardInput) {
  if (goesOnWithTheTextStages(options)) return nameTheCommand(runAbstractionsCommand({ run: options.run, returnFile: options.returnFile }, workingFolder));
  if (!namesADocument(options)) return extractTheCode(options, workingFolder);
  return options.isAskedByFailure ? nameTheCommand(extractTheDocumentByFailure(options, workingFolder, readStandardInput)) : extractTheDocuments(options, workingFolder, readStandardInput);
}
