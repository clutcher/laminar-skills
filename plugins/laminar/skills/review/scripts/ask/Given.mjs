// The enrichments as 1 function of a check file reads them. Only a missing one that the preparation of the run makes, and has not made yet, leaves a mark: whoever looked for it has no answer yet. Any other enrichment is optional, and its reader goes on without it.
class ReadEnrichments {
  #enrichments;
  #owedEnrichmentNames;
  #hasMissedAnOwedOne = false;

  constructor({ enrichments, owedEnrichmentNames }) {
    this.#enrichments = enrichments;
    this.#owedEnrichmentNames = owedEnrichmentNames;
  }

  findEnrichment(declaration, target) {
    return this.#markAMiss(declaration, this.#enrichments.findEnrichment(declaration, target));
  }

  findEnrichmentOfTheRun(declaration) {
    return this.#markAMiss(declaration, this.#enrichments.findEnrichmentOfTheRun(declaration));
  }

  listEnrichments(declaration) {
    const listed = this.#enrichments.listEnrichments(declaration);
    this.#markAMiss(declaration, listed[0]);
    return listed;
  }

  // Whoever takes all that there is looks for no one of them, so nothing is missed.
  listEveryEnrichment() {
    return this.#enrichments.listEveryEnrichment();
  }

  hasMissedOneThatThePreparationOwes() {
    return this.#hasMissedAnOwedOne;
  }

  #markAMiss({ name }, found) {
    if (found === undefined && this.#owedEnrichmentNames.includes(name)) this.#hasMissedAnOwedOne = true;
    return found;
  }
}

export function createGiven({ source }, rest) {
  return { ...rest, abstractionsFile: source.indexedFile, enrichments: new ReadEnrichments(source), runFacts: source.runFacts, runFolder: source.givenFiles?.runFolder };
}

export const createGivenOfThePair = pair => createGiven(pair, { target: pair.target, judgedIds: pair.judgedIds });
