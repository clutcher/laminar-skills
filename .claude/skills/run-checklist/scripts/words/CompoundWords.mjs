import { SCOPE_PROSE, retiredItemsOf } from "../vocabulary/VocabularyTable.mjs";
import { isInsideAny, phraseExpression, spansOf } from "../text/WordForms.mjs";

const COMPOUND_WITH_OF = /^(.+? of) (?:.* )?(\S+)$/;
const WORDS_BETWEEN_OF_AND_NOUN = "(?:[\\w'-]+\\s+){0,2}";

export class CompoundWords {
  #compoundSenseSearches;
  #wholeWordSearches;

  constructor(vocabularyRows) {
    const proseItems = retiredItemsOf(vocabularyRows.filter((row) => row.status?.inForce))
      .filter((item) => item.scopes.includes(SCOPE_PROSE));

    this.#compoundSenseSearches = proseItems
      .filter((item) => item.compounds.length > 0)
      .map((item) => searchOf(item, item.compounds));
    this.#wholeWordSearches = proseItems
      .filter((item) => item.wholeCompound !== null)
      .map((item) => searchOf(item, [item.wholeCompound]));
  }

  hitsInFile(proseLines) {
    return this.#compoundSenseSearches.flatMap((search) => bareUseHitsOf(search, usesOf(search, proseLines)));
  }

  wholeWordHitsInFile(proseLines) {
    return this.#wholeWordSearches.flatMap((search) => usesOf(search, proseLines)
      .filter((use) => use.compound === null)
      .map((use) => bareWholeWordHitOf(search, use)));
  }
}

function searchOf(item, compounds) {
  return {
    word: item.phrase,
    expression: phraseExpression(item.phrase),
    compounds: compounds.map((compound) => ({ compound, expression: compoundExpressionOf(compound) })),
    everydayExpressions: item.row.allowedSenses
      .filter((sense) => !sense.isName && !compounds.includes(sense.phrase))
      .map((sense) => phraseExpression(sense.phrase)),
  };
}

function compoundExpressionOf(compound) {
  const compoundWithOf = compound.match(COMPOUND_WITH_OF);

  if (!compoundWithOf) {
    return phraseExpression(compound);
  }

  const [, phraseUpToOf, noun] = compoundWithOf;

  return new RegExp(`${phraseExpression(phraseUpToOf).source}\\s+${WORDS_BETWEEN_OF_AND_NOUN}${phraseExpression(noun).source}`, "gi");
}

function usesOf(search, proseLines) {
  return proseLines.flatMap(({ lineNumber, prose }) => {
    const compoundSpans = search.compounds.flatMap(({ compound, expression }) => spansOf(expression, prose).map((span) => ({ ...span, compound })));
    const everydaySpans = search.everydayExpressions.flatMap((expression) => spansOf(expression, prose));

    return spansOf(search.expression, prose)
      .filter((span) => !isInsideAny(span, everydaySpans))
      .map((span) => ({ lineNumber, span, compound: compoundSpans.find((compoundSpan) => isInsideAny(span, [compoundSpan]))?.compound ?? null }));
  });
}

function bareWholeWordHitOf(search, use) {
  const [{ compound }] = search.compounds;

  return { lineNumber: use.lineNumber, className: "bare-whole-word", from: use.span.from, message: `"${use.span.text}" stands bare; write "${compound}"` };
}

function bareUseHitsOf(search, uses) {
  const compoundsInTheFile = new Set(uses.map((use) => use.compound).filter(Boolean));
  const hits = [];
  let aCompoundCameFirst = false;

  for (const use of uses) {
    if (use.compound) {
      aCompoundCameFirst = true;
    } else if (!(aCompoundCameFirst && compoundsInTheFile.size === 1)) {
      hits.push({ lineNumber: use.lineNumber, className: "bare-compound-word", from: use.span.from, message: bareUseMessageOf(search, use.span.text, compoundsInTheFile) });
    }
  }

  return hits;
}

function bareUseMessageOf(search, text, compoundsInTheFile) {
  const compoundNames = search.compounds.map(({ compound }) => compound).join(" or ");

  if (compoundsInTheFile.size > 1) {
    return `"${text}" stands bare in a file that holds ${[...compoundsInTheFile].join(" and ")}; write the compound at every use`;
  }

  return `"${text}" stands bare before any ${compoundNames} in the file; write the compound at its first use`;
}
