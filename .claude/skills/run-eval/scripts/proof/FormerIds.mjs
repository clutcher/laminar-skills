import fs from "node:fs";
import path from "node:path";

const FOLDER_LISTING = "folders.txt";

const SOURCE_PREFIX = "source/";

export const removeTheSourcePrefix = text => text.replaceAll(SOURCE_PREFIX, "");

const readJson = file => JSON.parse(fs.readFileSync(file, "utf8"));

function listEverythingWithAnId(runFolder) {
  const { abstractions, decisions } = readJson(path.join(runFolder, "abstractions.json"));
  const ofTheDecisions = decisions.filter(({ id }) => id !== undefined).map(({ id, statements: [{ text, place }] }) => ({ id, name: text.trim(), namePlace: place, places: [place] }));
  return [...abstractions, ...ofTheDecisions];
}

const liesWithin = (line, { fromLine = 0, toLine = 0 }) => fromLine <= line && line <= toLine;

function isTheSameInBothFiles(former, present) {
  if (former.scale !== present.scale) return false;
  const [formerPlace, place] = [former.namePlace, present.namePlace];
  if (formerPlace.source === FOLDER_LISTING) return place.source === FOLDER_LISTING && place.heading === formerPlace.heading;
  return present.name === former.name && place.source === removeTheSourcePrefix(formerPlace.source)
    && (place.fromLine === formerPlace.fromLine || liesWithin(formerPlace.fromLine, present.places[0]));
}

function createPresentIdByFormerIdMap(formerRunFolder, runFolder) {
  const notTaken = new Set(listEverythingWithAnId(runFolder));
  const presentIdByFormerIdMap = new Map();
  for (const former of listEverythingWithAnId(formerRunFolder)) {
    const present = [...notTaken].find(each => isTheSameInBothFiles(former, each));
    if (present === undefined) continue;
    notTaken.delete(present);
    presentIdByFormerIdMap.set(former.id, present.id);
  }
  return presentIdByFormerIdMap;
}

const escapeForAPattern = text => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// The former skill built an id from the path of an abstraction, and a code run keeps the id of its code graph. The function puts the present ids into a text of the former run.
export function createWriterOfThePresentIds(formerRunFolder, runFolder) {
  const presentIdByFormerIdMap = createPresentIdByFormerIdMap(formerRunFolder, runFolder);
  if (presentIdByFormerIdMap.size === 0) return removeTheSourcePrefix;

  const longestFirst = [...presentIdByFormerIdMap.keys()].sort((left, right) => right.length - left.length);
  const formerId = new RegExp(`(?:${longestFirst.map(escapeForAPattern).join("|")})(?![\\w/~.-])`, "g");
  return text => removeTheSourcePrefix(text.replace(formerId, id => presentIdByFormerIdMap.get(id)));
}
