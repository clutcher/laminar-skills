import fs from "node:fs";
import path from "node:path";
import { ABSTRACTIONS_FILE, ABSTRACTIONS_FILE_VERSION, Scale } from "../../abstractions/Abstraction.mjs";
import { writeSourceHashes } from "../../run-files/sources/SourceHashes.mjs";
import { JUDGE_TYPE_BY_TRACK_MAP } from "../../checks/JudgeType.mjs";
import { TRACKS } from "../../checks/CheckCatalog.mjs";
import { CHANGE_MODES, Scale as CodeScale } from "../../code/index.mjs";
import { LOOPS_THROUGH_THE_METHOD } from "../../enrichments/declarations/LoopsThroughTheMethod.mjs";
import { ENRICHMENTS_FILE } from "../../enrichments/file/EnrichmentsFile.mjs";
import { writeJsonFile, writeJsonFileThatCanBeRead } from "../../files/jsonFile.mjs";
import { makeFilePrivate } from "../../files/privateFile.mjs";
import { isARunOnCode } from "../../run-files/RunFactsForm.mjs";
import { writeRunFacts } from "../../run-files/RunFactsFile.mjs";
import { leadsOutOfItsFolder } from "./abstractions/AbstractionPlaces.mjs";
import { listAbstractionsOfTheRun } from "./abstractions/AbstractionsOfTheRun.mjs";
import { createChangesOfTheRun } from "./abstractions/ChangesOfTheRun.mjs";
import { ContextAbstractions } from "./abstractions/ContextAbstractions.mjs";
import { DeclaredAbstractions } from "./abstractions/DeclaredAbstractions.mjs";
import { createEnrichmentsOfTheRun } from "./abstractions/EnrichmentsOfTheRun.mjs";
import { giveEachFieldItsAbstraction, giveEachFieldTheValueOfItsGroup } from "./abstractions/FieldsOfTheGroups.mjs";
import { encloseByTheNearest } from "./abstractions/NearestEnclosing.mjs";
import { putInTheOrderOfTheTree } from "./abstractions/OrderOfTheTree.mjs";
import { LoopsOfTheMethods } from "./abstractions/statements/LoopsOfTheMethods.mjs";
import { FOLDER_LISTING_FILE } from "../abstractions/FolderListing.mjs";
import { readPlacesThatMayDecide } from "./abstractions/statements/PlacesThatMayDecide.mjs";
import { StatementsOfTheCode } from "./abstractions/statements/StatementsOfTheCode.mjs";
import { createRelationsOfTheUsedValues } from "./abstractions/UsedValues.mjs";
import { CopiesOfTheSources, FOLDER_OF_THE_COPIES } from "./CopiesOfTheSources.mjs";
import { createFactsOfTheFieldGroups, createFactsOfTheFilter, createJudgedOrder } from "./FactsOfTheRun.mjs";
import { readInputsOfThePlan } from "./InputsOfThePlan.mjs";

const PREPARE_FILE = "prepare.json";

// The copy of the shape model a shape run judged, so the design check can pair the names of 2 shape runs, methods with no body included.
const SHAPE_MODEL_FILE = "shape-model.json";

const NO_STATEMENTS = Object.freeze({ decisions: [], relations: [] });

const asksAboutTheLoops = filter => filter.keepsJudgeType(JUDGE_TYPE_BY_TRACK_MAP[TRACKS.IO_PATHS]) && filter.keepsScale(CodeScale.METHOD.name);

const createListedContext = ({ abstraction, shownName }) => (shownName === abstraction.name ? abstraction : { ...abstraction, shownName });

// The method at the end of a loop is asked about, also where the change does not hold it.
function addTheEndMethods(enrichments, contextAbstractions, keepsTheMethod) {
  const loops = enrichments.listEnrichments(LOOPS_THROUGH_THE_METHOD).filter(({ target }) => keepsTheMethod(target.ids[0])).flatMap(({ items }) => items.listByRole("loop"));
  for (const { name: fullName, place } of loops.flatMap(({ items }) => items.listByRole("endMethod"))) {
    contextAbstractions.giveIdOf({ scale: Scale.METHOD, source: place.source, name: fullName.split("#").at(-1), fullName, fromLine: place.fromLine, toLine: place.toLine });
  }
}

