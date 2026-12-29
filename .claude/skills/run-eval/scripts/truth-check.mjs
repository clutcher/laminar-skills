#!/usr/bin/env node
// Reads the abstractions.json of a run with the facts beside it and lists what in it cannot be true.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ReviewScope, SCALES, Scale } from "../../../../plugins/laminar/skills/review/scripts/abstractions/Abstraction.mjs";
import { ReviewedAbstractionStop, SCALES_OF_A_FOLDER, ShownNames } from "../../../../plugins/laminar/skills/review/scripts/review/abstractions/ReviewedAbstractions.mjs";
import { DECLARES_METHODS_OUTSIDE_THE_TYPE } from "../../../../plugins/laminar/skills/review/scripts/review/prepare/abstractions/EnclosingIds.mjs";
import { findUntruthsBesideTheFile } from "./beside-truths.mjs";
import { readFileWithWhatIsJudged, readSourceOfTheFile } from "./judged-of-the-run.mjs";
import { findUntruthsOfTheLinks } from "./link-truths.mjs";
import { findUntruthsOfTheMarks } from "./mark-truths.mjs";
import { findUntruthsOfThePlaces } from "./place-truths.mjs";
import { createReaderOfTheCopies } from "./source-copies.mjs";
import { FOLDER_LISTING_FILE } from "../../../../plugins/laminar/skills/review/scripts/review/abstractions/FolderListing.mjs";

// A file that the review wrote before it gave enclosing ids is checked with this option, which reports no missing one.
const BEFORE_THE_LINKS_OPTION = "--before-enclosing-ids";

const USAGE = `usage: truth-check.mjs [${BEFORE_THE_LINKS_OPTION}] <abstractions.json of a run>...`;

const CHECKED_VERSION = 5;

export const Untruth = Object.freeze({
  ID_STANDS_TWO_TIMES: "an id stands 2 times",
  UNKNOWN_ENCLOSING_ID: "the enclosing id is unknown",
  ENCLOSING_IDS_GO_ROUND: "the enclosing ids go round",
  CONTEXT_TYPE_IS_A_REVIEWED_ONE: "a context type has the name of a class or a method of its file",
  CONTEXT_TYPE_HAS_THE_FILE_NAME: "a context type has the name of the file",
  ENCLOSED_IN_ANOTHER_FILE: "the enclosing abstraction stands in another file",
  OUTSIDE_THE_ENCLOSING_LINES: "stands outside the lines of what encloses it",
  UNKNOWN_JUDGED_ID: "a judged id is unknown",
  UNKNOWN_LISTED_UNDER_ID: "the id it is listed under is unknown",
  NO_ENCLOSING_ID: "only a folder, a system or a context type may lack an enclosing id",
  NOT_JUDGED: "the abstraction has no entry of judgedOrder",
  JUDGED_ID_STANDS_TWO_TIMES: "an id is judged 2 times",
  UNKNOWN_SCALE: "the scale is unknown",
  FILE_OF_FUNCTIONS_IS_NO_CLASS: "a file of functions has another scale than class",
  SECTION_WITH_A_SCALE: "a section of a document has a scale",
});

export const KnownException = Object.freeze({
  METHOD_DECLARED_OUTSIDE_THE_TYPE: "a method that its language declares outside the type",
  ENDS_ONE_LINE_AFTER_ITS_CLASS: "ends 1 line after its class",
  TYPE_BESIDE_THE_TYPE_OF_THE_FILE: "a type beside the type that gives the file its name",
  LINES_OF_A_MENTION: "lines where a type is mentioned, which are not compared",
  CLASS_WITH_NO_ENCLOSING_ID: "a class with no enclosing id",
});

export class TruthCheckStop extends Error {}

const MODE_OF_A_DOCUMENT_RUN = "DOCUMENT";

const SCALES_OF_A_NAMED_DECLARATION = new Set([Scale.CLASS, Scale.METHOD]);

// The change kind the judge inputs hold for a type that the change only mentions, such as an imported one.
const CHANGE_KIND_OF_A_MENTIONED_TYPE = "REFERENCE";

const formatLines = ({ fromLine, toLine }) => `${fromLine}-${toLine}`;

const readShownName = ({ shownName, name }) => shownName ?? name;

const stopOnAFileThatCannotBeChecked = file => {
  if (file.version !== CHECKED_VERSION) throw new TruthCheckStop(`the truth check reads version ${CHECKED_VERSION} and the file holds ${file.version ?? "no version"}`);
  const missing = ["abstractions", "judgedOrder", "sources", "decisions", "relations"].filter(key => !Array.isArray(file[key]));
  if (missing.length) throw new TruthCheckStop(`the file holds no list ${missing.join(", ")}`);
  const unplaced = file.abstractions.find(({ places }) => !places?.length);
  if (unplaced) throw new TruthCheckStop(`the abstraction ${unplaced.id} has no places, so its links cannot be checked`);
};

