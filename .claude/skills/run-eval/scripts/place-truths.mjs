// What a place of the abstractions.json of a run says about a source: that it is one of the file, that its lines are lines of it and that the name of the abstraction stands where its namePlace points.
import { MARKS_OF_CODE_AND_BOLD_PATTERN } from "../../../../plugins/laminar/skills/review/scripts/abstractions/NameMarks.mjs";
import { ReviewScope, Scale } from "../../../../plugins/laminar/skills/review/scripts/abstractions/Abstraction.mjs";
import { buildWholeWordPattern, CHANGE_KINDS, CHANGE_MODES } from "../../../../plugins/laminar/skills/review/scripts/code/index.mjs";
import { SCALES_OF_A_FOLDER } from "../../../../plugins/laminar/skills/review/scripts/review/abstractions/ReviewedAbstractions.mjs";
import { readSourceOfTheFile } from "./judged-of-the-run.mjs";
import { FOLDER_LISTING_FILE, FolderListing, ListedWord } from "../../../../plugins/laminar/skills/review/scripts/review/abstractions/FolderListing.mjs";
import { isAHeadOfANamespace } from "../../../../plugins/laminar/skills/review/scripts/review/prepare/abstractions/statements/GraphDeclarations.mjs";

// The check sees no fault that leaves each name in its line: lines of a thing cut or moved around the name, a later line of the thing that uses the name, another line of a copy, a further place in a listed source, a class moved to another listed file that holds its name, or a scale of another rung that is a rung.
export const PlaceUntruth = Object.freeze({
  NO_PLACE_OF_THE_NAME: "the abstraction has no place of its name",
  SOURCE_LISTED_TWO_TIMES: "a source is listed 2 times",
  SOURCE_IN_NO_PLACE: "no place names a source",
  PLACE_WITH_NO_LINE: "a place names no line of a source that holds lines",
  NAME_PLACE_OF_MORE_LINES: "the place of the name has more than 1 line",
  PLACE_IN_NO_SOURCE: "a place names a source the file does not list",
  LINES_WITH_NO_START: "a place has a last line and no first line",
  LINES_PAST_THE_SOURCE: "a place has lines past the end of its source",
  FOLDER_NOT_IN_THE_LISTING: "a folder is not placed in the listing of the folders",
  LISTING_LINE_SAYS_OTHER: "the line of the listing says another thing",
  NAME_IN_ANOTHER_SOURCE: "the name is placed in another source than the abstraction",
  NAME_OUTSIDE_THE_PLACE: "the name is placed outside the lines of the abstraction",
  NAME_NOT_IN_ITS_LINE: "the name stands in the abstraction and not in the line its place names",
  NAME_INSIDE_A_LONGER_WORD: "the line of the name holds it inside a longer word, and another line as a whole word",
  NO_SCALE_AND_NO_NAMESPACE: "a thing of code with no scale is no namespace",
  NAMESPACE_WITH_A_SCALE: "a namespace has a scale",
  FILE_OF_FUNCTIONS_OUTSIDE_THE_LISTING: "a file of functions is not placed in the listing",
  LISTED_FILE_WITH_NO_MARK: "a file that stands for itself has no mark and declares nothing of its name",
  LISTING_HOLDS_OTHER_LINES: "the listing does not hold 1 line for each folder and file of the run, in their order",
  SOURCE_WITH_NO_COPY: "a source has no copy beside the other sources",
  SOURCE_OF_ANOTHER_LENGTH: "the copy of a source has another count of lines",
});

export const PlaceException = Object.freeze({
  LINES_PAST_THE_KNOWN_TEXT: "lines past the text that a patch holds",
  NAME_ON_THE_LINE_ABOVE: "a name on the line above the abstraction",
  NAME_IN_NO_LINE: "a name that no line of the abstraction holds as written",
  TYPE_WITH_NO_KNOWN_LINES: "a type with no known lines in a patch",
});

// A field group is named by its fields, and the first of them stands on its first line.
const readNameInTheSource = name => name.split(", ")[0];

const readNumberOfLines = ({ fromLine, toLine = fromLine }) => ({ from: fromLine, to: toLine });

const listReadingsOfTheLine = line => [line ?? "", (line ?? "").replace(MARKS_OF_CODE_AND_BOLD_PATTERN, "")];

const holdsTheName = (line, name) => listReadingsOfTheLine(line).some(reading => reading.includes(name));

