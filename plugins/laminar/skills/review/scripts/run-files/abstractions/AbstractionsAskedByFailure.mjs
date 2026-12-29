import { ChangeLimit, isARemoval } from "../../abstractions/AbstractionChange.mjs";
import { ReviewScope, Scale } from "../../abstractions/Abstraction.mjs";
import { AbstractionsCheck } from "../../document/extract/AbstractionsCheck.mjs";
import { AbstractionsFile } from "../../abstractions/file/AbstractionsFile.mjs";
import { CodeRunCoverageReport } from "../../document/extract/CoverageReport.mjs";
import { createPartId } from "../../document/extract/StatedParts.mjs";
import { FOLDER_LISTING_FILE, ListedWord } from "../../review/abstractions/FolderListing.mjs";

const SkipReason = Object.freeze({
  TEST_CODE: "it is test code",
  REMOVED: "the change removes it",
});

const FORM_OF_A_DECISION = "deciding line";

const isOnlyMentioned = change => change?.isReferencedByTheChange === true || (change?.limitedTo?.includes(ChangeLimit.COMMENTS) ?? false);

const withoutTheEnclosing = ({ enclosingAbstractionId, ...abstraction }) => abstraction;

function findSkipReason(abstraction, change) {
  if (abstraction.applicationRole?.testRole !== undefined) return SkipReason.TEST_CODE;
  return isARemoval(change) ? SkipReason.REMOVED : undefined;
}

function chooseTheAsked(abstractionsFile) {
  const changeByIdMap = new Map(abstractionsFile.changes.map(change => [change.abstractionId, change]));
  const skipReasonByIdMap = new Map(abstractionsFile.abstractions.map(abstraction => [abstraction.id, findSkipReason(abstraction, changeByIdMap.get(abstraction.id))]).filter(([, reason]) => reason !== undefined));
  const isGiven = id => !skipReasonByIdMap.has(id);
  const abstractions = abstractionsFile.abstractions.filter(({ id }) => isGiven(id))
    .map(abstraction => (isGiven(abstraction.enclosingAbstractionId) ? abstraction : withoutTheEnclosing(abstraction)))
    .map(abstraction => (isOnlyMentioned(changeByIdMap.get(abstraction.id)) ? { ...abstraction, reviewScope: ReviewScope.CONTEXT_ONLY } : abstraction));
  return {
    chosenFile: {
      ...abstractionsFile,
      abstractions,
      decisions: abstractionsFile.decisions.map(decision => (isGiven(decision.enclosingAbstractionId) ? decision : withoutTheEnclosing(decision))),
      relations: abstractionsFile.relations.filter(({ fromId, toId }) => isGiven(fromId) && isGiven(toId)),
    },
    skippedAbstractions: abstractionsFile.abstractions.filter(({ id }) => !isGiven(id)).map(({ id, name, places: [{ source, heading }] }) => ({ path: source === FOLDER_LISTING_FILE ? heading : source, name, reason: skipReasonByIdMap.get(id) })),
  };
}

function readFormOfThePart({ scale, namePlace }) {
  if (scale === Scale.MODULE) return ListedWord.FOLDER;
  return namePlace.source === FOLDER_LISTING_FILE ? ListedWord.FILE : scale ?? FORM_OF_A_DECISION;
}

function createStatedPart(abstraction) {
  const { namePlace } = abstraction;
  const form = readFormOfThePart(abstraction);
  return { partId: createPartId(namePlace.source, namePlace.fromLine, form), form, place: namePlace };
}

const readOwnPath = ({ namePlace: { source, heading } }) => (source === FOLDER_LISTING_FILE ? heading : source);

// An abstraction that only an enrichment names states no text, so no small question reads its file.
const isReadForItsTexts = ({ reviewScope, visiblePart, sourceWord, body, decision }) => reviewScope !== ReviewScope.CONTEXT_ONLY || [visiblePart, sourceWord, body, decision].some(stated => stated !== undefined);

// The report names the files of the asked abstractions in the order of the tree, then the files of the relations, and the listing of the folders last.
function chooseTheSources({ sources, ...askedFile }) {
  const ownPaths = new AbstractionsFile(askedFile).listAbstractionsAndDecisions().filter(isReadForItsTexts).map(readOwnPath);
  const pathsOfTheRelations = askedFile.relations.map(({ statement }) => statement.place.source);
  const paths = [...new Set([...ownPaths, ...pathsOfTheRelations, FOLDER_LISTING_FILE])];
  const sourceByPathMap = new Map(sources.map(source => [source.path, source]));
  return paths.filter(sourcePath => sourceByPathMap.has(sourcePath)).map(sourcePath => sourceByPathMap.get(sourcePath));
}

const isAPart = ({ scale, decision }) => decision !== undefined || (scale !== undefined && scale !== Scale.SYSTEM);

const listStatedParts = abstractionsFile => new AbstractionsFile(abstractionsFile).listAbstractionsAndDecisions().filter(item => item.reviewScope !== ReviewScope.CONTEXT_ONLY && isAPart(item)).map(createStatedPart);

// What a review by failure asks about in the file of a run on code: test code and what the change removes stay out, and what the change only mentions is context. Then each text is compared with its source, and a text that does not stand there is left out.
export class AbstractionsAskedByFailure {
  #chosenFile;
  #skippedAbstractions;
  #check;

  constructor(abstractionsFile, linesBySourcePathMap) {
    const { chosenFile, skippedAbstractions } = chooseTheAsked(abstractionsFile);
    this.#chosenFile = chosenFile;
    this.#skippedAbstractions = skippedAbstractions;
    // The change of a run on code is read from its lines, so it states no text that the check could look for.
    this.#check = new AbstractionsCheck({ ...chosenFile, changes: [] }, linesBySourcePathMap);
  }

  createAbstractionsFile() {
    const keptFile = this.#check.createAbstractionsFileWithoutTheFailedSpans();
    const keptIds = new Set(keptFile.abstractions.map(({ id }) => id));
    return { ...keptFile, sources: chooseTheSources(keptFile), changes: this.#chosenFile.changes.filter(({ abstractionId }) => keptIds.has(abstractionId)) };
  }

  listFailedSpans() {
    const placesByIdMap = new Map(new AbstractionsFile(this.#chosenFile).listAbstractionsAndDecisions().map(({ id, places }) => [id, places]));
    return this.#check.listFailedSpans().map(failedSpan => ({ ...failedSpan, places: placesByIdMap.get(failedSpan.abstractionId) }));
  }

  createCoverageReport() {
    const kept = new AbstractionsFile(this.createAbstractionsFile()).listAbstractionsAndDecisions();
    return new CodeRunCoverageReport(listStatedParts(this.#chosenFile), kept, this.listFailedSpans(), this.#skippedAbstractions);
  }
}
