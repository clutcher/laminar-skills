import { BoundaryRank, isAMethodWithNoBody, isGivenAsContext, ReviewScope, Scale } from "../../abstractions/Abstraction.mjs";
import { ChangeKind, ChangeLimit } from "../../abstractions/AbstractionChange.mjs";
import { CHANGE_MODES } from "../../code/index.mjs";
import { SLICE } from "../../enrichments/declarations/Slice.mjs";
import { findEnclosingName, formatShownName } from "../abstractions/ShownNames.mjs";
import { TOP_FOLDER } from "../abstractions/TopFolder.mjs";
import { createShownSection } from "./messages/SliceSections.mjs";

const NAME_SEPARATOR = ", ";

export const ChangeWord = Object.freeze({
  CREATED: "CREATED",
  BOUNDARY_CHANGED: "BOUNDARY_CHANGED",
  INTERNALS_CHANGED: "INTERNALS_CHANGED",
  MOVED: "MOVED",
  RENAMED: "RENAMED",
  REMOVED: "REMOVED",
  REFERENCE: "REFERENCE",
});

const CHANGE_WORD_BY_KIND_MAP = new Map([
  [ChangeKind.CREATED, ChangeWord.CREATED],
  [ChangeKind.BOUNDARY_MODIFIED, ChangeWord.BOUNDARY_CHANGED],
  [ChangeKind.INTERNALS_MODIFIED, ChangeWord.INTERNALS_CHANGED],
  [ChangeKind.MODIFIED, ChangeWord.INTERNALS_CHANGED],
  [ChangeKind.UNCHANGED, ChangeWord.INTERNALS_CHANGED],
  [ChangeKind.MOVED, ChangeWord.MOVED],
  [ChangeKind.RENAMED, ChangeWord.RENAMED],
  [ChangeKind.REMOVED, ChangeWord.REMOVED],
]);

// A run that names whole files holds no change, and the judges read every line of a file as new.
const CHANGE_WORD_BY_SCALE_WITH_NO_CHANGE_MAP = new Map([
  [Scale.MODULE, ChangeWord.BOUNDARY_CHANGED],
  [Scale.SYSTEM, ChangeWord.INTERNALS_CHANGED],
]);

const RANK_WORD_BY_RANK_MAP = new Map(Object.entries(BoundaryRank).map(([word, rank]) => [rank, word]));

const CHANGE_WORDS_OF_A_CHANGED_BOUNDARY = Object.freeze([ChangeWord.CREATED, ChangeWord.BOUNDARY_CHANGED]);

const CHANGE_WORDS_OF_CHANGED_CODE = Object.freeze([...CHANGE_WORDS_OF_A_CHANGED_BOUNDARY, ChangeWord.INTERNALS_CHANGED]);

const OWN_LINES = "ownLines";

const SCALES_OF_A_FOLDER = Object.freeze([Scale.MODULE, Scale.SYSTEM]);

function readChangeWord(change, abstraction, { mode }) {
  if (change === undefined && isGivenAsContext(abstraction)) return ChangeWord.INTERNALS_CHANGED;
  // A document is new as a whole, also the folder that holds it.
  if (change === undefined && mode === CHANGE_MODES.DOCUMENT) return ChangeWord.CREATED;
  if (change === undefined) return CHANGE_WORD_BY_SCALE_WITH_NO_CHANGE_MAP.get(abstraction.scale) ?? ChangeWord.CREATED;
  if (change.isReferencedByTheChange || change.limitedTo?.includes(ChangeLimit.COMMENTS)) return ChangeWord.REFERENCE;
  return CHANGE_WORD_BY_KIND_MAP.get(change.kind);
}

// 1 abstraction, or the fields of 1 group, as a judge is asked about it.
export class JudgedAbstraction {
  #abstractions;
  #first;
  #change;
  #given;

  constructor(target, given) {
    this.target = target;
    this.#given = given;
    this.#abstractions = given.abstractionsFile.listAbstractionsAndDecisionsOfTheIds(target.ids);
    this.#first = this.#abstractions[0];
    this.#change = given.abstractionsFile.findChange(this.#first.id);
  }

  get id() {
    return this.#first.id;
  }

