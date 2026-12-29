import { isDeepStrictEqual } from "node:util";
import { Mention } from "../Abstraction.mjs";
import { isAPlaceInCode } from "../SourcePlace.mjs";

const KEYS_OF_AN_ABSTRACTION_THAT_A_PLAIN_DECISION_KEEPS = new Set(["id", "name", "namePlace", "places", "enclosingAbstractionId", "reviewScope", "mention"]);

const collapseWhitespace = text => text.replace(/\s+/g, " ").trim();

export const findMentionOfAPlainDecision = place => (isAPlaceInCode(place) ? Mention.NOT_AS_A_PART : undefined);

const isNamedByTheFirstStatement = (name, { text }) => name.trim() !== "" && collapseWhitespace(name) === collapseWhitespace(text);

function standsAtTheStatementsAlone({ namePlace, places }, statements) {
  const placesOfTheStatements = statements.map(({ place }) => place);
  const isAPlaceOfAStatement = place => placesOfTheStatements.some(other => isDeepStrictEqual(place, other));
  const isListed = place => places.some(other => isDeepStrictEqual(place, other));
  const isListedOnce = (place, index) => places.findIndex(other => isDeepStrictEqual(place, other)) === index;
  return isDeepStrictEqual(namePlace, placesOfTheStatements[0]) && places.every(isAPlaceOfAStatement) && places.every(isListedOnce) && placesOfTheStatements.every(isListed);
}

function holdsOnlyWhatAPlainDecisionKeeps({ abstraction, rule: { statements } }) {
  const { name, mention, namePlace } = abstraction;
  return Object.keys(abstraction).every(key => KEYS_OF_AN_ABSTRACTION_THAT_A_PLAIN_DECISION_KEEPS.has(key))
    && (mention === undefined || mention === findMentionOfAPlainDecision(namePlace))
    && isNamedByTheFirstStatement(name, statements[0])
    && standsAtTheStatementsAlone(abstraction, statements);
}

function createPlainDecision({ abstraction: { id, enclosingAbstractionId, reviewScope }, rule: { statements, label } }) {
  return {
    id,
    ...(enclosingAbstractionId === undefined ? {} : { enclosingAbstractionId }),
    ...(label === undefined ? {} : { label }),
    ...(reviewScope === undefined ? {} : { reviewScope }),
    statements,
  };
}

const createDecisionUnderATitle = ({ abstraction: { id }, rule: { statements, label } }) => ({ titleAbstractionId: id, ...(label === undefined ? {} : { label }), statements });

export function writeEachRuleAsAPlainDecisionOrUnderATitle(records, changes) {
  const idsThatNeedAnAbstraction = new Set([...changes.map(change => change.abstractionId), ...records.map(({ abstraction }) => abstraction.enclosingAbstractionId)]);
  const abstractions = [];
  const decisions = [];
  for (const record of records) {
    const { abstraction, rule } = record;
    const isPlain = rule !== undefined && !idsThatNeedAnAbstraction.has(abstraction.id) && holdsOnlyWhatAPlainDecisionKeeps(record);
    if (rule !== undefined) decisions.push(isPlain ? createPlainDecision(record) : createDecisionUnderATitle(record));
    if (!isPlain) abstractions.push(abstraction);
  }
  return { abstractions, decisions };
}
