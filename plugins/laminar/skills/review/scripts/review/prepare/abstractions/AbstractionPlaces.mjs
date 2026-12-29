import path from "node:path";
import { MARKS_OF_CODE_AND_BOLD_PATTERN } from "../../../abstractions/NameMarks.mjs";
import { ABSTRACTION_KINDS, CHANGE_KINDS, CHANGE_MODES, Scale } from "../../../code/index.mjs";
import { RunFileStop } from "../../../files/runFile.mjs";
import { LINES_OF_A_REMOVED_FILE } from "../../abstractions/LinesOfARemovedFile.mjs";
import { SCALES_OF_A_FOLDER, WORD_OF_THE_SCALE_BY_LISTED_SCALE_MAP } from "../../abstractions/ReviewedAbstractions.mjs";
import { TOP_FOLDER } from "../../abstractions/TopFolder.mjs";
import { FOLDER_LISTING_FILE, FolderListing, ListedWord } from "../../abstractions/FolderListing.mjs";
import { isANamespace, readLinesFromTheName } from "./statements/GraphDeclarations.mjs";
import { findLineOfTheName } from "./statements/NameLines.mjs";

const WORDS_OF_THE_SCALES_OF_A_FOLDER = new Set([...SCALES_OF_A_FOLDER].map(scale => WORD_OF_THE_SCALE_BY_LISTED_SCALE_MAP.get(scale)));

export const isAFolder = ({ scale }) => WORDS_OF_THE_SCALES_OF_A_FOLDER.has(scale);

export const readListedFolder = folder => folder.path || TOP_FOLDER;

const isRemoved = abstraction => abstraction.changeKind === CHANGE_KINDS.REMOVED;

const isARemovedFile = abstraction => isRemoved(abstraction) && abstraction.lines?.from === LINES_OF_A_REMOVED_FILE.from && abstraction.lines?.to === LINES_OF_A_REMOVED_FILE.to;

export const leadsOutOfItsFolder = filePath => path.isAbsolute(filePath) || path.posix.normalize(filePath).split("/")[0] === "..";

const liesInside = (inner, outer) => outer.startLine <= inner.startLine && inner.endLine <= outer.endLine && outer.endLine - outer.startLine > inner.endLine - inner.startLine;

const createPlaceOfTheLines = (source, lines) => (lines ? { source, fromLine: lines.from, toLine: lines.to } : { source });

// A group of fields is named by all its fields, and the first of them stands on its first line.
const readNameInTheSource = abstraction => (abstraction.fields ? abstraction.fields[0].name : abstraction.name);

const ADVICE_OF_AN_EXTRACTED_RUN = `leave it out with --exclude ${FOLDER_LISTING_FILE} on the extract command`;

// A shape run and a document that a person names leave no file out by a flag.
const ADVICE_BY_MODE_MAP = new Map([
  [CHANGE_MODES.SHAPE, "give that file another name in the shape model"],
  [CHANGE_MODES.DOCUMENT, `${ADVICE_OF_AN_EXTRACTED_RUN}, or give the file another name where you name it with --document`],
]);

const stopOnASourceWithTheNameOfTheFolders = mode => {
  throw new RunFileStop(`the run holds a file ${FOLDER_LISTING_FILE} at the top, which is the name of the listing of the folders that the review writes; ${ADVICE_BY_MODE_MAP.get(mode) ?? ADVICE_OF_AN_EXTRACTED_RUN}`);
};

// Where each abstraction of a run stands: in the files that the run read, and for a folder and a file that stands for itself in the listing of the folders.
export class AbstractionPlaces {
  #readFileLines;
  #findStatedNameLine;
  #isOfADocumentRun;
  #readsTheFiles;
  #declarationsByIdMap;
  #declaredInFilesByPathMap;
  #linesByPathMap = new Map();
  #folderListing;

  // contextPaths names the folders and the files around the abstractions, which need a line in the listing too; readFileLines gives the lines of a file that the run read, or null; findStatedNameLine gives the line in which a document states the name of a section.
  constructor(abstractions, { mode, graphAbstractions = [], foldersBetween = [], contextPaths = { folderPaths: [], filePaths: [] }, readFileLines, findStatedNameLine = () => undefined } = {}) {
    this.#readsTheFiles = Boolean(readFileLines);
    this.#readFileLines = readFileLines ?? (() => null);
    this.#findStatedNameLine = findStatedNameLine;
    this.#isOfADocumentRun = mode === CHANGE_MODES.DOCUMENT;
    this.#declarationsByIdMap = Map.groupBy(graphAbstractions.filter(({ reviewId }) => reviewId), ({ reviewId }) => reviewId);
    const declaredInFiles = graphAbstractions.filter(declared => declared.kind !== ABSTRACTION_KINDS.FILE && declared.scale !== Scale.VARIABLE.name && !isANamespace(declared));
    this.#declaredInFilesByPathMap = Map.groupBy(declaredInFiles, ({ place }) => place?.file);
    const folders = abstractions.filter(isAFolder);
    const files = abstractions.filter(abstraction => !isAFolder(abstraction) && !isARemovedFile(abstraction));
    this.#folderListing = new FolderListing([...folders.map(readListedFolder), ...foldersBetween, ...contextPaths.folderPaths], [...files.map(file => file.path), ...contextPaths.filePaths]);
    // A path that leads out of the repository is no source, so the run reads no file outside it.
    this.sourcePaths = [...new Set(files.map(file => file.path))].filter(filePath => !leadsOutOfItsFolder(filePath));
    if (this.sourcePaths.includes(FOLDER_LISTING_FILE)) stopOnASourceWithTheNameOfTheFolders(mode);
  }