const holdsTheNameAsAWord = (line, name) => listReadingsOfTheLine(line).some(reading => buildWholeWordPattern(name).test(reading));

// A step of a method stands on no rung of the ladder of scales, and is never judged.
const isAStep = ({ scale, reviewScope }) => scale === undefined && reviewScope === ReviewScope.CONTEXT_ONLY;

class PlaceCheck {
  constructor(file, readCopy) {
    this.file = file;
    this.readCopy = readCopy;
    this.lineCountBySourcePathMap = new Map((file.sources ?? []).map(source => [source.path, source.lineCount]));
    this.removedIds = new Set(file.judgedOrder.filter(({ changeKind }) => changeKind === CHANGE_KINDS.REMOVED).map(({ judgedId }) => judgedId));
    this.copyBySourcePathMap = new Map([...this.lineCountBySourcePathMap.keys()].map(sourcePath => [sourcePath, readCopy(sourcePath)]));
    this.untruths = [];
    this.exceptions = [];
  }

  run() {
    this.checkTheSources();
    this.checkTheCopies();
    this.checkTheListing();
    for (const abstraction of this.file.abstractions) this.checkTheAbstraction(abstraction);
    return { untruths: this.untruths, exceptions: this.exceptions };
  }

  checkTheSources() {
    const listedPaths = (this.file.sources ?? []).map(source => source.path);
    const namedPaths = new Set(this.file.abstractions.flatMap(({ namePlace, places }) => [namePlace, ...places]).map(place => place?.source));
    for (const named of [...this.file.abstractions.map(readSourceOfTheFile), ...(this.file.sourcesOfTheEnrichments ?? [])]) namedPaths.add(named);
    for (const [index, sourcePath] of listedPaths.entries()) {
      if (listedPaths.indexOf(sourcePath) !== index) this.tellOfTheSource(PlaceUntruth.SOURCE_LISTED_TWO_TIMES, sourcePath);
      // The listing names every folder and file, also where no place of the run stands in it.
      else if (sourcePath !== FOLDER_LISTING_FILE && !namedPaths.has(sourcePath)) this.tellOfTheSource(PlaceUntruth.SOURCE_IN_NO_PLACE, sourcePath);
    }
  }

  // The listing is made again from the places of the file, so a line too many, too few or out of its order differs. A method outside the change that an enrichment names stands in no line of it.
  checkTheListing() {
    const listing = this.copyBySourcePathMap.get(FOLDER_LISTING_FILE);
    if (!listing) return;
    const isFolder = abstraction => SCALES_OF_A_FOLDER.has(abstraction.scale);
    const isARemovedFile = ({ id, places: [place] }) => this.removedIds.has(id) && place.fromLine === undefined;
    const folderPaths = this.file.abstractions.filter(isFolder).map(({ places: [place] }) => place.heading);
    const filePaths = this.file.abstractions.filter(abstraction => !isFolder(abstraction) && !isARemovedFile(abstraction)).map(readSourceOfTheFile);
    const linesOutsideTheChange = new Set(this.file.abstractions.filter(({ reviewScope }) => reviewScope === ReviewScope.CONTEXT_ONLY).map(context => `${ListedWord.FILE} ${readSourceOfTheFile(context)}`).filter(line => !listing.includes(line)));
    const expectedLines = new FolderListing(folderPaths, filePaths).lines.filter(line => !linesOutsideTheChange.has(line));
    if (listing.join("\n") !== expectedLines.join("\n")) this.tellOfTheSource(PlaceUntruth.LISTING_HOLDS_OTHER_LINES, FOLDER_LISTING_FILE);
  }

  // Where no copy stands at all, no line is read, which the script says.
  checkTheCopies() {
    if ([...this.copyBySourcePathMap.values()].every(copy => copy === null)) return;
    for (const [sourcePath, copy] of this.copyBySourcePathMap) {
      if (copy === null) this.tellOfTheSource(PlaceUntruth.SOURCE_WITH_NO_COPY, sourcePath);
      else if (this.isOfAnotherLength(sourcePath, copy)) this.tellOfTheSource(PlaceUntruth.SOURCE_OF_ANOTHER_LENGTH, `${sourcePath} ${copy.length}`);
    }
  }