const createCheckOfTheKeptMethods = (abstractions, filter) => {
  const sourceByIdMap = new Map(abstractions.map(({ id, places: [{ source }] }) => [id, source]));
  return id => filter.keepsPath(sourceByIdMap.get(id));
};

function addTheTextsOfTheCode(statements, { abstractions, listedUnderByIdMap, folderListing }) {
  if (statements === undefined) return { abstractions, listedUnderByIdMap };
  return encloseByTheNearest({ abstractions: statements.addTo(abstractions, folderListing), listedUnderByIdMap }, statements.createNearestIdByIdMap());
}

function addWhatTheCodeStates(statements, abstractions, { enrichments, keepsTheMethod }) {
  if (statements === undefined) return { abstractions, ...NO_STATEMENTS };
  const loops = new LoopsOfTheMethods(enrichments, keepsTheMethod);
  return statements.addWhatTheEnrichmentsName(abstractions, {
    loopsByTheEndMethod: loops.listLoopsByTheEndMethod(),
    findLoopLineOfTheCall: loops.findLoopLineOfTheCall,
    ...readPlacesThatMayDecide(enrichments, abstractions),
  });
}

function listSourcesThatAPlaceNames(content) {
  const named = new Set();
  JSON.stringify(content, (key, value) => {
    if (key === "source" && typeof value === "string") named.add(value);
    return value;
  });
  // A file that is context for its folder has its name in the listing alone.
  const filesBesideTheRun = content.abstractions.filter(({ scale, namePlace: { source, heading } }) => scale === Scale.CLASS && source === FOLDER_LISTING_FILE && heading !== undefined).map(({ namePlace }) => namePlace.heading);
  return [...new Set([...named, ...filesBesideTheRun])];
}

// Where no line of a source was read, such as of a planned file of a shape, its count is not known.
const createSource = (sourcePath, lines) => ({ path: sourcePath, ...(lines.length ? { lineCount: lines.length } : {}) });

// A patch can name a file outside the repository. It is reviewed from the lines of the patch, and nothing is read or copied for it.
function addTheSourcesOf(content, enrichments, linesBySourcePathMap, readFileLines) {
  const others = listSourcesThatAPlaceNames({ ...content, enrichments }).filter(source => !linesBySourcePathMap.has(source) && !leadsOutOfItsFolder(source)).map(source => [source, readFileLines(source) ?? []]);
  return new Map([...linesBySourcePathMap, ...others.filter(([, lines]) => lines.length)]);
}

// A run of named files and a document run have no change, so their file has no key "changes".
const holdsChanges = ({ walked, namesWholeFiles }) => walked.mode !== CHANGE_MODES.DOCUMENT && !namesWholeFiles;

function createChangesWhereTheRunHasSome(inputs, judgedAbstractions) {
  if (!holdsChanges(inputs)) return {};
  return { changes: createChangesOfTheRun(judgedAbstractions, { mode: inputs.walked.mode, changedPaths: Object.keys(inputs.walked.changedLines ?? {}) }) };
}