class TruthCheck {
  constructor(file, { isBeforeTheLinks = false }) {
    this.file = file;
    this.isBeforeTheLinks = isBeforeTheLinks;
    this.abstractionByIdMap = new Map(file.abstractions.map(abstraction => [abstraction.id, abstraction]));
    this.shownNames = new ShownNames(this.abstractionByIdMap);
    this.mentionedIds = new Set(file.judgedOrder.filter(({ changeKind }) => changeKind === CHANGE_KIND_OF_A_MENTIONED_TYPE).map(({ judgedId }) => judgedId));
    this.untruths = [];
    this.exceptions = [];
  }

  run() {
    this.checkTheIds();
    for (const abstraction of this.file.abstractions) this.checkTheAbstraction(abstraction);
    this.checkTheItems();
    this.checkThatEachAbstractionIsJudgedOnce();
    return { untruths: this.untruths, exceptions: this.exceptions };
  }

  checkTheIds() {
    const seenIds = new Set();
    for (const { id } of this.file.abstractions) {
      if (seenIds.has(id)) this.untruths.push({ kind: Untruth.ID_STANDS_TWO_TIMES, abstractionId: id, detail: "" });
      seenIds.add(id);
    }
  }

  // A section of a document stands on no rung of the ladder of scales, and every other class of a document run is one.
  checkTheScale(abstraction) {
    const { scale, isAFileOfFunctions } = abstraction;
    if (scale !== undefined && !SCALES.includes(scale)) return this.tell(Untruth.UNKNOWN_SCALE, abstraction, scale);
    if (isAFileOfFunctions && scale !== Scale.CLASS) this.tell(Untruth.FILE_OF_FUNCTIONS_IS_NO_CLASS, abstraction, scale);
    if (this.file.mode === MODE_OF_A_DOCUMENT_RUN && scale === Scale.CLASS) this.tell(Untruth.SECTION_WITH_A_SCALE, abstraction);
  }

  checkTheAbstraction(abstraction) {
    this.checkTheScale(abstraction);
    this.checkTheMissingEnclosingId(abstraction);
    if (abstraction.enclosingAbstractionId !== undefined && !this.abstractionByIdMap.has(abstraction.enclosingAbstractionId)) {
      return this.tell(Untruth.UNKNOWN_ENCLOSING_ID, abstraction, abstraction.enclosingAbstractionId);
    }
    if (this.goesRound(abstraction)) return this.tell(Untruth.ENCLOSING_IDS_GO_ROUND, abstraction);
    if (abstraction.reviewScope === ReviewScope.CONTEXT_ONLY) return this.checkTheContextType(abstraction);
    return this.checkTheEnclosingPlace(abstraction);
  }

  // A class may still lack an enclosing id, so each such class is listed and counted and no untruth.
  checkTheMissingEnclosingId(abstraction) {
    const { scale, reviewScope, enclosingAbstractionId } = abstraction;
    if (this.isBeforeTheLinks || enclosingAbstractionId !== undefined || reviewScope === ReviewScope.CONTEXT_ONLY || SCALES_OF_A_FOLDER.has(scale)) return;
    // A thing with no scale, such as a section of a document, stands on no rung of the ladder, so it is counted with the classes.
    if (scale === Scale.CLASS || scale === undefined) return this.except(KnownException.CLASS_WITH_NO_ENCLOSING_ID, abstraction, formatLines(abstraction.places[0]));
    return this.tell(Untruth.NO_ENCLOSING_ID, abstraction);
  }

  goesRound(abstraction) {
    const seenIds = new Set([abstraction.id]);
    for (let at = this.findEnclosing(abstraction); at; at = this.findEnclosing(at)) {
      if (seenIds.has(at.id)) return true;
      seenIds.add(at.id);
    }
    return false;
  }

  findEnclosing({ enclosingAbstractionId }) {
    return this.abstractionByIdMap.get(enclosingAbstractionId);
  }

  checkTheContextType(contextType) {
    // A context abstraction of a file or a folder is placed in the listing of the folders, and its own checks stand with the links.
    if (contextType.namePlace?.source === FOLDER_LISTING_FILE || SCALES_OF_A_FOLDER.has(contextType.scale)) return this.checkTheEnclosingPlace(contextType);
    // A call and a step are context too, and may have the name of the method they call.
    if (contextType.scale !== Scale.CLASS) return;
    const [place] = contextType.places;
    // A constructor has the name of the type that encloses it, also where another declaration of that type encloses it.
    const sameNamed = this.file.abstractions.filter(other => other.reviewScope !== ReviewScope.CONTEXT_ONLY && this.findEnclosing(other)?.name !== contextType.name
      && other.places[0].source === place.source && SCALES_OF_A_NAMED_DECLARATION.has(other.scale) && other.name === contextType.name);
    const isAnotherType = place.fromLine !== undefined && sameNamed.every(other => other.scale === Scale.CLASS && formatLines(other.places[0]) !== formatLines(place));
    if (sameNamed.length && !isAnotherType) this.tell(Untruth.CONTEXT_TYPE_IS_A_REVIEWED_ONE, contextType, sameNamed.map(other => `${other.scale} ${formatLines(other.places[0])}`).join());
    if (place.fromLine === undefined && path.parse(place.source).name === contextType.name) this.tell(Untruth.CONTEXT_TYPE_HAS_THE_FILE_NAME, contextType);
  }

