import fs from "node:fs";
import path from "node:path";
import { liesInsideTheFolder, liesInsideTheFolderByItsRealPath } from "../files/paths.mjs";
import { RunFileStop } from "../files/runFile.mjs";
import { AbstractionsFileStop } from "../abstractions/AbstractionsFileStop.mjs";
import { readAbstractionsWithTheirCoverage } from "./extract/abstractions-file/AbstractionsFileStep.mjs";
import { writeRequestTextAsSource } from "./extract/RequestText.mjs";
import { readSourceLines } from "./extract/StatedParts.mjs";
import { findGitWorkingTree } from "./files/GitWorkingTree.mjs";
import { listDocumentsIn } from "./DocumentFiles.mjs";
import { findNameOfTheText } from "./NameOfTheText.mjs";

export const DocumentForm = Object.freeze({
  DOCUMENT: "document",
  FOLDER: "folder",
  TEXT: "text",
  ABSTRACTIONS: "abstractions",
});

const STANDARD_INPUT_MARK = "-";

const MARKDOWN_PATTERN = /\.(?:md|markdown)$/i;

const TITLE_HEADING_PATTERN = /^#[ \t]/;

export class DocumentSourceStop extends Error {}

const listDocumentFlags = parsed => [
  ["--document", parsed.document],
  ["--documents", parsed.documents],
  ["--text", parsed.text],
  ["--abstractions", parsed.abstractions],
].filter(([, value]) => value !== undefined).map(([flag]) => flag);

const listCodeFlags = parsed => [
  ["--range", Boolean(parsed.revisions)],
  ["--files", Boolean(parsed.files?.length)],
  ["--diff", Boolean(parsed.diff)],
  ["--uncommitted", Boolean(parsed.uncommitted?.length)],
  ["--shape", Boolean(parsed.shape)],
].filter(([, isGiven]) => isGiven).map(([flag]) => flag);

export const namesADocumentSource = parsed => listDocumentFlags(parsed).length > 0 || parsed.title !== undefined;

function stopOnMoreThanOneSource(parsed) {
  const flags = [...listDocumentFlags(parsed), ...listCodeFlags(parsed)];
  if (flags.length > 1) throw new DocumentSourceStop(`1 run takes 1 source, and the command names ${flags.join(" and ")}`);
  if (parsed.title !== undefined && parsed.text === undefined) throw new DocumentSourceStop("--title names a text, so it needs --text -");
}

const readDocument = (sourceRoot, documentPath) => ({ path: documentPath, lines: readSourceLines(path.join(sourceRoot, documentPath)) });

function readOneDocument(given) {
  const filePath = path.resolve(given);
  if (!fs.existsSync(filePath)) throw new DocumentSourceStop(`no document stands at ${filePath}`);
  if (!fs.statSync(filePath).isFile() || !MARKDOWN_PATTERN.test(filePath)) throw new DocumentSourceStop(`--document reads 1 Markdown file, and ${filePath} is none`);

  const folder = path.dirname(filePath);
  const sourceRoot = findGitWorkingTree(folder) ?? folder;
  const documentPath = path.relative(sourceRoot, filePath).split(path.sep).join("/");
  return { form: DocumentForm.DOCUMENT, sourceRoot, documents: [readDocument(sourceRoot, documentPath)], leftOut: [], folders: [] };
}

function readFolderOfDocuments(given, excluded) {
  if (!fs.existsSync(given) || !fs.statSync(given).isDirectory()) throw new DocumentSourceStop(`no folder stands at ${path.resolve(given)}`);

  const { sourceRoot, paths, leftOut, folders } = listDocumentsIn(given, excluded);
  if (paths.length === 0) throw new DocumentSourceStop(`the folder ${path.resolve(given)} holds no Markdown document to read`);
  return { form: DocumentForm.FOLDER, sourceRoot, documents: paths.map(documentPath => readDocument(sourceRoot, documentPath)), leftOut, folders };
}

