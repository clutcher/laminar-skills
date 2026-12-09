import { exactPhraseExpression, isInsideAny, phraseExpression, spansOf } from "../text/WordForms.mjs";

const SENTENCE_END = /[.!?]\s/g;
const CAPITAL_OR_CODE_SPAN_NEXT = /^\s+[A-Z`]/;

export class PlainWords {
  #plainWordSearches;
  #numberWordExpression;
  #bookTermExpressions;

  constructor({ wordSettings, glossaryHeadwords }) {
    this.#plainWordSearches = wordSettings.plainWords.map(({ word, forms = [], advice, mentionContexts = [], mentionBeforeACapitalOrCode = false }) => ({
      advice,
      expressions: [word, ...forms].map((form) => exactPhraseExpression(form)),
      mentionContexts: mentionContexts.map((context) => context.toLowerCase()),
      mentionBeforeACapitalOrCode,
    }));
    const numberWords = wordSettings.numberWords.join("|");
    const numberWordInAHeadword = new RegExp(`\\b(?:${numberWords})\\b`, "i");
    this.#numberWordExpression = new RegExp(`(?<![\\w/-])(?:${numberWords})(?![\\w-])`, "gi");
    this.#bookTermExpressions = glossaryHeadwords.filter((headword) => numberWordInAHeadword.test(headword)).map((headword) => phraseExpression(headword));
  }

  hitsIn(prose, { line }) {
    return [...this.#plainWordHitsIn(prose, line), ...this.#numberWordHitsIn(prose)];
  }

  #plainWordHitsIn(prose, line) {
    return this.#plainWordSearches.flatMap((search) => search.expressions
      .flatMap((expression) => spansOf(expression, prose))
      .filter((span) => !isAMentionOfTheWord(search, span, prose, line))
      .map((span) => ({ className: "plain-word", from: span.from, message: `"${span.text}": ${search.advice}` })));
  }

  #numberWordHitsIn(prose) {
    const bookTermSpans = this.#bookTermExpressions.flatMap((expression) => spansOf(expression, prose));

    return spansOf(this.#numberWordExpression, prose)
      .filter((span) => !isInsideAny(span, bookTermSpans))
      .map((span) => ({ className: "number-as-word", from: span.from, message: `"${span.text}": write the number as digits` }));
  }
}

function isAMentionOfTheWord(search, span, prose, line) {
  const sentenceStart = Math.max(0, ...[...prose.slice(0, span.from).matchAll(SENTENCE_END)].map((match) => match.index + match[0].length));
  const sentenceBefore = prose.slice(sentenceStart, span.from).toLowerCase();

  if (search.mentionContexts.some((context) => sentenceBefore.includes(context))) {
    return true;
  }

  return search.mentionBeforeACapitalOrCode && CAPITAL_OR_CODE_SPAN_NEXT.test(line.slice(span.to));
}
