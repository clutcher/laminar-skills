import { readRepositoryFileLines, Scale } from "../../../code/index.mjs";
import { MAX_CALLED_BODY_LINES, MAX_CALLING_METHODS, selectBodyLinesWithinRoom } from "../../prepare/abstractions/slices/CodeSlice.mjs";
import { formatStoppedLine } from "../../prepare/formats/SliceFormat.mjs";
import { stripLeadingDotSlash } from "../abstractions/AbstractionsAtPlaces.mjs";

const CALL_PATTERN = /(?<![\w$])([A-Za-z_$][\w$]*)\s*\(/g;

const listCalledNamesInOrder = texts => [...new Set(texts.flatMap(text => [...String(text || "").matchAll(CALL_PATTERN)].map(match => match[1])))];

const listPlacesOf = possibleFinding => [...(possibleFinding.evidence || []), ...(possibleFinding.places || []), ...(possibleFinding.alsoAt || [])];

const hasText = place => Boolean(place.text);

const isAnUnchangedMethod = abstraction => abstraction.scale === Scale.METHOD.name && !abstraction.reviewId && Boolean(abstraction.place) && Number.isInteger(abstraction.place.startLine);

const doesTheMethodHoldThePlace = (method, place) => stripLeadingDotSlash(method.place.file) === stripLeadingDotSlash(place.file)
  && Number(place.line) >= method.place.startLine && Number(place.line) <= method.place.endLine;

const groupMethodsByName = methods => methods.reduce((methodsByNameMap, method) => methodsByNameMap.set(method.name, [...(methodsByNameMap.get(method.name) || []), method]), new Map());

const formatShownBody = shownBody => [
  ...shownBody.lines.map(({ line, text }) => `${line}: ${text.trim()}`),
  ...(shownBody.isCut ? [formatStoppedLine(MAX_CALLED_BODY_LINES)] : []),
].join("\n");

export class CalledUnchangedBodies {
  constructor(repository, graphAbstractions) {
    this.repository = repository;
    this.unchangedMethodsByNameMap = groupMethodsByName((graphAbstractions || []).filter(isAnUnchangedMethod));
  }

  findMethodsCalledIn(texts, isLeftOut) {
    return listCalledNamesInOrder(texts)
      .map(name => this.unchangedMethodsByNameMap.get(name) || [])
      .filter(sameNamed => sameNamed.length === 1)
      .map(([method]) => method)
      .filter(method => !isLeftOut(method));
  }

  readShownBodyOf(method) {
    const file = stripLeadingDotSlash(method.place.file);
    const fileLines = readRepositoryFileLines(this.repository, file);
    const span = { from: method.place.startLine, to: Math.min(method.place.endLine, fileLines.length) };
    const textByLineMap = new Map(fileLines.map((text, offset) => [offset + 1, text]));
    const lines = selectBodyLinesWithinRoom(span, textByLineMap).filter(line => textByLineMap.has(line)).map(line => ({ line, text: textByLineMap.get(line) }));
    return { method, path: `${this.repository}/${file}`, lines, isCut: span.to - span.from + 1 > MAX_CALLED_BODY_LINES };
  }

  listShownBodiesOf(possibleFindings, listBodyPlacesOf = () => []) {
    if (!this.repository) return [];
    const places = [...possibleFindings.flatMap(listPlacesOf), ...possibleFindings.flatMap(listBodyPlacesOf)].filter(hasText);
    const isAtAPlace = method => places.some(place => doesTheMethodHoldThePlace(method, place));
    const firstShownBodies = this.findMethodsCalledIn(places.map(place => place.text), isAtAPlace)
      .slice(0, MAX_CALLING_METHODS)
      .map(method => this.readShownBodyOf(method));
    const shownIds = new Set(firstShownBodies.map(shownBody => shownBody.method.id));
    const textsOfTheShownBodies = firstShownBodies.flatMap(shownBody => shownBody.lines.map(({ text }) => text));
    const nextShownBodies = this.findMethodsCalledIn(textsOfTheShownBodies, method => shownIds.has(method.id) || isAtAPlace(method))
      .slice(0, MAX_CALLING_METHODS - firstShownBodies.length)
      .map(method => this.readShownBodyOf(method));
    return [...firstShownBodies, ...nextShownBodies];
  }

  listCodeUnderReviewFilesAtThePlacesOf(possibleFindings, listBodyPlacesOf = () => []) {
    return this.listShownBodiesOf(possibleFindings, listBodyPlacesOf).map(shownBody => ({ path: shownBody.path, text: formatShownBody(shownBody) }));
  }
}

export const NO_CALLED_UNCHANGED_BODIES = new CalledUnchangedBodies("", []);
