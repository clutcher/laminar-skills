// The copies of the sources of a run, which its plan writes beside its abstractions file.
import fs from "node:fs";
import path from "node:path";
import { splitTextIntoLines } from "../../../../plugins/laminar/skills/review/scripts/code/index.mjs";
import { FOLDER_LISTING_FILE } from "../../../../plugins/laminar/skills/review/scripts/review/abstractions/FolderListing.mjs";

export const SOURCE_FOLDER_OF_THE_RUN = "source";

// Gives the lines of the copy of a source beside the file, or null where the run folder holds none. A run folder of a text request holds that text under source/ with no listing of the folders, and it is no set of copies.
export function createReaderOfTheCopies(file, { sources }) {
  const readCopy = sourcePath => {
    const copyPath = path.join(path.dirname(file), SOURCE_FOLDER_OF_THE_RUN, sourcePath);
    if (!fs.existsSync(copyPath) || !fs.statSync(copyPath).isFile()) return null;
    const text = fs.readFileSync(copyPath, "utf8");
    return text === "" ? [] : splitTextIntoLines(text);
  };
  const listsTheFolders = (sources ?? []).some(source => source.path === FOLDER_LISTING_FILE);
  return listsTheFolders && readCopy(FOLDER_LISTING_FILE) === null ? () => null : readCopy;
}
