export class BookTermWords {
  #wordSenseExpressions;
  #familyExpression;
  #compounds;
  #closedClassWords;
  #productNameExpressions;

  constructor({ bookTerms, wordSettings }) {
    const senseWords = alternationOf(bookTerms.wordSense.words.flat());
    const targets = alternationOf(bookTerms.wordSense.scopeTargets);
    const determiners = alternationOf(wordSettings.wordSenseDeterminers);
    this.#wordSenseExpressions = senseWords && targets
      ? [
        new RegExp(`\\b(?:${senseWords})\\s+of\\s+(?:(?:${determiners})\\s+)?(?:${targets})\\b`, "gi"),
        new RegExp(`\\b(?:${targets})(?:'s|’s)?\\s+(?:${senseWords})\\b`, "gi"),
      ]
      : [];
    this.#familyExpression = bookTerms.families.length > 0
      ? new RegExp(`\\b(${[...bookTerms.families].sort((first, second) => second.length - first.length).map(escapeForExpression).join("|")})\\s+([A-Za-z]+)(?:\\s+([A-Za-z]+))?`, "gi")
      : null;
    this.#compounds = new Set(bookTerms.compounds);
    this.#closedClassWords = new Set(wordSettings.closedClassWords);
    this.#productNameExpressions = (wordSettings.productNames ?? []).map((productName) => new RegExp(escapeForExpression(productName), "g"));
  }

  hitsIn(prose) {
    return [...this.#wordSenseHitsIn(prose), ...this.#coinedCompoundHitsIn(prose)];
  }

  #wordSenseHitsIn(prose) {
    return this.#wordSenseExpressions.flatMap((expression) => [...prose.matchAll(expression)])
      .map((match) => ({ className: "word-sense", from: match.index, message: `"${match[0]}": the book keeps responsibility, concern, role and their synonyms away from a code structure` }));
  }

  #coinedCompoundHitsIn(prose) {
    if (!this.#familyExpression) {
      return [];
    }

    const proseWithoutProductNames = this.#productNameExpressions.reduce((text, expression) => text.replace(expression, (productName) => " ".repeat(productName.length)), prose);

    return [...proseWithoutProductNames.matchAll(this.#familyExpression)]
      .map((match) => ({ head: match[1].toLowerCase(), second: match[2].toLowerCase(), third: (match[3] ?? "").toLowerCase(), from: match.index }))
      .filter(({ second }) => !this.#closedClassWords.has(second))
      .filter(({ head, second, third }) => !this.#compounds.has(`${head} ${second}`) && !(third && this.#compounds.has(`${head} ${second} ${third}`)))
      .map(({ head, second, from }) => ({ className: "coined-compound", from, message: `"${head} ${second}" is not a compound that the terms of book.yaml list` }));
  }
}

function alternationOf(words) {
  return words.map(escapeForExpression).join("|");
}

function escapeForExpression(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