function readText(given, title, runFolder, readStandardInput) {
  if (given !== STANDARD_INPUT_MARK) throw new DocumentSourceStop("--text takes only -, and reads the text from standard input");

  const text = readStandardInput().trim();
  if (text === "") throw new DocumentSourceStop("the text on standard input is empty");

  const name = findNameOfTheText(text, title);
  const holdsItsTitle = !title && TITLE_HEADING_PATTERN.test(text);
  const sourcePath = writeRequestTextAsSource(runFolder, text, holdsItsTitle ? "" : name);
  const sourceRoot = path.resolve(runFolder);
  const documentPath = path.relative(sourceRoot, path.resolve(sourcePath)).split(path.sep).join("/");
  return { form: DocumentForm.TEXT, sourceRoot, documents: [readDocument(sourceRoot, documentPath)], leftOut: [], folders: [], nameOfTheText: name };
}

function readAbstractionsOfTheFile(given) {
  try {
    const { abstractionsFile, enrichments } = readAbstractionsWithTheirCoverage(path.resolve(given), process.cwd());
    const documents = abstractionsFile.sources.map(source => readDocument(abstractionsFile.sourceRoot, source.path));
    return { form: DocumentForm.ABSTRACTIONS, sourceRoot: abstractionsFile.sourceRoot, documents, leftOut: [], folders: [], abstractionsPath: path.resolve(given), abstractionsFile, enrichments };
  } catch (error) {
    if (!(error instanceof AbstractionsFileStop) && !(error instanceof RunFileStop)) throw error;
    throw new DocumentSourceStop(error.message);
  }
}

// The source of an extracted run from its documents.json, with the lines of today.
export function readTheExtractedSource({ form, sourceRoot, documents, abstractionsPath }) {
  if (form === DocumentForm.ABSTRACTIONS) return readAbstractionsOfTheFile(abstractionsPath);
  return { form, sourceRoot, documents: documents.map(document => readDocument(sourceRoot, document.path)) };
}

function readTheNamedSource(parsed, runFolder, readStandardInput) {
  if (parsed.document !== undefined) return readOneDocument(parsed.document);
  if (parsed.documents !== undefined) return readFolderOfDocuments(parsed.documents, parsed.exclude ?? []);
  if (parsed.abstractions !== undefined) return readAbstractionsOfTheFile(parsed.abstractions);
  return readText(parsed.text, parsed.title, runFolder, readStandardInput);
}

function stopOnARunFolderInTheTreeOfTheDocuments(documentSource, runFolder) {
  if (documentSource.form === DocumentForm.TEXT) return;
  if (!liesInsideTheFolder(path.resolve(runFolder), path.resolve(documentSource.sourceRoot))) return;
  throw new DocumentSourceStop(`a document run writes nothing into the tree of the documents, so --run must name a folder outside ${documentSource.sourceRoot}`);
}

function listTheFilesOfTheSource({ form, sourceRoot, documents, abstractionsPath, enrichments }) {
  const documentPaths = documents.map(document => path.join(sourceRoot, document.path));
  if (form !== DocumentForm.ABSTRACTIONS) return documentPaths;
  return [abstractionsPath, ...(enrichments.filePath === undefined ? [] : [enrichments.filePath]), ...documentPaths];
}

function stopOnASourceInTheRunFolder(documentSource, runFolder) {
  if (documentSource.form === DocumentForm.TEXT) return;
  const sourceInside = listTheFilesOfTheSource(documentSource).find(filePath => liesInsideTheFolderByItsRealPath(filePath, runFolder));
  if (sourceInside === undefined) return;
  throw new DocumentSourceStop(`the source ${sourceInside} stands inside the run folder ${path.resolve(runFolder)}, so the review could write over it; give --run a new folder`);
}

export function readDocumentSource(parsed, runFolder, readStandardInput) {
  stopOnMoreThanOneSource(parsed);
  const documentSource = readTheNamedSource(parsed, runFolder, readStandardInput);
  stopOnARunFolderInTheTreeOfTheDocuments(documentSource, runFolder);
  stopOnASourceInTheRunFolder(documentSource, runFolder);
  return documentSource;
}
