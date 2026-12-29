import path from "node:path";
import { GIVEN_FILE_FOLDER } from "../../../ask/GivenFiles.mjs";
import { CHANGE_MODES } from "../../../code/index.mjs";
import { joinFilesystemPath, resolveAbsolutePath } from "../../../files/paths.mjs";

export const GIVEN_INPUTS = Object.freeze({ DOCUMENT: "document", FOLDER: "folder", REPOSITORY: "repository", PATCH: "patch" });

const NOTHING_TO_SEARCH = null;

export const listDocumentPaths = runFacts => (runFacts.mode === CHANGE_MODES.DOCUMENT ? runFacts.documents || [] : []);

const describeDocuments = runFacts => {
  const documents = listDocumentPaths(runFacts);
  const isOneDocument = documents.length === 1;
  return {
    target: runFacts.target,
    word: isOneDocument ? GIVEN_INPUTS.DOCUMENT : GIVEN_INPUTS.FOLDER,
    root: isOneDocument ? joinFilesystemPath(runFacts.target, documents[0]) : runFacts.target,
    documents,
  };
};

const describeTree = runFacts => ({ target: runFacts.target, word: GIVEN_INPUTS.REPOSITORY, root: runFacts.target, documents: [] });

const describePatch = (runFacts, runFolder) => ({ target: "", word: GIVEN_INPUTS.PATCH, root: path.posix.join(resolveAbsolutePath(runFolder), GIVEN_FILE_FOLDER), documents: [] });

const DESCRIBE_BY_MODE_MAP = Object.freeze({
  [CHANGE_MODES.DOCUMENT]: describeDocuments,
  [CHANGE_MODES.REPOSITORY]: describeTree,
  [CHANGE_MODES.PATCH]: describePatch,
});

// A shape run plans code that nobody wrote yet, so no line of its tree can answer a question on it.
export function findGivenInput(runFacts, runFolder) {
  const describe = DESCRIBE_BY_MODE_MAP[runFacts.mode];
  if (!describe) return NOTHING_TO_SEARCH;
  if (runFacts.mode !== CHANGE_MODES.PATCH && !runFacts.target) return NOTHING_TO_SEARCH;
  return describe(runFacts, runFolder);
}
