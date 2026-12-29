import { isListedByATemplate, namesTheSubject } from "../skills/review/scripts/abstractions/Abstraction.mjs";
import { AbstractionsFile } from "../skills/review/scripts/abstractions/file/AbstractionsFile.mjs";

const ID_SEPARATOR = "/";

const FAILURES_FOUND_BY_PLACE = Object.freeze(["Fail Fast", "Looped I/O", "Leaked Details"]);

const readLastIdPart = id => id.slice(id.lastIndexOf(ID_SEPARATOR) + 1);

const overlaps = (place, range) => place.fromLine <= range.toLine && range.fromLine <= place.toLine;

export const standsOnTheLines = (places, ranges) => places.some(place => ranges.some(range => overlaps(place, range)));

export const takesLinesAsItsPlace = ({ checkId, failure }) => checkId === undefined && FAILURES_FOUND_BY_PLACE.includes(failure);

function listAbstractionsNamedByTheId(id, ranges, indexedFile) {
  const abstraction = indexedFile.findAbstractionOrDecision(id);
  if (abstraction !== undefined) return [abstraction];

  return indexedFile.listAbstractionsAndDecisions()
    .filter(candidate => readLastIdPart(candidate.id) === readLastIdPart(id) && standsOnTheLines(candidate.places, ranges));
}

const listDecisionsItHoldsOnTheLines = (abstraction, ranges, indexedFile) => indexedFile.listInnerAbstractionsAndDecisions(abstraction.id)
  .filter(inner => inner.decision !== undefined && standsOnTheLines([inner.decision.place], ranges));

function listTheOneHolderOfItsInnerAbstractions(abstraction, ranges, indexedFile) {
  const holdsInnerAbstractions = ({ id }) => indexedFile.listInnerAbstractionsAndDecisions(id).length > 0;
  const inners = indexedFile.listInnerAbstractionsAndDecisions(abstraction.id);
  const possibleHolders = isListedByATemplate(abstraction) ? inners.filter(holdsInnerAbstractions) : inners;
  if (possibleHolders.length !== 1) return [];
  const [onlyHolder] = possibleHolders;
  return holdsInnerAbstractions(onlyHolder) && standsOnTheLines(onlyHolder.places, ranges) ? [onlyHolder] : [];
}

function findHeadingAbove({ fromLine }, indexedFile) {
  const headings = indexedFile.listAbstractionsAndDecisions().filter(namesTheSubject);
  return headings.filter(({ namePlace }) => namePlace.fromLine <= fromLine).sort((left, right) => left.namePlace.fromLine - right.namePlace.fromLine).at(-1);
}

const listHeadingsAboveTheLines = (abstraction, ranges, indexedFile) => ranges.map(range => findHeadingAbove(range, indexedFile)).filter(heading => heading !== undefined);

const LIST_FURTHER_ABSTRACTIONS_BY_FAILURE_MAP = Object.freeze({
  "Incomplete Mental Model": listDecisionsItHoldsOnTheLines,
  "Unnamed Part Failure": listTheOneHolderOfItsInnerAbstractions,
  "Fail Fast": listHeadingsAboveTheLines,
});

function listMeantIds(id, { failure, ranges }, indexedFile) {
  const named = listAbstractionsNamedByTheId(id, ranges, indexedFile);
  const listFurtherAbstractions = LIST_FURTHER_ABSTRACTIONS_BY_FAILURE_MAP[failure];
  const further = listFurtherAbstractions === undefined ? [] : named.flatMap(abstraction => listFurtherAbstractions(abstraction, ranges, indexedFile));
  const meantIds = [...named, ...further].map(abstraction => abstraction.id);
  return meantIds.length > 0 ? meantIds : [id];
}

export function addMeantIds(caseLine, abstractionsFile) {
  if (caseLine.abstractionIds === undefined) return caseLine;

  const indexedFile = new AbstractionsFile(abstractionsFile);
  const listMeantIdsOfTheId = id => listMeantIds(id, caseLine, indexedFile);
  const isInTheFile = id => listAbstractionsNamedByTheId(id, caseLine.ranges, indexedFile).length > 0;
  const isFoundByPlace = takesLinesAsItsPlace(caseLine) && !caseLine.abstractionIds.every(isInTheFile);
  const idsOnTheLines = isFoundByPlace ? indexedFile.listAbstractionsAndDecisions().filter(({ places }) => standsOnTheLines(places, caseLine.ranges)).map(({ id }) => id) : [];
  return {
    ...caseLine,
    isFoundByPlace,
    meantIdsOfEachName: isFoundByPlace ? [idsOnTheLines] : caseLine.abstractionIds.map(listMeantIdsOfTheId),
    ...(caseLine.acceptedDetailIds === undefined ? {} : { meantDetailSets: caseLine.acceptedDetailIds.map(detailIds => ({ meantIdsOfEachDetail: detailIds.map(listMeantIdsOfTheId), optionalIds: [] })) }),
  };
}
