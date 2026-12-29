import { POSSIBLE_PLACES_OF_THE_SAME_DECISION } from "../../enrichments/declarations/PossiblePlacesOfTheSameDecision.mjs";
import { OCCURRENCE_KINDS } from "../prepare/abstractions/walks/decisions/SameDecisionWalk.mjs";

export { OCCURRENCE_KINDS as WORD_KINDS };

// The words of the code that the search for the same decision looked for, each with the places where it found them.
export const listSearchedWords = code => code.listItems(POSSIBLE_PLACES_OF_THE_SAME_DECISION, "sameWords");

export const listMatchingKeyPlaces = code => listSearchedWords(code)
  .filter(({ kind }) => kind === OCCURRENCE_KINDS.MATCHING_KEY)
  .flatMap(({ items }) => items.listByRole("foundPlace"))
  .map(({ place, items }) => ({ path: place.source, line: place.fromLine, role: items.findByRole("usedAs")?.value }));
