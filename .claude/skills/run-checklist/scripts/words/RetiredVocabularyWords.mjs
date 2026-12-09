import { SCOPE_PROSE, retiredItemsOf } from "../vocabulary/VocabularyTable.mjs";
import { isInsideAny, phraseExpression, spansOf } from "../text/WordForms.mjs";

const SENTENCE_OPENING = /(?:^|[.!?:]|^\s*(?:[-*+#|>]+|\d+[.)]))\s*[*_("“]*$/;

export class RetiredVocabularyWords {
  #searches;

  constructor(vocabularyRows) {
    this.#searches = retiredItemsOf(vocabularyRows.filter((row) => row.status?.inForce))
      .filter((item) => item.scopes.includes(SCOPE_PROSE) && !item.senseQualified && !item.identifier && item.compounds.length === 0)
      .map((item) => ({
        phrase: item.phrase,
        word: item.row.words[0],
        expression: phraseExpression(item.phrase),
        allowedExpressions: item.row.allowedSenses.filter((sense) => !sense.isName).map((sense) => phraseExpression(sense.phrase)),
      }));
  }

  hitsIn(prose) {
    return this.#searches.flatMap((search) => {
      const allowedSpans = search.allowedExpressions.flatMap((expression) => spansOf(expression, prose));

      return spansOf(search.expression, prose)
        .filter((span) => !isInsideAny(span, allowedSpans) && !isAName(span, search.phrase, prose))
        .map((span) => ({ className: "retired-word", text: span.text, from: span.from, message: `"${span.text}" is retired by the vocabulary row "${search.word}"` }));
    });
  }
}

function isAName(span, phrase, prose) {
  const isWrittenWithACapital = /^[A-Z]/.test(span.text) && /^[a-z]/.test(phrase);

  return isWrittenWithACapital && !SENTENCE_OPENING.test(prose.slice(0, span.from));
}