  checkTheEnclosingPlace(abstraction) {
    const enclosing = this.findEnclosing(abstraction);
    if (!enclosing) return;

    const [place] = abstraction.places;
    const [outer] = enclosing.places;
    // The lines of a folder are its line in the listing, so a folder is held against the paths.
    if (SCALES_OF_A_FOLDER.has(enclosing.scale)) return;
    if (readSourceOfTheFile(enclosing) !== readSourceOfTheFile(abstraction)) {
      this.tell(Untruth.ENCLOSED_IN_ANOTHER_FILE, abstraction, outer.source);
      return;
    }
    // Of a file in the listing and of a type that is only context, the lines are those of its name.
    if (outer.source === FOLDER_LISTING_FILE || this.isKnownByItsNameLine(enclosing)) return;
    if (this.standsBesideTheTypeOfTheFile(abstraction, enclosing)) this.except(KnownException.TYPE_BESIDE_THE_TYPE_OF_THE_FILE, abstraction, `${formatLines(place)} in ${enclosing.name} ${formatLines(outer)}`);
    this.checkTheLines(abstraction, enclosing);
  }

  isKnownByItsNameLine({ reviewScope, places: [{ fromLine, toLine }] }) {
    return reviewScope === ReviewScope.CONTEXT_ONLY && (toLine ?? fromLine) === fromLine;
  }

  // An abstraction with the lines of the whole file stands for the file and for the type that gives it its name, so a type beside that type is in the file and not in the type.
  standsBesideTheTypeOfTheFile(abstraction, enclosing) {
    if (abstraction.scale !== Scale.CLASS || enclosing.scale !== Scale.CLASS || enclosing.isAFileOfFunctions) return false;
    const givesTheFileItsName = enclosing.name === path.parse(enclosing.places[0].source).name;
    return givesTheFileItsName && !this.readNameWithTheLink(abstraction).startsWith(`${this.readNameWithTheLink(enclosing)}.`);
  }

  // The file holds a shown name only where the link does not give it, and links that go round give none.
  readNameWithTheLink(abstraction) {
    try {
      return this.shownNames.read(abstraction);
    } catch (error) {
      if (!(error instanceof ReviewedAbstractionStop)) throw error;
      return readShownName(abstraction);
    }
  }

  checkTheLines(abstraction, enclosing) {
    const [place] = abstraction.places;
    const [outer] = enclosing.places;
    if (place.fromLine === undefined || outer.fromLine === undefined) return;
    const detail = `${formatLines(place)} in ${enclosing.name} ${formatLines(outer)}`;
    if (this.mentionedIds.has(abstraction.id) || this.mentionedIds.has(enclosing.id)) return this.except(KnownException.LINES_OF_A_MENTION, abstraction, detail);
    if (outer.fromLine <= place.fromLine && place.toLine <= outer.toLine) return;

    if (abstraction.scale === Scale.METHOD && DECLARES_METHODS_OUTSIDE_THE_TYPE.test(place.source)) return this.except(KnownException.METHOD_DECLARED_OUTSIDE_THE_TYPE, abstraction, detail);
    if (outer.fromLine <= place.fromLine && place.fromLine <= outer.toLine && place.toLine === outer.toLine + 1) return this.except(KnownException.ENDS_ONE_LINE_AFTER_ITS_CLASS, abstraction, detail);
    return this.tell(Untruth.OUTSIDE_THE_ENCLOSING_LINES, abstraction, detail);
  }

  checkThatEachAbstractionIsJudgedOnce() {
    const judgedIds = new Set();
    for (const { judgedId } of this.file.judgedOrder) {
      if (judgedIds.has(judgedId)) this.untruths.push({ kind: Untruth.JUDGED_ID_STANDS_TWO_TIMES, abstractionId: judgedId, detail: "" });
      judgedIds.add(judgedId);
    }
    const unjudged = this.file.abstractions.filter(({ id, reviewScope }) => reviewScope !== ReviewScope.CONTEXT_ONLY && !judgedIds.has(id));
    for (const abstraction of unjudged) this.tell(Untruth.NOT_JUDGED, abstraction);
  }