  get name() {
    return this.#abstractions.map(({ name }) => name).join(NAME_SEPARATOR);
  }

  get shownName() {
    if (this.#abstractions.length === 1 && this.#first.shownName !== undefined) return this.#first.shownName;
    return formatShownName(this.#first.scale, this.name, this.enclosingName);
  }

  get enclosingName() {
    return findEnclosingName(this.#first, this.#given.abstractionsFile);
  }

  // A section of a document and a namespace have no scale.
  get scale() {
    return this.#first.scale;
  }

  // The word that a filter and the screen take for the scale. What has no scale is read as a class.
  get scaleWord() {
    return this.scale === Scale.SYSTEM ? "APPLICATION" : (this.scale ?? Scale.CLASS).toUpperCase();
  }

  get isAClass() {
    return this.scaleWord === "CLASS";
  }

  // The fields that 1 statement or 1 head declares are judged together, also where the group has 1 field.
  get isAGroupOfFields() {
    return this.#given.runFacts.fieldGroups?.some(({ ids }) => ids.includes(this.id)) === true;
  }

  get isAFolder() {
    return SCALES_OF_A_FOLDER.includes(this.scale);
  }

  get isADocumentSection() {
    return this.scale === undefined && this.#given.runFacts.mode === CHANGE_MODES.DOCUMENT;
  }

  get isAFileOfFunctions() {
    return this.#first.isAFileOfFunctions === true;
  }

  get path() {
    const [place] = this.#first.places;
    if (!this.isAFolder) return place.source;
    return place.heading === TOP_FOLDER ? "" : place.heading;
  }

  get place() {
    return this.#first.places[0];
  }

  get changeWord() {
    return readChangeWord(this.#change, this.#first, this.#given.runFacts);
  }

  get isChangedInItsCode() {
    return CHANGE_WORDS_OF_CHANGED_CODE.includes(this.changeWord);
  }

  get isChangedAtItsBoundary() {
    return CHANGE_WORDS_OF_A_CHANGED_BOUNDARY.includes(this.changeWord);
  }

  get isRemoved() {
    return this.changeWord === ChangeWord.REMOVED;
  }

  isLimitedTo(limit) {
    return this.#change?.limitedTo?.includes(limit) === true;
  }

  // A document states no role in an application, so its sections have a rank word of their own.
  get rankWord() {
    const rankWord = RANK_WORD_BY_RANK_MAP.get(this.#first.applicationRole?.boundaryRank);
    return rankWord ?? (this.#given.runFacts.mode === CHANGE_MODES.DOCUMENT ? "INTERNAL" : "UNKNOWN");
  }

  get testRole() {
    return this.#first.applicationRole?.testRole;
  }

  get isTest() {
    return this.testRole !== undefined;
  }

  get lacksATestRunner() {
    return this.#first.lacksATestRunner === true;
  }

  get outerTypeNameThatACallerLeavesOut() {
    return this.#first.naming?.leftOutOuterTypeName;
  }

  get isJudgedWhole() {
    return this.#first.reviewScope === ReviewScope.WHOLE;
  }

  get isGivenAsContext() {
    return isGivenAsContext(this.#first);
  }

  get isAMethodWithNoBody() {
    return isAMethodWithNoBody(this.#first);
  }

  get body() {
    return this.#first.body ?? {};
  }

  findEnrichment(declaration) {
    return this.#given.enrichments.findEnrichment(declaration, this.target);
  }

  listItems(declaration, role) {
    return this.findEnrichment(declaration)?.items.listByRole(role) ?? [];
  }

  holdsAnItem(declaration, role) {
    return this.listItems(declaration, role).length > 0;
  }

  listSections() {
    return this.listItems(SLICE, "section").map(createShownSection);
  }

  // The lines of the own file that a section shows, each with its number.
  listLinesOfTheSection(sectionName) {
    return this.listSections()
      .filter(({ name }) => name === sectionName)
      .flatMap(({ lines }) => lines)
      .filter(({ place }) => place?.source === this.path)
      .map(({ place, text }) => ({ line: place.fromLine, text }));
  }

  listOwnLines() {
    return this.listLinesOfTheSection(OWN_LINES);
  }
}
