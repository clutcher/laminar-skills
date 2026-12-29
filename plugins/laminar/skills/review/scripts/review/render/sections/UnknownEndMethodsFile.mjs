import fs from "node:fs";
import path from "node:path";
import { listUnknownEndMethods } from "../../judges/io/EndMethodsOfTheRun.mjs";
import { writeTextOfTheUnknownEndMethods } from "../../judges/messages/IoPathsText.mjs";

export const UNKNOWN_END_METHODS_FILE = "io-unknown.md";

// Nobody was asked about these end methods, so the report names the file that lists them. A run with none keeps no file of an earlier result.
export function writeTheUnknownEndMethods(given) {
  const file = path.join(given.runFolder, UNKNOWN_END_METHODS_FILE);
  const unknownEndMethods = listUnknownEndMethods(given);
  if (!unknownEndMethods.length) {
    fs.rmSync(file, { force: true });
    return [];
  }

  fs.writeFileSync(file, writeTextOfTheUnknownEndMethods(unknownEndMethods, given));
  return [UNKNOWN_END_METHODS_FILE];
}
