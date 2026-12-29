import { createAbstractionsFileInItsForm } from "../../abstractions/AbstractionsFileForm.mjs";
import { UnknownKeysStop } from "../../abstractions/UnknownKeysStop.mjs";
import { isPlainObject } from "../../collections/PlainObject.mjs";
import { readJsonFile } from "../../files/jsonFile.mjs";
import { CHANGED_LINES_OF_THE_FILES } from "../declarations/ChangedLinesOfTheFiles.mjs";
import { PIECES_OF_THE_INTERNALS } from "../declarations/PiecesOfTheInternals.mjs";
import { POSSIBLY_THE_SAME } from "../declarations/PossiblyTheSame.mjs";
import { TEXT_ON_THE_HEADING } from "../declarations/TextOnTheHeading.mjs";
import { TEXTS_THAT_CHECK_A_RULE } from "../declarations/TextsThatCheckARule.mjs";
import { ENRICHMENTS_FILE } from "./EnrichmentsFile.mjs";

const ENRICHMENT_BY_MOVED_KEY_MAP = new Map([
  ["checkingTexts", TEXTS_THAT_CHECK_A_RULE.name],
  ["possiblePairs", POSSIBLY_THE_SAME.name],
  ["ownText", TEXT_ON_THE_HEADING.name],
  ["innerParts", PIECES_OF_THE_INTERNALS.name],
  ["changedLines", CHANGED_LINES_OF_THE_FILES.name],
]);

const tellWhereTheKeysMoved = keys => keys.filter(key => ENRICHMENT_BY_MOVED_KEY_MAP.has(key))
  .map(key => `; write what "${key}" held as the enrichment "${ENRICHMENT_BY_MOVED_KEY_MAP.get(key)}" in ${ENRICHMENTS_FILE} beside this file`)
  .join("");

export function createAbstractionsFileFromJson(json) {
  try {
    return createAbstractionsFileInItsForm(json);
  } catch (error) {
    if (!(error instanceof UnknownKeysStop)) throw error;
    throw error.createStopWithThePlaceOfTheMovedKeys(tellWhereTheKeysMoved(error.unknownKeys));
  }
}

export const readAbstractionsFile = filePath => createAbstractionsFileFromJson(readJsonFile(filePath));

// A run on named files or on a document has no change, so its file leaves the key "changes" out. A person who gives a file writes the key.
export function readAbstractionsFileOfTheRun(filePath) {
  const json = readJsonFile(filePath);
  return createAbstractionsFileFromJson(isPlainObject(json) && !("changes" in json) ? { ...json, changes: [] } : json);
}
