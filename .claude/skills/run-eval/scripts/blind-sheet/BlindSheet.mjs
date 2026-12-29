import { createHash } from "node:crypto";

const REQUIRED_FIELDS = ["form", "run", "document", "check", "abstraction", "lines", "text"];

export class BlindSheet {
  #resultsByDocument;

  constructor(foundResults) {
    foundResults.forEach(refuseIncompleteResult);
    this.heldOutCount = foundResults.filter((result) => result.touchesHeldOutLine).length;
    this.#resultsByDocument = numberResults(joinEqualResults(foundResults.filter((result) => !result.touchesHeldOutLine)));
  }

  get resultCount() {
    return [...this.#resultsByDocument.values()].flat().length;
  }

  toSheetText() {
    const documentTexts = [...this.#resultsByDocument].map(([documentPath, results]) => `## ${documentPath}\n\n${results.map(formatResult).join("\n\n")}\n`);
    return `# Results to judge\n\n${documentTexts.join("\n")}`;
  }

  toKey() {
    return [...this.#resultsByDocument.values()].flat().map(({ number, document, check, abstraction, foundBy }) => ({ number, document, check, abstraction, foundBy }));
  }
}

function refuseIncompleteResult(result, index) {
  const missingFields = REQUIRED_FIELDS.filter((field) => result[field] === undefined);

  if (missingFields.length > 0) {
    throw new Error(`result ${index + 1} has no ${missingFields.join(", ")}`);
  }
}

function joinEqualResults(results) {
  const joinedResultsByIdentity = new Map();

  for (const { form, run, ...result } of results) {
    const identity = JSON.stringify([result.document, result.check, result.abstraction, [...result.lines].sort((left, right) => left - right)]);
    const joinedResult = joinedResultsByIdentity.get(identity) ?? { ...result, identity, foundBy: [] };
    joinedResult.foundBy.push({ form, run });
    joinedResultsByIdentity.set(identity, joinedResult);
  }

  return [...joinedResultsByIdentity.values()];
}

function numberResults(results) {
  const mixedResults = results
    .map((result) => ({ ...result, mixedOrder: createHash("sha256").update(result.identity).digest("hex") }))
    .sort((left, right) => left.document.localeCompare(right.document) || left.mixedOrder.localeCompare(right.mixedOrder));

  return Map.groupBy(mixedResults.map((result, index) => ({ ...result, number: index + 1 })), (result) => result.document);
}

function formatResult({ number, check, abstraction, lines, text }) {
  return `### ${number}\n\n- Check: ${check}\n- Abstraction: ${abstraction}\n- Lines: ${lines.join(", ")}\n- Result: ${text}`;
}
