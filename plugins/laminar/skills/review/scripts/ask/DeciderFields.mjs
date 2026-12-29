import { collapseWhitespace, numberTheLines } from "../abstractions/StatedLines.mjs";
import { haveACommonLine, normalizeStatedText } from "../abstractions/StatedTextMatch.mjs";

const LEADING_ARTICLE = /^(?:an?|the)\s+/i;

const MARKS_OF_A_NAME = /[*_`]/g;

export const removeTheArticle = name => name.trim().replace(LEADING_ARTICLE, "");

export const createComparedName = name => collapseWhitespace(name.replace(MARKS_OF_A_NAME, "")).toLowerCase().replace(LEADING_ARTICLE, "");

function statesTheDecision({ sourceText, place }, { sourceTextOfTheDecision, placeByTextFieldNameMap }) {
  if (sourceTextOfTheDecision === undefined) return false;

  const statedText = normalizeStatedText(sourceText);
  const decisionText = normalizeStatedText(sourceTextOfTheDecision);
  const isAPieceOfTheDecision = () => decisionText.includes(statedText) && haveACommonLine(place, placeByTextFieldNameMap.decision);
  return statedText.includes(decisionText) || isAPieceOfTheDecision();
}

function listFieldsOfTheDecider({ enclosing }, decider, fieldsOfTheSource) {
  const comparedName = createComparedName(decider);
  const namesakes = fieldsOfTheSource.filter(({ name }) => name !== undefined && createComparedName(name) === comparedName);
  const enclosingNamesake = namesakes.find(({ abstractionId }) => abstractionId === enclosing.abstractionId);
  return enclosingNamesake === undefined ? namesakes : [enclosingNamesake];
}

function findPathOfTheDecider(fields, fieldsOfTheSource) {
  const paths = new Set(listFieldsOfTheDecider(fields, fields.decider, fieldsOfTheSource).map(({ path }) => path));
  const [path] = paths;
  return paths.size === 1 && path !== fields.decider ? path : undefined;
}

export function createFieldsWithTheDeciderOfTheSource(fields, fieldsOfTheSource) {
  const fieldsWithTheDecider = createFieldsWithTheDecider(fields, fields.decider, fieldsOfTheSource);
  return fields.decider === undefined ? fieldsWithTheDecider : { ...fieldsWithTheDecider, pathOfTheDecider: findPathOfTheDecider(fields, fieldsOfTheSource) };
}

export function createFieldsWithTheDecider(fields, decider, fieldsOfTheSource) {
  if (decider === undefined) return { ...fields, textsOfTheDecider: [] };

  const textsOfTheDecider = listFieldsOfTheDecider(fields, decider, fieldsOfTheSource)
    .flatMap(({ statements }) => statements)
    .filter(statement => !statesTheDecision(statement, fields))
    .map(({ text, sourceText, abstractionId, place }) => ({ text, sourceText, abstractionId, place }));
  return { ...fields, decider, textsOfTheDecider: numberTheLines(textsOfTheDecider) };
}