  checkTheItems() {
    for (const { judgedId, listedUnderAbstractionId } of this.file.judgedOrder) {
      if (!this.abstractionByIdMap.has(judgedId)) this.untruths.push({ kind: Untruth.UNKNOWN_JUDGED_ID, abstractionId: judgedId, detail: "" });
      if (listedUnderAbstractionId !== undefined && listedUnderAbstractionId !== null && !this.abstractionByIdMap.has(listedUnderAbstractionId)) this.untruths.push({ kind: Untruth.UNKNOWN_LISTED_UNDER_ID, abstractionId: judgedId, detail: listedUnderAbstractionId });
    }
  }

  tell(kind, abstraction, detail = "") {
    this.untruths.push({ kind, abstractionId: abstraction.id, detail: `${readShownName(abstraction)} ${detail}`.trim() });
  }

  except(kind, abstraction, detail) {
    this.exceptions.push({ kind, abstractionId: abstraction.id, detail: `${readShownName(abstraction)} ${detail}` });
  }
}

// beside holds the shape model and the code graph of the run folder, where it has them.
export function findUntruths(file, { readCopy = () => null, isBeforeTheLinks = false, beside = {} } = {}) {
  stopOnAFileThatCannotBeChecked(file);
  const links = new TruthCheck(file, { isBeforeTheLinks }).run();
  const places = findUntruthsOfThePlaces(file, readCopy);
  const marks = findUntruthsOfTheMarks(file, readCopy, { isComparedWithTheRun: Boolean(beside.shapeModel || beside.codeGraph) });
  const found = [links, findUntruthsOfTheLinks(file), places, marks];
  return { untruths: [...found.flatMap(({ untruths }) => untruths), ...findUntruthsBesideTheFile(file, beside)], exceptions: found.flatMap(({ exceptions }) => exceptions) };
}

const holdsNoCopies = (content, readCopy) => content.sources.length > 0 && content.sources.every(({ path: sourcePath }) => readCopy(sourcePath) === null);

const formatFound = (file, { kind, abstractionId, detail }) => `${file}: ${kind}: ${abstractionId} ${detail}`.trimEnd();

const stopWithUsage = message => {
  console.error(message);
  process.exit(2);
};

// A shape run holds its model at the top of its folder or with the inputs of the run.
const FILES_BESIDE_BY_KEY_MAP = new Map([["shapeModel", ["shape-model.json", "input/shape-model.json"]], ["codeGraph", ["code-graph.json"]]]);

const readWhatStandsBeside = file => Object.fromEntries([...FILES_BESIDE_BY_KEY_MAP].flatMap(([key, names]) => {
  const found = names.map(name => path.join(path.dirname(file), name)).find(candidate => fs.existsSync(candidate));
  return found ? [[key, JSON.parse(fs.readFileSync(found, "utf8"))]] : [];
}));

function findUntruthsOfTheFile(file, isBeforeTheLinks) {
  try {
    const content = readFileWithWhatIsJudged(file);
    const readCopy = createReaderOfTheCopies(file, content);
    const found = findUntruths(content, { readCopy, isBeforeTheLinks, beside: readWhatStandsBeside(file) });
    const uncountedSources = content.sources.filter(({ lineCount }) => lineCount === undefined).length;
    return { ...found, isWithNoCopies: holdsNoCopies(content, readCopy), uncountedSources };
  } catch (error) {
    return stopWithUsage(`${file}: ${error.message}`);
  }
}

function runTruthCheck(given) {
  const files = given.filter(argument => argument !== BEFORE_THE_LINKS_OPTION);
  if (!files.length) stopWithUsage(USAGE);
  const isBeforeTheLinks = files.length < given.length;
  const checked = files.map(file => ({ file, ...findUntruthsOfTheFile(file, isBeforeTheLinks) }));
  for (const { file, untruths, exceptions, isWithNoCopies, uncountedSources } of checked) {
    if (uncountedSources) console.log(`${file}: ${uncountedSources} source(s) with no line count, so their lines are not checked`);
    if (isWithNoCopies) console.log(`${file}: no copy of a source was found beside the file, so no line of a source is checked`);
    for (const exception of exceptions) console.log(`known exception, ${formatFound(file, exception)}`);
    for (const untruth of untruths) console.log(formatFound(file, untruth));
  }
  const count = key => checked.reduce((total, result) => total + result[key].length, 0);
  const classesWithNoEnclosingId = checked.flatMap(({ exceptions }) => exceptions).filter(({ kind }) => kind === KnownException.CLASS_WITH_NO_ENCLOSING_ID).length;
  console.log(`truth check: ${files.length} file(s), ${count("untruths")} untruth(s), ${count("exceptions")} known exception(s), of them ${classesWithNoEnclosingId} class(es) with no enclosing id`);
  process.exit(count("untruths") ? 1 : 0);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) runTruthCheck(process.argv.slice(2));
