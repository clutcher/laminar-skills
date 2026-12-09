import { glossaryRulingsOf, isLevelTerm } from "./GlossaryRulings.mjs";
import { getDefinitionOf, getUseOf } from "./BookSourceReferences.mjs";
import { TERMS_WITHOUT_DEFINITION_HEADING } from "./GlossaryEntries.mjs";

const CANONICAL = /^\*\*Canonical definition:\*\*\s*(.*)$/m;
const INVARIANTS = /^\*\*Invariants:\*\*\s*(.*)$/m;
export const SLICE_HEADER = [
  "The glossary of the book, cut down to the term, its 1-line definition and its retired wordings, so a clone with no book can run the word checks.",
  "An entry with no definition line is a term that the checks need and the book glossary has not curated yet.",
  "Built by `.claude/skills/set-up-clone/scripts/build-book-slice.mjs`; never edit it by hand.",
];
export const OUTSIDE_SECTION_HEADING = "## Retired wordings of entries outside the slice";

export function getSliceEntryText(glossaryEntry, retiredWordingsByTerm) {
  const definition = getDefinitionOf(glossaryEntry.text.match(CANONICAL)?.[1] ?? "");
  const use = definition === null ? getUseOf(glossaryEntry.text.match(CANONICAL)?.[1] ?? "", glossaryEntry.text.match(INVARIANTS)?.[1] ?? "") : null;
  const definitionLines = definition === null ? [] : [`**Canonical definition:** ${definition}`];
  const useLines = use === null ? [] : [`**Use:** ${use}`];

  return [`### ${glossaryEntry.term}`, ...definitionLines, ...useLines, ...getRetiredLines(retiredWordingsByTerm.get(glossaryEntry.term))].join("\n");
}

export function getRetiredWordingsByTerm(glossaryEntries) {
  const retiredWordingsByTerm = new Map(glossaryEntries.map((entry) => [entry.term, []]));
  const seenWordings = new Set();

  for (const entry of glossaryEntries) {
    for (const { wording } of glossaryRulingsOf(entry.text).retiredWordings) {
      if (!seenWordings.has(wording)) {
        seenWordings.add(wording);
        retiredWordingsByTerm.get(entry.term).push(wording);
      }
    }
  }

  return retiredWordingsByTerm;
}

export function getSliceBodyText(glossaryEntries, usedEntries) {
  const retiredWordingsByTerm = getRetiredWordingsByTerm(glossaryEntries);
  const usedTerms = new Set(usedEntries.map((entry) => entry.term));
  const entriesInTheSlice = glossaryEntries.filter((entry) => usedTerms.has(entry.term) || isLevelTerm(entry.term));
  const termsInTheSlice = new Set(entriesInTheSlice.map((entry) => entry.term));
  const allSliceTexts = entriesInTheSlice.map((entry) => [entry, getSliceEntryText(entry, retiredWordingsByTerm)]);
  const sliceTexts = allSliceTexts.filter(([entry, text]) => text !== getTermOnlyText(entry)).map(([, text]) => text);
  const termsWithoutDefinition = allSliceTexts.filter(([entry, text]) => text === getTermOnlyText(entry)).map(([entry]) => `- ${entry.term}`);
  const withoutDefinitionTexts = termsWithoutDefinition.length === 0 ? [] : [[TERMS_WITHOUT_DEFINITION_HEADING, ...termsWithoutDefinition].join("\n")];
  const retiredOutside = glossaryEntries.filter((entry) => !termsInTheSlice.has(entry.term)).flatMap((entry) => retiredWordingsByTerm.get(entry.term));
  const outsideTexts = retiredOutside.length === 0 ? [] : [[OUTSIDE_SECTION_HEADING, ...getRetiredLines(retiredOutside)].join("\n")];

  return [...sliceTexts, ...withoutDefinitionTexts, ...outsideTexts].join("\n\n");
}

function getTermOnlyText(glossaryEntry) {
  return `### ${glossaryEntry.term}`;
}

function getRetiredLines(wordings) {
  return wordings && wordings.length > 0 ? [`**Retired:** ${wordings.map((wording) => `"${wording}"`).join(", ")}`] : [];
}
