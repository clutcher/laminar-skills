import { BodyAvailability } from "../../../abstractions/Abstraction.mjs";
import { readHeading } from "../../../abstractions/SourcePlace.mjs";
import { readStatedParts } from "../StatedParts.mjs";

const createAbstractionWithTheMarksOfAHeading = abstraction => ({
  ...abstraction,
  naming: { namesTheSubject: true, ...abstraction.naming },
  body: { availability: BodyAvailability.MUST_BE_OPENED, ...abstraction.body },
});

const createKeyOfTheLine = (source, line) => `${source}:${line}`;

const isNamedByTheHeadingOfItsPlace = ({ scale, name, namePlace }) => scale === undefined && name === readHeading(namePlace);

const isTheUntitledRoot = ({ name, namePlace, enclosingAbstractionId }) => name === "" && readHeading(namePlace) === "" && enclosingAbstractionId === undefined;

function findTheAbstractionOfTheHeading(candidates, headingAbove, idsThatEncloseAHeadingBelow) {
  if (candidates.length === 1) return candidates[0];

  const isTheOneOfTheHeading = headingAbove === undefined
    ? ({ id }) => idsThatEncloseAHeadingBelow.has(id)
    : ({ enclosingAbstractionId }) => headingAbove.abstraction !== undefined && enclosingAbstractionId === headingAbove.abstraction.id;
  const chosen = candidates.filter(isTheOneOfTheHeading);
  return chosen.length === 1 ? chosen[0] : undefined;
}

function listIdsThatEncloseAHeadingBelow(headings, index, listCandidates) {
  const { level } = headings[index];
  const end = headings.findIndex((heading, later) => later > index && heading.level <= level);
  const headingsBelow = headings.slice(index + 1, end === -1 ? headings.length : end);
  return new Set(headingsBelow.flatMap(listCandidates).map(({ enclosingAbstractionId }) => enclosingAbstractionId));
}

function listTheAbstractionsOfTheHeadings(source, headings, candidatesByLineMap) {
  const openHeadings = [];
  const listCandidates = ({ line }) => candidatesByLineMap.get(createKeyOfTheLine(source, line)) ?? [];
  return headings.flatMap((heading, index) => {
    const { level } = heading;
    while (openHeadings.length > 0 && openHeadings.at(-1).level >= level) openHeadings.pop();
    const idsThatEncloseAHeadingBelow = listIdsThatEncloseAHeadingBelow(headings, index, listCandidates);
    const abstraction = findTheAbstractionOfTheHeading(listCandidates(heading), openHeadings.at(-1), idsThatEncloseAHeadingBelow);
    openHeadings.push({ level, abstraction });
    return abstraction === undefined ? [] : [abstraction];
  });
}

export function createFileWithTheMarksOfTheHeadings(abstractionsFile, sourceTextByPathMap) {
  const candidatesByLineMap = Map.groupBy(abstractionsFile.abstractions.filter(isNamedByTheHeadingOfItsPlace), ({ namePlace }) => createKeyOfTheLine(namePlace.source, namePlace.fromLine));
  const headingAbstractions = new Set([...sourceTextByPathMap].flatMap(([source, lines]) => listTheAbstractionsOfTheHeadings(source, readStatedParts(source, lines).headings, candidatesByLineMap)));
  const isAHeading = abstraction => headingAbstractions.has(abstraction) || isTheUntitledRoot(abstraction);
  const abstractions = abstractionsFile.abstractions.map(abstraction => (isAHeading(abstraction) ? createAbstractionWithTheMarksOfAHeading(abstraction) : abstraction));
  return { ...abstractionsFile, abstractions };
}
