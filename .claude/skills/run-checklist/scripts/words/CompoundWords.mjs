import { SCOPE_PROSE, retiredItemsOf } from "../vocabulary/VocabularyTable.mjs";
import { isInsideAny, phraseExpression, spansOf } from "../text/WordForms.mjs";

export class CompoundWords {
  #searches;

  constructor(vocabularyRows) {
    this.#searches = retiredItemsOf(vocabularyRows.filter((row) => row.status?.inForce))
      .filter((item) => item.scopes.includes(SCOPE_PROSE) && item.compounds.length > 0)
      .map((item) => ({
        word: item.phrase,
        expression: phraseExpression(item.phrase),
        compounds: item.compounds.map((compound) => ({ compound, expression: phraseExpression(compound) })),
        everydayExpressions: item.row.allowedSenses
          .filter((sense) => !sense.isName && !item.compounds.includes(sense.phrase))
          .map((sense) => phraseExpression(sense.phrase)),
      }));
  }

  hitsInFile(proseLines) {
    return this.#searches.flatMap((search) => bareUseHitsOf(search, usesOf(search, proseLines)));
  }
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
