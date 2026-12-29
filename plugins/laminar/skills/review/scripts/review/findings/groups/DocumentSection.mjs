import { convertToScaleOfTheGraph } from "../names/ScalesOfTheGraph.mjs";
import { stripLeadingDotSlash } from "../names/PlaceKeys.mjs";

const SECTION_WORD = "SECTION";

// The reports name a section of a document as a section, and every other abstraction by its scale.
export const formatScaleWord = finding => (finding.isADocumentSection ? SECTION_WORD : convertToScaleOfTheGraph(finding.scale) ?? "");

const listCitedLines = section => [...new Set(section.citedLines
  .filter(cited => stripLeadingDotSlash(cited.file) === stripLeadingDotSlash(section.file))
  .map(cited => Number(cited.line)))].filter(line => line > 0).sort((left, right) => left - right);

// Every claim on a section can quote its heading, so the heading is a line of the fault only where the claim quotes nothing else.
export const listLinesOfTheFault = section => {
  const lines = listCitedLines(section);
  const belowTheHeading = lines.filter(line => line !== (section.ownLines || {}).from);
  return belowTheHeading.length ? belowTheHeading : lines;
};

const holdsEachLineOf = (lines, others) => others.length > 0 && others.every(line => lines.includes(line));

const isTheSameSection = (one, other) => stripLeadingDotSlash(one.file) === stripLeadingDotSlash(other.file) && one.shownName === other.shownName
  && (one.ownLines || {}).from === (other.ownLines || {}).from;

export const makeTheSameClaimOnASection = (one, other) => {
  if (!one.isADocumentSection || !other.isADocumentSection || !isTheSameSection(one, other)) return false;
  const lines = listLinesOfTheFault(one);
  const others = listLinesOfTheFault(other);
  return holdsEachLineOf(lines, others) || holdsEachLineOf(others, lines);
};
