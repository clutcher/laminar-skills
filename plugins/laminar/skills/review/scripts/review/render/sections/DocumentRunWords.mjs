import path from "node:path";
import { CHANGE_MODES } from "../../../code/index.mjs";
import { DOCUMENTS_FILE } from "../../../document/DocumentFiles.mjs";
import { DocumentForm } from "../../../document/DocumentSource.mjs";
import { readJsonFile } from "../../../files/jsonFile.mjs";

const MOST_NAMES_SHOWN = 3;

const MOST_FILES_NOT_READ_SHOWN = 10;

const NO_DOCUMENT_RUN = null;

const LIMITS = Object.freeze([
  "The review judges 2 qualities of the text: simplicity, from how people read it, and correctness, by the cases and the states that it allows.",
  "The review does not check whether the design meets its requirements. A wrong rule can be written as clearly as a right one, so reading the text cannot tell them apart.",
  "The review does not check whether the text matches the code.",
  "The judges do not ask whether several places hold the same decision, whether a described flow sends 1 request for each item of a list, or whether a description shows a caller details that belong inside. The review by failure asks all 3.",
]);

const EVERY_FINDING_IS_TO_BE_FIXED = "A finding on a name, or on a part that has no name, is to be fixed like every other finding.";

const TRACKS_OF_A_DOCUMENT = Object.freeze(["Simplicity", "Correctness · Prevention"]);

const formatCounted = (count, one, many) => `${count} ${count === 1 ? one : many}`;

const formatPaths = paths => {
  const shown = paths.slice(0, MOST_NAMES_SHOWN).map(documentPath => `\`${documentPath}\``);
  const more = paths.length - shown.length;
  const names = more ? [...shown, `${more} more`] : shown;
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0] || "";
};

const formatFileNotRead = ({ path: filePath, reason }) => `\`${filePath}\` (${reason})`;

export class DocumentRunWords {
  constructor({ form, documents, leftOut }) {
    this.form = form;
    this.documents = documents;
    this.leftOut = leftOut;
  }

  static readFrom({ runFolder, runFacts }) {
    return runFacts.mode === CHANGE_MODES.DOCUMENT ? new DocumentRunWords(readJsonFile(path.join(runFolder, DOCUMENTS_FILE))) : NO_DOCUMENT_RUN;
  }

  readModeWord() {
    return this.documents.length === 1 ? "document" : "documents";
  }

  listTracks() {
    return TRACKS_OF_A_DOCUMENT;
  }

  formatSummary() {
    const sections = formatCounted(this.documents.reduce((total, document) => total + document.sections, 0), "section", "sections");
    return `The review read ${sections} of ${this.formatWhatWasRead()}.`;
  }

  formatWhatWasRead() {
    if (this.form === DocumentForm.TEXT) return "the text of the request";
    const paths = formatPaths(this.documents.map(document => document.path));
    return this.documents.length > 1 ? `${this.documents.length} documents, ${paths}` : paths;
  }

  formatFindingsNote() {
    return EVERY_FINDING_IS_TO_BE_FIXED;
  }

  listLimits() {
    return [...LIMITS, ...this.listFilesNotReadLines()];
  }

  listFilesNotReadLines() {
    if (!this.leftOut.length) return [];
    const shown = this.leftOut.slice(0, MOST_FILES_NOT_READ_SHOWN).map(formatFileNotRead);
    const more = this.leftOut.length - shown.length;
    return [`The review did not read ${shown.join(", ")}${more ? ` and ${more} more, which review-evidence.md names` : ""}.`];
  }

  listEveryFileNotRead() {
    return this.leftOut.map(formatFileNotRead);
  }
}
