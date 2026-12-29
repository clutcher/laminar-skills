import { listDeclaredTypesAndLimits, namesTheSubject } from "../abstractions/Abstraction.mjs";
import { hasContent, isNamedByItsDecision, readColumnName, readName, readTextWithItsHeaders, readTextWithTheHeaders } from "../abstractions/StatedLines.mjs";
import { listStatedTextsOfTheName } from "../enrichments/StatedTextReading.mjs";
import { normalizeStatedText } from "../abstractions/StatedTextMatch.mjs";
import { createNameKeyOfAThing } from "../abstractions/NameKeyCreation.mjs";
import { createPlaceKey, listPlaceKeysOf } from "../abstractions/SourcePlace.mjs";
import { getPlaceOrder } from "./RelationFields.mjs";
import { AbstractionsFile } from "../abstractions/file/AbstractionsFile.mjs";

const NOT_A_WORD = /[^\p{L}\p{N}]+/gu;

const joinWordsOfTheNameKey = text => ` ${createNameKeyOfAThing(text).replace(NOT_A_WORD, " ").trim()} `;

export const holdsTheName = (text, name) => joinWordsOfTheNameKey(text).includes(joinWordsOfTheNameKey(name));

export const listStatedTextsOf = ({ decision, declaredTypes, limits, ...abstraction }, change, enrichments) =>
  [...listStatedTextsOfTheName(abstraction, enrichments), decision, ...listDeclaredTypesAndLimits({ declaredTypes, limits }), ...(change?.statements ?? [])].filter(hasContent);

function showTheRowBesideItsCell(statedText, subject) {
  const text = readTextWithItsHeaders(statedText);
  const isACellOfTheSubject = readColumnName(statedText) !== undefined && readTextWithTheHeaders(statedText) === undefined && !namesTheSubject(subject) && !isNamedByItsDecision(subject);
  return isACellOfTheSubject ? `${readName(subject)} | ${text}` : text;
}

// A place is a line and can hold several sentences, so the name chooses among the sentences of the places that the reading gave.
function listTextsOfTheOthersThatNameIt(abstraction, abstractionsFile) {
  const indexedFile = new AbstractionsFile(abstractionsFile);
  const placeKeys = listPlaceKeysOf(abstraction);
  const namesIt = ({ text, place }) => placeKeys.has(createPlaceKey(place)) && holdsTheName(text, readName(abstraction));
  const others = indexedFile.listAbstractionsAndDecisions().filter(({ id }) => id !== abstraction.id);
  return others.flatMap(other => listStatedTextsOf(other, indexedFile.findChange(other.id), abstractionsFile.enrichments).filter(namesIt).map(statedText => ({ ...statedText, shownText: showTheRowBesideItsCell(statedText, other) })));
}

export function addTheTextsThatNameIt(ownTexts, abstraction, abstractionsFile, textsShownBeside) {
  const addedTexts = [];
  const isShown = text => [...ownTexts, ...textsShownBeside, ...addedTexts.map(({ shownText }) => shownText)].some(shownText => normalizeStatedText(shownText).includes(normalizeStatedText(text)));
  const longestFirst = listTextsOfTheOthersThatNameIt(abstraction, abstractionsFile).sort((left, right) => right.shownText.length - left.shownText.length);
  for (const statedText of longestFirst) {
    const saysMoreThanTheName = joinWordsOfTheNameKey(statedText.text) !== joinWordsOfTheNameKey(readName(abstraction));
    const isShownAlready = isShown(statedText.shownText) || (saysMoreThanTheName && isShown(statedText.text));
    if (!isShownAlready) addedTexts.push(statedText);
  }
  return [...ownTexts, ...addedTexts.sort(getPlaceOrder(abstractionsFile)).map(({ shownText }) => shownText)];
}