  isOfAnotherLength(sourcePath, copy) {
    const lineCount = this.lineCountBySourcePathMap.get(sourcePath);
    // An empty file is 1 empty line, and its copy has no character for it.
    const copiedLineCount = copy.length === 0 && lineCount === 1 ? 1 : copy.length;
    return lineCount !== undefined && copiedLineCount !== lineCount;
  }

  checkTheAbstraction(abstraction) {
    const { namePlace, places } = abstraction;
    if (!namePlace) return this.tell(PlaceUntruth.NO_PLACE_OF_THE_NAME, abstraction);
    for (const place of [namePlace, ...places]) this.checkThePlace(abstraction, place);
    // A step has no name but its text, which may stand on more lines.
    if (!isAStep(abstraction) && (namePlace.toLine ?? namePlace.fromLine) !== namePlace.fromLine) this.tell(PlaceUntruth.NAME_PLACE_OF_MORE_LINES, abstraction, namePlace.source);
    if (SCALES_OF_A_FOLDER.has(abstraction.scale)) return this.checkTheFolder(abstraction);
    this.checkTheMarkOfAFile(abstraction);
    if (namePlace.source === FOLDER_LISTING_FILE) return this.checkTheListedLine(abstraction, ListedWord.FILE, readSourceOfTheFile(abstraction));
    return this.checkTheNameInTheSource(abstraction);
  }

  checkThePlace(abstraction, place) {
    const { source, fromLine, toLine } = place;
    if (toLine !== undefined && fromLine === undefined) return this.tell(PlaceUntruth.LINES_WITH_NO_START, abstraction, source);
    const lineCount = this.lineCountBySourcePathMap.get(source);
    // The file that a change removes is no source.
    if (!this.lineCountBySourcePathMap.has(source)) return this.removedIds.has(abstraction.id) && fromLine === undefined ? undefined : this.tell(PlaceUntruth.PLACE_IN_NO_SOURCE, abstraction, source);
    // A stored run whose files the conversion could not read gives no count of their lines.
    if (lineCount === undefined) return undefined;
    if (fromLine === undefined) {
      // The place of the name says the same as the place of the type, so the type is listed once.
      if (this.isATypeThatAPatchOnlySpeaksOf(abstraction)) return place === abstraction.namePlace ? undefined : this.except(PlaceException.TYPE_WITH_NO_KNOWN_LINES, abstraction, source);
      // The place of the name of a file that stands for itself is in the listing, so only its own source can hold no line.
      return lineCount === 0 || this.removedIds.has(abstraction.id) || abstraction.reviewScope === ReviewScope.CONTEXT_ONLY ? undefined : this.tell(PlaceUntruth.PLACE_WITH_NO_LINE, abstraction, source);
    }
    if ((toLine ?? fromLine) <= lineCount) return undefined;
    if (this.file.mode === CHANGE_MODES.PATCH) return this.except(PlaceException.LINES_PAST_THE_KNOWN_TEXT, abstraction, `${source} ${toLine ?? fromLine} of ${lineCount}`);
    return this.tell(PlaceUntruth.LINES_PAST_THE_SOURCE, abstraction, `${source} ${toLine ?? fromLine} of ${lineCount}`);
  }

  isATypeThatAPatchOnlySpeaksOf({ scale }) {
    return this.file.mode === CHANGE_MODES.PATCH && scale === Scale.CLASS;
  }

  checkTheMarkOfAFile(abstraction) {
    const { isAFileOfFunctions, namePlace, places: [place] } = abstraction;
    const isListed = namePlace.source === FOLDER_LISTING_FILE;
    if (isAFileOfFunctions) return isListed ? undefined : this.tell(PlaceUntruth.FILE_OF_FUNCTIONS_OUTSIDE_THE_LISTING, abstraction, namePlace.source);
    // A file that stands as context declares the types beside which it stands.
    if (abstraction.reviewScope === ReviewScope.CONTEXT_ONLY) return undefined;
    const copy = this.copyBySourcePathMap.get(place.source);
    const name = readNameInTheSource(abstraction.name);
    if (isListed && copy?.length && !copy.some(line => holdsTheNameAsAWord(line, name))) this.tell(PlaceUntruth.LISTED_FILE_WITH_NO_MARK, abstraction, place.source);
    return undefined;
  }

