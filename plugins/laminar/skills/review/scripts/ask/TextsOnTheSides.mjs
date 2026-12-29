import { numberTheLines, readText, readTextWithItsHeaders } from "../abstractions/StatedLines.mjs";
import { createPlaceKey, listPlaceKeysOf } from "../abstractions/SourcePlace.mjs";
import { addTheTextsThatNameIt, listStatedTextsOf } from "./TextsThatNameIt.mjs";
import { AbstractionsFile } from "../abstractions/file/AbstractionsFile.mjs";

function listStatedTextsAtItsPlaces(abstraction, change, enrichments) {
  const placeKeys = listPlaceKeysOf(abstraction);
  return listStatedTextsOf(abstraction, change, enrichments).filter(({ place }) => placeKeys.has(createPlaceKey(place)));
}

export class TextsOnTheSides {
  #abstractionsFile;
  #indexedFile;

  constructor(abstractionsFile) {
    this.#abstractionsFile = abstractionsFile;
    this.#indexedFile = new AbstractionsFile(abstractionsFile);
  }

  listTextsOfTheCalls({ abstractionId, calls }) {
    const textsShownInTheCalls = calls.flatMap(({ text, saidOfIt = "" }) => [text, saidOfIt]);
    const isShownInTheCalls = statedText => textsShownInTheCalls.some(shownText => shownText.includes(readText(statedText)));
    const caller = this.#indexedFile.findAbstractionOrDecision(abstractionId);
    const textsOfTheCaller = new Set(listStatedTextsAtItsPlaces(caller, this.#indexedFile.findChange(abstractionId), this.#abstractionsFile.enrichments).filter(statedText => !isShownInTheCalls(statedText)).map(readTextWithItsHeaders));

    const calledIds = [...new Set(calls.map(({ toId }) => toId))];
    const sides = [caller, ...calledIds.map(id => this.#indexedFile.findAbstractionOrDecision(id))];
    const texts = sides.reduce((textsSoFar, side) => addTheTextsThatNameIt(textsSoFar, side, this.#abstractionsFile, textsShownInTheCalls), [...textsOfTheCaller]);
    return numberTheLines(texts.map(text => ({ text })));
  }
}