// Makes what a plan needs from the files of the extract, or from the shape model that options.shape names. It writes nothing.
// filter is a ReviewFilter, and undefined where the options name what to keep. It gives { abstractionsFile, enrichments, runFacts, sourcesToCopy }:
// - abstractionsFile, the content of abstractions.json, without "changes" where the run has none;
// - enrichments, an EnrichmentsFile;
// - runFacts, every fact but the 7 that chooseJudgeCalls gives;
// - sourcesToCopy, the lines of each source, the sources of the change and the path of the shape model, for writeFilesOfThePlan.
export function buildFilesOfThePlan(runFolder, given) {
  const inputs = readInputsOfThePlan(runFolder, given);
  const { walked, filter, evidence, facts } = inputs;
  const statements = isARunOnCode(walked) ? new StatementsOfTheCode({ graphAbstractions: evidence.graphAbstractions, reviewedAbstractions: walked.abstractions }, evidence.readFileLines) : undefined;
  const listed = listAbstractionsOfTheRun(walked, { ...evidence, ...(statements ? { contextPaths: statements.listContextPaths() } : {}) });
  const withTheirFields = giveEachFieldItsAbstraction(listed.abstractions, listed.builtAbstractions, evidence.readFileLines);
  const { abstractions, listedUnderByIdMap } = addTheTextsOfTheCode(statements, { abstractions: withTheirFields, listedUnderByIdMap: giveEachFieldTheValueOfItsGroup(listed.listedUnderByIdMap, listed.builtAbstractions), folderListing: listed.folderListing });
  const runFacts = { ...facts, ...createFactsOfTheFilter(filter), ...createFactsOfTheFieldGroups(listed.builtAbstractions), ...(facts.isAskedByFailure ? {} : createJudgedOrder(listed.builtAbstractions, listedUnderByIdMap)) };

  const contextAbstractions = new ContextAbstractions({ abstractionsOfTheRun: new DeclaredAbstractions(abstractions) });
  const enrichments = createEnrichmentsOfTheRun({ walked, abstractions, contextAbstractions, runFacts });
  const keepsTheMethod = createCheckOfTheKeptMethods(abstractions, filter);
  if (!facts.isAskedByFailure && asksAboutTheLoops(filter)) addTheEndMethods(enrichments, contextAbstractions, keepsTheMethod);
  const stated = addWhatTheCodeStates(statements, [...abstractions, ...contextAbstractions.list().map(createListedContext)], { enrichments, keepsTheMethod });

  const content = {
    abstractions: putInTheOrderOfTheTree(stated.abstractions),
    decisions: stated.decisions,
    ...createChangesWhereTheRunHasSome(inputs, listed.builtAbstractions),
    relations: [...stated.relations, ...createRelationsOfTheUsedValues(listed.builtAbstractions, evidence.readFileLines)],
  };
  const linesBySourcePathMap = addTheSourcesOf(content, enrichments.convertToJson(), listed.linesBySourcePathMap, evidence.readFileLines);
  const abstractionsFile = { version: ABSTRACTIONS_FILE_VERSION, sourceRoot: FOLDER_OF_THE_COPIES, sources: [...linesBySourcePathMap].map(([sourcePath, lines]) => createSource(sourcePath, lines)), ...content };
  const sourcesToCopy = { linesBySourcePathMap, reviewedPaths: new Set([...listed.linesBySourcePathMap.keys(), FOLDER_LISTING_FILE]), shapeModelPath: inputs.shapeModelPath };
  return { abstractionsFile, enrichments, runFacts, sourcesToCopy };
}

const createWordsOfATooLargeFile = (file, abstractionsFile) => `${file} would hold ${abstractionsFile.abstractions.length} items, which is more than Node can read as 1 text; run a part of the change with --paths`;

// Writes the 3 files of the run, the copies of the sources with their hashes, and prepare.json, which holds mode and target alone. Gives the lines that the run says of it.
export function writeFilesOfThePlan(runFolder, { abstractionsFile, enrichments, runFacts, sourcesToCopy: { linesBySourcePathMap, reviewedPaths, shapeModelPath } }) {
  for (const [file, content] of [[ABSTRACTIONS_FILE, abstractionsFile], [ENRICHMENTS_FILE, enrichments.convertToJson()]]) {
    const filePath = path.join(runFolder, file);
    makeFilePrivate(filePath);
    writeJsonFileThatCanBeRead(filePath, content, createWordsOfATooLargeFile(filePath, abstractionsFile));
  }
  writeRunFacts(runFolder, runFacts);
  writeJsonFile(path.join(runFolder, PREPARE_FILE), { mode: runFacts.mode, target: runFacts.target });
  if (shapeModelPath !== undefined) fs.copyFileSync(shapeModelPath, path.join(runFolder, SHAPE_MODEL_FILE));

  const copies = new CopiesOfTheSources(runFolder);
  copies.removeTheEarlierCopies();
  const sourcesWithNoCopy = copies.write(linesBySourcePathMap, { isInTheChange: sourcePath => reviewedPaths.has(sourcePath), content: [abstractionsFile, enrichments.convertToJson()] });
  writeSourceHashes(runFolder, sourcesWithNoCopy);
  return sourcesWithNoCopy.map(sourcePath => `no copy: the name of ${sourcePath} is too long for the run folder, so the review goes on without a copy of it`);
}
