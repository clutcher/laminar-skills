import fs from "node:fs";
import path from "node:path";
import { isAFolderNeverWalked, isGeneratedFile, readTrackedPaths, readUntrackedPaths } from "../code/index.mjs";
import { convertToPathPrefix, convertToRepositoryPath, liesInsideTheFolder } from "../files/paths.mjs";
import { readSourceLines } from "./extract/StatedParts.mjs";
import { findGitWorkingTree } from "./files/GitWorkingTree.mjs";

export const DOCUMENTS_FILE = "documents.json";

const MARKDOWN_PATTERN = /\.(?:md|markdown)$/i;

const OTHER_DOCUMENT_PATTERN = /\.(?:mdx|txt|adoc|rst|pdf|docx?|odt|html?|drawio|svg|png|jpe?g|gif|puml|plantuml|mmd|excalidraw)$/i;

const FIXED_FORM_NAME_PATTERN = /^(?:changelog|license|licence)(?:\.[a-z-]+)?\.(?:md|markdown)$/i;

const HIDDEN_NAME_MARK = ".";

const LeftOutReason = Object.freeze({
  NOT_MARKDOWN: "not a Markdown document",
  FIXED_FORM: "a changelog or a licence",
  GENERATED: "a generated file",
  EXCLUDED: "left out by --exclude",
  LINK: "a link, which is not followed",
});

const isDocumentLike = filePath => MARKDOWN_PATTERN.test(filePath) || OTHER_DOCUMENT_PATTERN.test(filePath);

const isWalkedFolder = name => !name.startsWith(HIDDEN_NAME_MARK) && !isAFolderNeverWalked(name);

function listFilesOnDisk(folder) {
  return fs.readdirSync(folder, { withFileTypes: true }).flatMap(entry => {
    const entryPath = path.join(folder, entry.name);
    if (!entry.isDirectory()) return [entryPath];
    return isWalkedFolder(entry.name) ? listFilesOnDisk(entryPath) : [];
  });
}

const liesInAWalkedFolder = (folder, filePath) => path.relative(folder, path.dirname(filePath)).split(path.sep).filter(Boolean).every(isWalkedFolder);

function listFilesGitDoesNotIgnore(workingTree, folder) {
  const listed = [...readTrackedPaths(workingTree), ...readUntrackedPaths(workingTree)];
  return [...new Set(listed)]
    .map(listedPath => path.join(workingTree, listedPath))
    .filter(filePath => liesInsideTheFolder(filePath, folder) && liesInAWalkedFolder(folder, filePath) && fs.lstatSync(filePath, { throwIfNoEntry: false }) !== undefined);
}

const isExcluded = (documentPath, pathInTheFolder, excluded) => excluded.map(convertToPathPrefix)
  .some(prefix => [documentPath, pathInTheFolder].some(given => given === prefix || given.startsWith(`${prefix}/`)));

function findReasonToLeaveOut(sourceRoot, documentPath) {
  const filePath = path.join(sourceRoot, documentPath);
  if (fs.lstatSync(filePath).isSymbolicLink()) return LeftOutReason.LINK;
  if (!MARKDOWN_PATTERN.test(documentPath)) return LeftOutReason.NOT_MARKDOWN;
  if (FIXED_FORM_NAME_PATTERN.test(path.basename(documentPath))) return LeftOutReason.FIXED_FORM;
  return isGeneratedFile(documentPath, readSourceLines(filePath)) ? LeftOutReason.GENERATED : null;
}

const readEnclosingFolder = given => {
  const enclosingFolder = path.posix.dirname(given);
  return enclosingFolder === "." ? "" : enclosingFolder;
};

function listFoldersFromTheTop(topFolder, filePath) {
  const folder = readEnclosingFolder(filePath);
  return folder === topFolder ? [folder] : [...listFoldersFromTheTop(topFolder, folder), folder];
}

function listFoldersWithTheirInnerAbstractions(topFolder, listedPaths, documentPaths) {
  const foldersWithDocuments = new Set(documentPaths.flatMap(documentPath => listFoldersFromTheTop(topFolder, documentPath)));
  const innerAbstractionsByFolderMap = new Map([...foldersWithDocuments].sort().map(folder => [folder, new Set()]));
  for (const listedPath of listedPaths) {
    const folders = listFoldersFromTheTop(topFolder, listedPath);
    folders.forEach((folder, depth) => {
      const subfolder = folders[depth + 1];
      innerAbstractionsByFolderMap.get(folder)?.add(subfolder === undefined ? listedPath : `${subfolder}/`);
    });
  }
  return [...innerAbstractionsByFolderMap].map(([folder, innerAbstractions]) => ({ path: folder, innerAbstractions: [...innerAbstractions].sort() }));
}

export function listDocumentsIn(folder, excluded) {
  const absoluteFolder = path.resolve(folder);
  const workingTree = findGitWorkingTree(absoluteFolder);
  const sourceRoot = workingTree ?? absoluteFolder;
  const files = workingTree === undefined ? listFilesOnDisk(absoluteFolder) : listFilesGitDoesNotIgnore(workingTree, absoluteFolder);
  const topFolder = convertToRepositoryPath(path.relative(sourceRoot, absoluteFolder));
  const documentLikePaths = files.map(filePath => convertToRepositoryPath(path.relative(sourceRoot, filePath))).filter(isDocumentLike).sort();

  const paths = [];
  const leftOut = [];
  const listedPaths = [];
  for (const documentPath of documentLikePaths) {
    if (isExcluded(documentPath, convertToRepositoryPath(path.relative(absoluteFolder, path.join(sourceRoot, documentPath))), excluded)) {
      leftOut.push({ path: documentPath, reason: LeftOutReason.EXCLUDED });
      continue;
    }
    listedPaths.push(documentPath);
    const reason = findReasonToLeaveOut(sourceRoot, documentPath);
    if (reason === null) paths.push(documentPath);
    else leftOut.push({ path: documentPath, reason });
  }
  return { sourceRoot, paths, leftOut, folders: listFoldersWithTheirInnerAbstractions(topFolder, listedPaths, paths) };
}
