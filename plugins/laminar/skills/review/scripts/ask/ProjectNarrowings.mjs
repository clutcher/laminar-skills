import fs from "node:fs";
import path from "node:path";
import { convertToIdSegment } from "../abstractions/AbstractionIds.mjs";
import { ProjectNarrowingStop } from "./ProjectNarrowingStop.mjs";
import { EnclosingChains } from "../abstractions/EnclosingChains.mjs";
import { readConventionsPaths } from "../files/ConventionsPaths.mjs";

export const CONVENTIONS_FOLDER = ".claude/rules/conventions";

const MARKDOWN_FILE_PATTERN = /\.md$/i;

const NARROWS_LINE_PATTERN = /^\s*-\s*Narrows:\s*(.*)$/;

const NARROWS_FORM_PATTERN = /^(\S+) leaves out (?:under `([^`]*)`|(.+))$/;

const QUOTED_NAMES_PATTERN = /^"[^"]*"(?:, "[^"]*")*$/;

const QUOTED_NAME_PATTERN = /"([^"]*)"/g;

const ABSTRACTION_ID_PREFIX_PATTERN = /^[^:/]+:\/.+$/;

const GLOB_PIECE_PATTERN = /\*\*\/|\*\*|\*|\?|\{[^}]*\}|[.+^$()|[\]\\]/g;

const NARROWING_FORM_HINT = '"- Narrows: <check id> leaves out \\"<name>\\"[, \\"<name>\\"]" or "- Narrows: <check id> leaves out under `<id prefix>`"';

const convertToForwardSlashes = filePath => filePath.split(path.sep).join("/");

function listMarkdownFiles(folder) {
  if (!fs.existsSync(folder)) return [];
  return fs.readdirSync(folder, { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name))
    .flatMap(entry => {
      const entryPath = path.join(folder, entry.name);
      if (entry.isDirectory()) return listMarkdownFiles(entryPath);
      return entry.isFile() && MARKDOWN_FILE_PATTERN.test(entry.name) ? [entryPath] : [];
    });
}

function convertTheGlobPiece(piece) {
  if (piece === "**/") return "(?:.*/)?";
  if (piece === "**") return ".*";
  if (piece === "*") return "[^/]*";
  if (piece === "?") return "[^/]";
  if (piece.startsWith("{")) return `(?:${piece.slice(1, -1).split(",").map(choice => choice.replace(GLOB_PIECE_PATTERN, convertTheGlobPiece)).join("|")})`;
  return `\\${piece}`;
}

const createTheGlobPattern = glob => new RegExp(`^${glob.replace(GLOB_PIECE_PATTERN, convertTheGlobPiece)}$`);

const isCoveredByTheGlobs = (sourcePath, globs) => globs.length === 0 || globs.some(glob => createTheGlobPattern(glob).test(sourcePath));

function refuseTheLine(conventionsFile, lineNumber, reason) {
  throw new ProjectNarrowingStop(`${conventionsFile}:${lineNumber} ${reason}`);
}

function readAbstractionNames(conventionsFile, lineNumber, namesText) {
  if (!QUOTED_NAMES_PATTERN.test(namesText)) refuseTheLine(conventionsFile, lineNumber, `lists names that stand not in double quotes, separated by a comma and a space, or names neither a name nor a prefix; the form is ${NARROWING_FORM_HINT}`);
  const names = [...namesText.matchAll(QUOTED_NAME_PATTERN)].map(match => match[1]);
  if (names.some(name => name.trim() === "")) refuseTheLine(conventionsFile, lineNumber, "lists an empty name, which would leave out no abstraction the line names");
  return names;
}

function readAbstractionIdPrefix(conventionsFile, lineNumber, prefixText) {
  const prefix = prefixText.replace(/\/+$/, "");
  if (ABSTRACTION_ID_PREFIX_PATTERN.exec(prefix) === null) {
    refuseTheLine(conventionsFile, lineNumber, `gives the prefix "${prefixText}", which holds no segment below the root of a tree, so it covers every abstraction of the tree and turns the check off; a prefix starts as an id does and names 1 segment or more after ":/"`);
  }
  return prefix;
}

function readNarrowingLine(conventionsFile, lineNumber, lineText, checks) {
  const form = NARROWS_FORM_PATTERN.exec(lineText);
  if (form === null) refuseTheLine(conventionsFile, lineNumber, `is no narrowing; the form is ${NARROWING_FORM_HINT}`);
  const [, checkId, prefixText, namesText] = form;
  if (!checks.some(check => check.id === checkId)) refuseTheLine(conventionsFile, lineNumber, `names the check id "${checkId}", which no script of a failure declares; a check id holds the marker and the name, such as PF/misleadingName`);
  return {
    checkId,
    abstractionNames: namesText === undefined ? [] : readAbstractionNames(conventionsFile, lineNumber, namesText),
    abstractionIdPrefix: prefixText === undefined ? "" : readAbstractionIdPrefix(conventionsFile, lineNumber, prefixText),
    conventionsFile,
  };
}

function readNarrowingsOfTheFile(conventionsFile, text, sourcePath, checks) {
  const lines = text.split(/\r?\n/);
  const holdsANarrowing = lines.some(line => NARROWS_LINE_PATTERN.test(line));
  if (!holdsANarrowing || !isCoveredByTheGlobs(sourcePath, readConventionsPaths(conventionsFile, text))) return [];

  const narrowings = [];
  lines.forEach((line, index) => {
    const narrows = NARROWS_LINE_PATTERN.exec(line);
    if (narrows !== null) narrowings.push({ ...readNarrowingLine(conventionsFile, index + 1, narrows[1].trim(), checks), line: line.trim() });
  });
  return narrowings;
}

export function readScopeNarrowings(projectRoot, sourcePath, checks) {
  const conventionsFolder = path.join(projectRoot, ...CONVENTIONS_FOLDER.split("/"));
  return listMarkdownFiles(conventionsFolder).flatMap(file => {
    const conventionsFile = convertToForwardSlashes(path.relative(projectRoot, file));
    return readNarrowingsOfTheFile(conventionsFile, fs.readFileSync(file, "utf8"), convertToForwardSlashes(sourcePath), checks);
  });
}

export function listNarrowingsWhosePrefixMatchesNothing(narrowings, abstractions) {
  const enclosingChains = new EnclosingChains(abstractions);
  const matchesNothing = prefix => !abstractions.some(({ id }) => enclosingChains.isUnderPrefix(id, prefix));
  return narrowings.filter(({ abstractionIdPrefix }) => abstractionIdPrefix !== "" && matchesNothing(abstractionIdPrefix));
}

const isTheAbstractionNamed = (abstraction, abstractionNames) => abstractionNames.some(name => convertToIdSegment(name) === convertToIdSegment(abstraction.name));

const isLeftOutByTheNarrowing = (abstraction, narrowing, enclosingChains) =>
  narrowing.abstractionIdPrefix === "" ? isTheAbstractionNamed(abstraction, narrowing.abstractionNames) : enclosingChains.isUnderPrefix(abstraction.id, narrowing.abstractionIdPrefix);

export function findNarrowingThatLeavesOutTheAbstraction(abstraction, checkId, narrowings, enclosingChains) {
  return narrowings.find(narrowing => narrowing.checkId === checkId && isLeftOutByTheNarrowing(abstraction, narrowing, enclosingChains));
}