  get folderListing() {
    return this.#folderListing;
  }

  // The place of a folder or a file in the listing of the folders.
  createListedPlace(word, listedPath) {
    return this.#folderListing.createPlace(word, listedPath || TOP_FOLDER);
  }

  createPlaces(abstraction) {
    if (isAFolder(abstraction)) {
      const listed = this.#folderListing.createPlace(ListedWord.FOLDER, readListedFolder(abstraction));
      return { namePlace: listed, places: [listed] };
    }
    const { path: source, lines } = abstraction;
    if (isARemovedFile(abstraction)) return { namePlace: { source }, places: [{ source }] };
    if (this.#standsInASourceOfNoLine(abstraction)) return { namePlace: this.#createNamePlace({ ...abstraction, lines: null }), places: [{ source }] };
    return { namePlace: this.#createNamePlace(abstraction), places: [createPlaceOfTheLines(source, lines)] };
  }

  // The lines of each source of the run by its path, the listing of the folders last. A file that a patch renames with no hunk stands with no line.
  createLinesBySourcePathMap() {
    const linesBySourcePathMap = new Map(this.sourcePaths.map(sourcePath => [sourcePath, this.#readLinesOfTheFile(sourcePath) ?? []]));
    if (this.#folderListing.lines.length) linesBySourcePathMap.set(FOLDER_LISTING_FILE, this.#folderListing.lines);
    return linesBySourcePathMap;
  }

  #createNamePlace(abstraction) {
    const { path: source, lines } = abstraction;
    if (this.#standsForItself(abstraction)) return this.#folderListing.createPlace(ListedWord.FILE, source);
    if (!lines) return { source };
    const line = this.#findLineOfTheName(abstraction);
    return createPlaceOfTheLines(source, { from: line, to: line });
  }

  // The extract step gives the lines 1 to 1 where it read no line of a file, such as for a file that a patch renames with no hunk. A writer that reads no file, such as the conversion of a stored run, cannot tell such a file and keeps the lines.
  #standsInASourceOfNoLine({ path: filePath, lines }) {
    if (!this.#readsTheFiles) return false;
    const holdsTheFirstLineOnly = lines?.from === LINES_OF_A_REMOVED_FILE.from && lines?.to === LINES_OF_A_REMOVED_FILE.to;
    return holdsTheFirstLineOnly && this.sourcePaths.includes(filePath) && !this.#readLinesOfTheFile(filePath)?.length;
  }

  // A file that stands for itself is a file of functions, or an abstraction of the code graph that is the file and holds more than the 1 type of its name, as the way in from a code run reads it.
  #standsForItself(abstraction) {
    if (abstraction.kind === ABSTRACTION_KINDS.FILE) return true;
    const isTheFile = (this.#declarationsByIdMap.get(abstraction.id) ?? []).some(({ kind }) => kind === ABSTRACTION_KINDS.FILE);
    return isTheFile && !this.#holdsOnlyTheTypeOfItsName(abstraction);
  }

  #holdsOnlyTheTypeOfItsName({ path: filePath, name }) {
    const declared = this.#declaredInFilesByPathMap.get(filePath) ?? [];
    const [outermost, ...others] = declared.filter(inner => !declared.some(outer => outer !== inner && liesInside(inner.place, outer.place)));
    return others.length === 0 && outermost?.scale === Scale.CLASS.name && outermost.name === name;
  }

  #findLineOfTheName(abstraction) {
    const stated = this.#findStatedNameLine(abstraction);
    if (stated !== undefined) return stated;
    const fileLines = this.#readLinesOfTheFile(abstraction.path);
    const readLine = line => this.#readAsNamed(fileLines?.[line - 1] ?? "");
    return findLineOfTheName(readLine, readNameInTheSource(abstraction), this.#readDeclaredLines(abstraction, readLine));
  }

  #readAsNamed(line) {
    return this.#isOfADocumentRun ? line.replace(MARKS_OF_CODE_AND_BOLD_PATTERN, "") : line;
  }

  // A class that gives its file its name holds the lines of the whole file, so its name is searched in the lines of its declaration.
  #readDeclaredLines(abstraction, readLine) {
    const declaration = (this.#declarationsByIdMap.get(abstraction.id) ?? [])
      .find(({ scale, place }) => !abstraction.fields && scale === abstraction.scale && place?.file === abstraction.path && place.startLine !== undefined);
    return (declaration && readLinesFromTheName(declaration, readLine)) ?? abstraction.lines;
  }

  #readLinesOfTheFile(filePath) {
    if (!this.#linesByPathMap.has(filePath)) {
      this.#linesByPathMap.set(filePath, leadsOutOfItsFolder(filePath) ? null : this.#readFileLines(filePath));
    }
    return this.#linesByPathMap.get(filePath);
  }
}
