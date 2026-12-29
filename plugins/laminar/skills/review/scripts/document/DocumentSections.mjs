import { AbstractionsFile } from "../abstractions/file/AbstractionsFile.mjs";
import { findPiecesOfTheInternals } from "../enrichments/declarations/PiecesOfTheInternals.mjs";

const NAVIGATION_HEADING_PATTERN = /^(?:table of )?contents$/i;

const LEAST_SECTIONS_BELOW_A_HEADING_WITH_NO_TEXT = 2;

const isANavigationHeading = abstraction => NAVIGATION_HEADING_PATTERN.test(abstraction.name);

const isTheDocumentItself = abstraction => abstraction.enclosingAbstractionId === undefined;

const compareByPlace = sourcePaths => (left, right) => sourcePaths.indexOf(left.namePlace.source) - sourcePaths.indexOf(right.namePlace.source)
  || left.namePlace.fromLine - right.namePlace.fromLine;

function isAHeadingToJudge(abstraction, indexedFile) {
  if (isANavigationHeading(abstraction)) return false;
  if (abstraction.internals !== undefined) return true;
  const sectionsBelow = indexedFile.listInnerAbstractionsAndDecisions(abstraction.id).length;
  return isTheDocumentItself(abstraction) ? sectionsBelow > 0 : sectionsBelow >= LEAST_SECTIONS_BELOW_A_HEADING_WITH_NO_TEXT;
}

function createSectionOfTheHeading(abstraction, indexedFile) {
  const { namePlace, internals } = abstraction;
  const hasNoHeadingLine = abstraction.places.length === 0 || (isTheDocumentItself(abstraction) && namePlace.fromLine === internals?.place.fromLine);
  const from = hasNoHeadingLine ? internals?.place.fromLine ?? 1 : namePlace.fromLine;
  const to = internals?.place.toLine ?? from;
  const ownSpans = hasNoHeadingLine && internals === undefined ? [] : [{ source: namePlace.source, from, to }];
  const headingsBelow = indexedFile.listInnerAbstractionsAndDecisions(abstraction.id)
    .filter(inner => !isANavigationHeading(inner))
    .map(inner => ({ source: inner.namePlace.source, from: inner.namePlace.fromLine, to: inner.namePlace.fromLine }));
  return { path: namePlace.source, name: abstraction.name, from, to, spans: [...ownSpans, ...headingsBelow] };
}

const holdsAContent = (abstraction, enrichments) => abstraction.internals !== undefined || Boolean(findPiecesOfTheInternals(enrichments, abstraction.id)?.length);

function joinTheSpans(places) {
  const sorted = places.map(place => ({ source: place.source, from: place.fromLine, to: place.toLine }))
    .sort((left, right) => left.source.localeCompare(right.source) || left.from - right.from);
  const joined = [];
  for (const span of sorted) {
    const last = joined.at(-1);
    if (last?.source === span.source && span.from <= last.to + 1) last.to = Math.max(last.to, span.to);
    else joined.push({ ...span });
  }
  return joined;
}

function createSectionOfTheAbstraction(abstraction, enrichments) {
  const { namePlace, internals } = abstraction;
  const innerParts = findPiecesOfTheInternals(enrichments, abstraction.id) ?? [];
  const spans = joinTheSpans([namePlace, ...abstraction.places, ...(internals === undefined ? [] : [internals.place]), ...innerParts.map(part => part.place)]);
  const spanOfTheName = spans.find(span => span.source === namePlace.source && span.from <= namePlace.fromLine && namePlace.fromLine <= span.to);
  return { path: namePlace.source, name: abstraction.name, from: spanOfTheName.from, to: spanOfTheName.to, spans };
}

export function listSectionsOfTheHeadingsToJudge(abstractionsFile) {
  const indexedFile = new AbstractionsFile(abstractionsFile);
  return indexedFile.listAbstractionsAndDecisions()
    .filter(abstraction => isAHeadingToJudge(abstraction, indexedFile))
    .sort(compareByPlace(abstractionsFile.sources.map(source => source.path)))
    .map(abstraction => createSectionOfTheHeading(abstraction, indexedFile));
}

export function listSectionsOfTheAbstractionsToJudge(abstractionsFile, enrichments) {
  return new AbstractionsFile(abstractionsFile).listAbstractionsAndDecisions()
    .filter(abstraction => holdsAContent(abstraction, enrichments))
    .sort(compareByPlace(abstractionsFile.sources.map(source => source.path)))
    .map(abstraction => createSectionOfTheAbstraction(abstraction, enrichments));
}
