import path from "node:path";
import { CHANGE_MODES, CODE_GRAPH_FILE, listWhatTheShapeShows, readShapeModel, ShapeModelStop } from "../../code/index.mjs";
import { createAbstractionsOfTheDocuments } from "../../document/DocumentOutput.mjs";
import { DOCUMENTS_FILE } from "../../document/DocumentFiles.mjs";
import { DocumentSourceStop, readTheExtractedSource } from "../../document/DocumentSource.mjs";
import { readSourceLines } from "../../document/extract/StatedParts.mjs";
import { readJsonFile } from "../../files/jsonFile.mjs";
import { RunFileStop } from "../../files/runFile.mjs";
import { readRunFacts } from "../../run-files/RunFactsFile.mjs";
import { readStoredCodeGraph } from "../abstractions/StoredCodeGraph.mjs";
import { CodeGraphWalks } from "./abstractions/CodeGraphWalks.mjs";
import { DocumentSectionAbstractions, readAsName } from "./abstractions/document/DocumentSectionAbstractions.mjs";
import { ShapeAbstractions } from "./abstractions/shape/ShapeAbstractions.mjs";
import { FilterStop, ReviewFilter } from "./ReviewFilter.mjs";
import { createFactsOfTheCode, createFactsOfTheExtract, createFactsOfNoCode } from "./FactsOfTheRun.mjs";

const STOPS_OF_A_WRONG_INPUT = [FilterStop, ShapeModelStop, DocumentSourceStop];

function stopWhereTheInputIsWrong(read) {
  try {
    return read();
  } catch (error) {
    if (!STOPS_OF_A_WRONG_INPUT.some(stopClass => error instanceof stopClass)) throw error;
    throw new RunFileStop(error.message);
  }
}

const readChosen = ({ judges = [], paths = [], scales = [] }) => ({ judges, paths, scales });

function readTheShape({ options, filter, workingFolder }) {
  const shapeModelPath = path.resolve(workingFolder, options.shape);
  const shapeModel = readShapeModel(readJsonFile(shapeModelPath));
  const shapeAbstractions = new ShapeAbstractions(shapeModel, path.resolve(workingFolder, options.repository), shapeModelPath);
  const walked = shapeAbstractions.buildReviewAbstractions();
  return {
    walked,
    filter: filter ?? ReviewFilter.createForAShapeRun(readChosen(options), listWhatTheShapeShows(shapeModel)),
    evidence: { readFileLines: filePath => shapeAbstractions.readLinesOf(filePath) },
    facts: { ...createFactsOfTheExtract(walked), ...createFactsOfNoCode(walked) },
    shapeModelPath,
  };
}

function readTheCode(runFolder, factsOfTheExtract, { options, filter }) {
  const codeGraph = readStoredCodeGraph(path.join(runFolder, CODE_GRAPH_FILE));
  const walks = new CodeGraphWalks(codeGraph).walkEveryAbstraction();
  return {
    walked: walks.buildReviewAbstractions(),
    filter: filter ?? new ReviewFilter(readChosen(options)),
    evidence: { graphAbstractions: codeGraph.abstractions, readFileLines: filePath => walks.repositoryText.readFileLines(filePath) },
    facts: { ...factsOfTheExtract, ...createFactsOfTheCode(runFolder, factsOfTheExtract) },
    namesWholeFiles: Boolean(codeGraph.change.namesWholeFiles),
  };
}

// The abstractions of a document state the line of each name, which the heading of a section may write in another form.
const createFinderOfTheStatedNameLine = ({ abstractions }) => ({ path: documentPath, name, lines }) => abstractions
  .find(({ namePlace, name: statedName }) => namePlace.source === documentPath && lines && lines.from <= namePlace.fromLine && namePlace.fromLine <= lines.to && readAsName(statedName) === name)
  ?.namePlace.fromLine;

function readTheDocuments(runFolder, factsOfTheExtract, { options, filter }) {
  const documents = readJsonFile(path.join(runFolder, DOCUMENTS_FILE));
  const { abstractionsFile, enrichments } = createAbstractionsOfTheDocuments(readTheExtractedSource(documents));
  const readFileLines = documentPath => readSourceLines(path.join(documents.sourceRoot, documentPath));
  const walked = new DocumentSectionAbstractions(abstractionsFile, enrichments, documents, readFileLines).buildReviewAbstractions();
  return {
    walked,
    filter: filter ?? ReviewFilter.createForADocumentRun(readChosen(options), { holdsFolders: documents.folders.length > 0 }),
    evidence: { readFileLines, findStatedNameLine: createFinderOfTheStatedNameLine(abstractionsFile) },
    facts: { ...factsOfTheExtract, ...createFactsOfTheExtract(walked), ...createFactsOfNoCode(walked) },
  };
}

function readTheExtractedRun(runFolder, given) {
  const factsOfTheExtract = readRunFacts(runFolder);
  return factsOfTheExtract.mode === CHANGE_MODES.DOCUMENT ? readTheDocuments(runFolder, factsOfTheExtract, given) : readTheCode(runFolder, factsOfTheExtract, given);
}

// What a plan reads: the code that the extract step walked, its documents, or the shape model that the options name. walked is what the walks found, evidence says where it stands, facts are those of the run before its judges are chosen.
export const readInputsOfThePlan = (runFolder, given) => stopWhereTheInputIsWrong(() => (given.options.shape === undefined ? readTheExtractedRun(runFolder, given) : readTheShape(given)));