  // The extract step lists a namespace as a class, and the file gives it no scale.
  checkTheScaleOfTheNameLine(abstraction, line) {
    if (this.file.mode === CHANGE_MODES.DOCUMENT || line === undefined) return;
    const isANamespace = isAHeadOfANamespace(line);
    if (abstraction.scale === undefined && !isANamespace) this.tell(PlaceUntruth.NO_SCALE_AND_NO_NAMESPACE, abstraction, line.trim());
    if (abstraction.scale === Scale.CLASS && isANamespace) this.tell(PlaceUntruth.NAMESPACE_WITH_A_SCALE, abstraction, line.trim());
  }

  checkTheFolder(abstraction) {
    const { namePlace, places } = abstraction;
    if (namePlace.source !== FOLDER_LISTING_FILE || JSON.stringify(places) !== JSON.stringify([namePlace])) return this.tell(PlaceUntruth.FOLDER_NOT_IN_THE_LISTING, abstraction, namePlace.source);
    return this.checkTheListedLine(abstraction, ListedWord.FOLDER, namePlace.heading);
  }

  checkTheListedLine(abstraction, word, listedPath) {
    const { heading, fromLine } = abstraction.namePlace;
    if (heading !== listedPath) return this.tell(PlaceUntruth.LISTING_LINE_SAYS_OTHER, abstraction, `${word} ${heading}`);
    const listing = this.copyBySourcePathMap.get(FOLDER_LISTING_FILE);
    if (listing && listing[fromLine - 1] !== `${word} ${listedPath}`) this.tell(PlaceUntruth.LISTING_LINE_SAYS_OTHER, abstraction, `${listing[fromLine - 1]}`);
    return undefined;
  }

  checkTheNameInTheSource(abstraction) {
    const { namePlace, places: [place] } = abstraction;
    if (namePlace.source !== place.source) return this.tell(PlaceUntruth.NAME_IN_ANOTHER_SOURCE, abstraction, namePlace.source);
    if (namePlace.fromLine === undefined || place.fromLine === undefined) return undefined;
    const { from, to } = readNumberOfLines(place);
    if (namePlace.fromLine === from - 1 && abstraction.scale === Scale.METHOD) return this.except(PlaceException.NAME_ON_THE_LINE_ABOVE, abstraction, `${place.source} ${from}`);
    if (namePlace.fromLine < from || namePlace.fromLine > to) return this.tell(PlaceUntruth.NAME_OUTSIDE_THE_PLACE, abstraction, `${namePlace.fromLine} outside ${from}-${to}`);
    return this.checkTheNameLine(abstraction);
  }

  checkTheNameLine(abstraction) {
    const { namePlace, places: [place] } = abstraction;
    const copy = this.copyBySourcePathMap.get(place.source);
    // A step that is a chain of calls has the name of 1 call and the place of the whole chain.
    if (!copy || isAStep(abstraction)) return undefined;
    const name = readNameInTheSource(abstraction.name);
    const nameLine = copy[namePlace.fromLine - 1];
    this.checkTheScaleOfTheNameLine(abstraction, nameLine);
    const { from, to } = readNumberOfLines(place);
    const linesOfTheThing = copy.slice(from - 1, to);
    if (holdsTheNameAsAWord(nameLine, name)) return undefined;
    if (holdsTheName(nameLine, name)) {
      return linesOfTheThing.some(line => holdsTheNameAsAWord(line, name)) ? this.tell(PlaceUntruth.NAME_INSIDE_A_LONGER_WORD, abstraction, `${place.source} ${namePlace.fromLine}`) : undefined;
    }
    if (linesOfTheThing.some(line => holdsTheName(line, name))) return this.tell(PlaceUntruth.NAME_NOT_IN_ITS_LINE, abstraction, `${place.source} ${namePlace.fromLine}`);
    return this.except(PlaceException.NAME_IN_NO_LINE, abstraction, `${place.source} ${namePlace.fromLine}`);
  }

  tellOfTheSource(kind, detail) {
    this.untruths.push({ kind, abstractionId: "", detail });
  }

  tell(kind, abstraction, detail = "") {
    this.untruths.push({ kind, abstractionId: abstraction.id, detail: `${abstraction.name} ${detail}`.trim() });
  }

  except(kind, abstraction, detail) {
    this.exceptions.push({ kind, abstractionId: abstraction.id, detail: `${abstraction.name} ${detail}` });
  }
}

// readCopy gives the lines of the copy of a source beside the file, or null where the run folder holds none.
export const findUntruthsOfThePlaces = (file, readCopy) => new PlaceCheck(file, readCopy).run();
