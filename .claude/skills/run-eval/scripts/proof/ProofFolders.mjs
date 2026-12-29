import fs from "node:fs";
import path from "node:path";

export class ProofStop extends Error {}

const WORDS_BY_FOLDER_MAP = new Map([
  ["suite", "the runs of the stored review suite, 1 folder for each case"],
  ["transcripts", "the transcripts of that suite"],
  ["reviewedRepositories", "the repositories that the code graphs of the suite name"],
  ["reports", "the reports and the files of the second look that the review of today writes for the suite"],
  ["documents", "the stored document runs of the code review"],
  ["shapes", "the stored shape runs of the code review"],
  ["fixtures", "the stored prepare runs of the fixtures"],
  ["planted", "the planted runs"],
  ["present", "the copy of this repository from before the move of the engine"],
  ["judges", "the file with the agents of the 2 workflows of that copy"],
  ["sample", "the sample of the packages"],
  ["shapeRunList", "the file that lists the shape runs of the designs, 1 abstractions file on a line"],
  ["runsByFailureOnCode", "the stored runs of the review of any abstraction on code, with origins.json"],
  ["runsByFailureOnDocuments", "the stored runs of the review of any abstraction on documents"],
  ["selfCheck", "the stored self-check of a design"],
]);

export const FOLDER_NAMES = Object.freeze([...WORDS_BY_FOLDER_MAP.keys()]);

const FOLDERS_FILE_OF_THE_EVIDENCE = path.join("tmp", "laminar-evidence", "proof-folders.json");

// The stored evidence stands outside the repository, in the folder tmp beside the projects of the person who runs the session.
export function findFoldersFileOfTheEvidence(startFolder) {
  const found = path.join(startFolder, FOLDERS_FILE_OF_THE_EVIDENCE);
  if (fs.existsSync(found)) return found;
  const folderAbove = path.dirname(startFolder);
  return folderAbove === startFolder ? undefined : findFoldersFileOfTheEvidence(folderAbove);
}

export function readProofFolders(foldersFile, neededNames) {
  const folders = JSON.parse(fs.readFileSync(foldersFile, "utf8"));
  const unknown = Object.keys(folders).filter(name => !WORDS_BY_FOLDER_MAP.has(name));
  if (unknown.length > 0) throw new ProofStop(`${foldersFile} names ${unknown.join(", ")}, which the proof does not know; it knows ${FOLDER_NAMES.join(", ")}`);

  const missing = neededNames.filter(name => folders[name] === undefined || !fs.existsSync(folders[name]));
  if (missing.length > 0) throw new ProofStop(`the proof cannot run, because these folders are missing:\n${missing.map(name => `  ${name}: ${folders[name] ?? "not given"}, ${WORDS_BY_FOLDER_MAP.get(name)}`).join("\n")}`);
  return Object.fromEntries(Object.entries(folders).map(([name, folder]) => [name, path.resolve(folder)]));
}
