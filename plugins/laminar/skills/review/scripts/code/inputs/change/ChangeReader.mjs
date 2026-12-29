import fs from "node:fs";
import path from "node:path";
import { resolveAbsolutePath, joinFilesystemPath, convertToRepositoryPath, convertToPathPrefix } from "../../../files/paths.mjs";
import { ChangedFile, FILE_STATUS, Hunk } from "./Hunk.mjs";
import { runNoIndexDiff, runWithDiffDrivers } from "./DiffDrivers.mjs";
import { PLAIN_PATCH_OPTIONS, readGitOutputOrFail, readTopFolderOf, runGitProcess } from "../repository/GitCommands.mjs";
import { movesAmong } from "./MovedFiles.mjs";
import { readUntrackedPaths } from "../repository/TrackedFiles.mjs";
import { joinLinesAsFileText } from "../source/SourceText.mjs";

export const CHANGE_MODES = Object.freeze({ REPOSITORY: "REPOSITORY", PATCH: "PATCH", SHAPE: "SHAPE", DOCUMENT: "DOCUMENT" });

const MODES_THAT_READ_THE_FILES = new Set([CHANGE_MODES.REPOSITORY, CHANGE_MODES.DOCUMENT]);

export const chooseRepositoryToRead = (mode, repository) => (MODES_THAT_READ_THE_FILES.has(mode) && repository ? repository : null);

export const findRepositoryToRead = change => chooseRepositoryToRead(change.mode, change.repository);

const DIFF_HEADER_START = "diff --git ";
const OLD_PATH_PREFIX = "a/";
const NEW_PATH_PREFIX = "b/";
const QUOTED_PATH_PIECE_PATTERN = /\\([0-7]{3}|[\s\S])|([^\\"]+)/y;
const BYTE_BY_ESCAPE_LETTER_MAP = Object.freeze({ a: 7, b: 8, t: 9, n: 10, v: 11, f: 12, r: 13 });

const readEscapedBytes = escaped => /^[0-7]{3}$/.test(escaped)
  ? [parseInt(escaped, 8)]
  : [BYTE_BY_ESCAPE_LETTER_MAP[escaped] ?? escaped.charCodeAt(0)];

function readQuotedText(text) {
  const bytes = [];
  let end = 1;
  QUOTED_PATH_PIECE_PATTERN.lastIndex = end;
  for (let piece = QUOTED_PATH_PIECE_PATTERN.exec(text); piece; piece = QUOTED_PATH_PIECE_PATTERN.exec(text)) {
    bytes.push(...(piece[1] === undefined ? Buffer.from(piece[2], "utf8") : readEscapedBytes(piece[1])));
    end = QUOTED_PATH_PIECE_PATTERN.lastIndex;
  }
  return text[end] === '"' ? { value: Buffer.from(bytes).toString("utf8"), rest: text.slice(end + 1) } : null;
}

const readPathField = text => (text.startsWith('"') ? readQuotedText(text)?.value ?? null : text.trim());

function splitUnquotedHalves(rest) {
  const middle = (rest.length - 1) / 2;
  const isSplitInTwoSamePaths = Number.isInteger(middle) && rest.startsWith(OLD_PATH_PREFIX) && rest.startsWith(` ${NEW_PATH_PREFIX}`, middle)
    && rest.slice(OLD_PATH_PREFIX.length, middle) === rest.slice(middle + 1 + NEW_PATH_PREFIX.length);
  return isSplitInTwoSamePaths ? [rest.slice(0, middle), rest.slice(middle + 1)] : null;
}

function splitQuotedPaths(rest) {
  if (rest.startsWith('"')) {
    const oldPath = readQuotedText(rest);
    return oldPath && oldPath.rest.startsWith(" ") ? [oldPath.value, readPathField(oldPath.rest.slice(1))] : null;
  }
  const quotedNewPathAt = rest.indexOf(' "');
  return quotedNewPathAt >= 0 ? [rest.slice(0, quotedNewPathAt), readPathField(rest.slice(quotedNewPathAt + 1))] : null;
}

function splitAtTheFirstNewPrefix(rest) {
  const split = /^(a\/.*?) (b\/.*)$/.exec(rest);
  return split ? [split[1], split[2]] : null;
}

const removePrefix = (given, prefix) => (given && given.startsWith(prefix) ? given.slice(prefix.length) : null);

function readHeaderPaths(line) {
  const rest = line.slice(DIFF_HEADER_START.length);
  const [oldPath, newPath] = splitUnquotedHalves(rest) || splitQuotedPaths(rest) || splitAtTheFirstNewPrefix(rest) || [];
  const paths = { oldPath: removePrefix(oldPath, OLD_PATH_PREFIX), newPath: removePrefix(newPath, NEW_PATH_PREFIX) };
  return paths.oldPath && paths.newPath ? paths : null;
}

function startChangedFile(line) {
  const paths = readHeaderPaths(line);
  if (!paths) {
    console.error(`extract: the paths of the diff header ${JSON.stringify(line)} could not be read, so that file is left out`);
    return null;
  }
  return new ChangedFile(paths.newPath, paths.oldPath === paths.newPath ? null : paths.oldPath, FILE_STATUS.CHANGED);
}

const HUNK_HEADER_PATTERN = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@ ?(.*)$/;

function parseDiff(text) {
  const files = [];
  let current = null;
  let hunk = null;
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith(DIFF_HEADER_START)) {
      current = startChangedFile(line);
      if (current) files.push(current);
      hunk = null;
      continue;
    }
    if (!current) continue;
    if (line.startsWith("new file mode")) { current.status = FILE_STATUS.CREATED; current.oldPath = null; }
    else if (line.startsWith("deleted file mode")) { current.status = FILE_STATUS.REMOVED; current.oldPath = null; }
    else if (line.startsWith("rename from")) { current.status = FILE_STATUS.RENAMED; current.oldPath = readPathField(line.slice("rename from ".length)) ?? current.oldPath; }
    else if (line.startsWith("rename to")) current.path = readPathField(line.slice("rename to ".length)) ?? current.path;
    else if (!hunk && line === "--- /dev/null" && current.status === FILE_STATUS.CHANGED) { current.status = FILE_STATUS.CREATED; current.oldPath = null; }
    const hunkHeader = HUNK_HEADER_PATTERN.exec(line);
    if (hunkHeader) {
      hunk = new Hunk(parseInt(hunkHeader[1], 10), hunkHeader[2] === undefined ? 1 : parseInt(hunkHeader[2], 10), (hunkHeader[3] || "").trim());
      current.hunks.push(hunk);
      continue;
    }
    if (!hunk) continue;
    if (line.startsWith("+") && !line.startsWith("+++")) hunk.addAddedLine(line.slice(1));
    else if (line.startsWith("-") && !line.startsWith("---")) hunk.addRemovedLine(line.slice(1));
    else if (line.startsWith(" ")) hunk.addContextLine(line.slice(1));
    else if (line === "" && !hunk.holdsEveryNewLine) hunk.addContextLine("");
  }
  for (const file of files) file.hunks = file.hunks.filter(hunk => hunk.holdsChange());
  return files;
}

const REBUILT_FILE_PATTERN = /^after\/(\d+)\b/;

const readExtension = filePath => path.posix.extname(filePath).toLowerCase();


const stageEachMoveNumbered = moves => (before, after) => moves.forEach(({ removed, created }, number) => {
  fs.writeFileSync(path.join(before, `${number}${readExtension(removed.path)}`), joinLinesAsFileText(removed.lines));
  fs.writeFileSync(path.join(after, `${number}${readExtension(created.path)}`), joinLinesAsFileText(created.lines));
});

const parseTheMoveNumberOf = rebuiltPath => parseInt(REBUILT_FILE_PATTERN.exec(rebuiltPath)[1], 10);

const parseHunksByMoveNumber = output => new Map(parseDiff(output).map(file => [parseTheMoveNumberOf(file.path), file.hunks]));

function rebuildHunks(moves) {
  const wholeFile = `-U${Math.max(...moves.map(({ created }) => created.lines.length), 1)}`;
  const output = runNoIndexDiff("laminar-moves-", stageEachMoveNumbered(moves), [wholeFile]);
  if (output === null) return null;
  const hunksByNumberMap = parseHunksByMoveNumber(output);
  return moves.map((move, number) => hunksByNumberMap.get(number) || []);
}

const createShownFile = (file, linesOf) => ({ path: file.path, lines: file.hunks.flatMap(linesOf) });

function pairUnnamedMoves(files) {
  const removed = files.filter(file => file.status === FILE_STATUS.REMOVED).map(file => createShownFile(file, hunk => hunk.removedLines));
  const created = files.filter(file => file.status === FILE_STATUS.CREATED).map(file => createShownFile(file, hunk => hunk.addedLines));
  const found = removed.length && created.length ? movesAmong(removed, created) : [];
  if (!found.length) return files;
  const moves = found.map(({ from, to }) => ({ removed: removed.find(file => file.path === from), created: created.find(file => file.path === to) }));
  const hunks = rebuildHunks(moves);
  if (!hunks) return files;
  moves.forEach(({ removed: { path: oldPath }, created: { path: newPath } }, number) => {
    const file = files.find(file => file.path === newPath);
    Object.assign(file, { status: FILE_STATUS.RENAMED, oldPath, hunks: hunks[number] });
  });
  const movedAway = new Set(moves.map(({ removed: { path: oldPath } }) => oldPath));
  return files.filter(file => !(file.status === FILE_STATUS.REMOVED && movedAway.has(file.path)));
}

function formatWholeFileAsDiff(repository, relative) {
  const lines = fs.readFileSync(joinFilesystemPath(repository, relative), "utf8").split(/\r?\n/);
  if (lines.length && lines[lines.length - 1] === "") lines.pop();
  return `diff --git a/${relative} b/${relative}\nnew file mode 100644\n@@ -0,0 +1,${lines.length} @@\n${lines.map(line => "+" + line).join("\n")}`;
}

function formatNamedFilesAsDiff(repository, given) {
  const fileDiffs = [];
  const walk = directory => {
    for (const dirent of fs.readdirSync(directory, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      if (dirent.isDirectory()) { if (!dirent.name.startsWith(".")) walk(path.join(directory, dirent.name)); }
      else fileDiffs.push(formatWholeFileAsDiff(repository, convertToRepositoryPath(path.relative(repository, path.join(directory, dirent.name)))));
    }
  };
  for (const name of given) {
    const absolute = path.join(repository, name);
    let stats;
    try { stats = fs.statSync(absolute); } catch { continue; }
    if (stats.isDirectory()) walk(absolute);
    else if (stats.isFile()) fileDiffs.push(formatWholeFileAsDiff(repository, convertToRepositoryPath(path.relative(repository, absolute))));
  }
  return fileDiffs.join("\n");
}

const NO_INDEX_DIFFERENCE_STATUSES = Object.freeze([0, 1]);

function listUntrackedFilesAmong(top, namedFiles) {
  const untracked = readUntrackedPaths(top, namedFiles);
  if (untracked === null) throw new Error(`git ls-files --others failed in ${top}`);
  return new Set(untracked);
}

function readCreatedFileDiff(top, driverArgs, created) {
  const finished = runGitProcess([...driverArgs, "diff", "--no-index", ...PLAIN_PATCH_OPTIONS, "-U0", "--no-color", "--", "/dev/null", created], top);
  if (finished.error || !NO_INDEX_DIFFERENCE_STATUSES.includes(finished.status)) throw new Error(`git diff --no-index of ${created} failed: ${(finished.stderr || "").trim()}`);
  return finished.stdout;
}

// The untracked files come as created files by --no-index, because an intent-to-add would be a git write.
function formatUncommittedFilesAsDiff(top, namedFiles) {
  const untracked = listUntrackedFilesAmong(top, namedFiles);
  const tracked = namedFiles.filter(given => !untracked.has(given));
  return runWithDiffDrivers(driverArgs => {
    const trackedDiff = tracked.length ? readGitOutputOrFail([...driverArgs, "diff", "HEAD", ...PLAIN_PATCH_OPTIONS, "--no-relative", "-U0", "--no-color", "--find-renames", "--", ...tracked], top) : "";
    return [trackedDiff, ...[...untracked].map(created => readCreatedFileDiff(top, driverArgs, created))].join("\n");
  });
}

const isUnderPrefix = (filePath, prefix) => Boolean(prefix) && (filePath === prefix || filePath.startsWith(`${prefix}/`));

const isExcluded = (filePath, excluded) => excluded.some(given => isUnderPrefix(filePath, convertToPathPrefix(given)));

function isTheSameFolder(left, right) {
  try { return fs.realpathSync(left) === fs.realpathSync(right); } catch { return false; }
}

function findTheFolderOfDiffPaths(repository) {
  const top = readTopFolderOf(repository);
  return top && !isTheSameFolder(top, repository) ? top : repository;
}

function chooseTheModeFor(repository, files, treeReason) {
  if (!repository) return { mode: CHANGE_MODES.PATCH, reason: "no tree was given" };
  if (!readTopFolderOf(repository)) return { mode: CHANGE_MODES.PATCH, reason: "the target is not a git working tree" };
  const missing = files.filter(file => file.existsAfterTheChange && !fs.existsSync(joinFilesystemPath(repository, file.path)));
  if (missing.length) return { mode: CHANGE_MODES.PATCH, reason: `${missing.length} path(s) of the change are not in the tree` };
  return { mode: CHANGE_MODES.REPOSITORY, reason: treeReason || "the tree holds every path of the change" };
}

export class ChangeReader {
  constructor(repository, diffText, excluded, treeReason = null) {
    const parsed = parseDiff(diffText);
    this.repository = repository;
    this.excluded = parsed.filter(file => isExcluded(file.path, excluded)).map(file => file.path);
    this.files = parsed.filter(file => !this.excluded.includes(file.path));
    const { mode, reason } = chooseTheModeFor(repository, this.files, treeReason);
    this.mode = mode;
    this.modeReason = reason;
    this.namesWholeFiles = false;
    this.listsUntrackedFiles = false;
    this.readTheWholeFiles();
  }

  static createFromRevisions(repository, revisions, namedFiles, excluded, headTree = null) {
    const text = runWithDiffDrivers(driverArgs => {
      const args = [...driverArgs, "diff", ...PLAIN_PATCH_OPTIONS, "--no-relative", "-U0", "--no-color", "--find-renames"];
      if (revisions) args.push(revisions);
      if (namedFiles.length) args.push("--", ...namedFiles);
      return readGitOutputOrFail(args, repository);
    });
    return headTree ? new ChangeReader(headTree.folder, text, excluded, headTree.reason) : new ChangeReader(findTheFolderOfDiffPaths(repository), text, excluded);
  }

  static createFromNamedFiles(repository, namedFiles, excluded) {
    const reader = new ChangeReader(repository, formatNamedFilesAsDiff(repository, namedFiles), excluded);
    reader.namesWholeFiles = true;
    return reader;
  }

  static createFromPatch(patchFile, repository, excluded) {
    const reader = new ChangeReader(repository, fs.readFileSync(patchFile, "utf8"), excluded);
    reader.files = pairUnnamedMoves(reader.files);
    return reader;
  }

  // The named files are relative to the top folder; the search of this change also lists the untracked files, so it reaches the uncommitted files of earlier migration groups.
  static createFromUncommittedFiles(top, namedFiles, excluded) {
    const reader = new ChangeReader(top, formatUncommittedFilesAsDiff(top, namedFiles), excluded);
    reader.files = pairUnnamedMoves(reader.files);
    reader.listsUntrackedFiles = true;
    return reader;
  }

  static readBackFrom(saved) {
    const reader = Object.create(ChangeReader.prototype);
    Object.assign(reader, {
      repository: saved.repository,
      excluded: [...saved.excluded],
      files: saved.files.map(ChangedFile.createFromJSON),
      mode: saved.mode,
      modeReason: saved.modeReason,
      namesWholeFiles: saved.namesWholeFiles,
      listsUntrackedFiles: Boolean(saved.listsUntrackedFiles),
    });
    reader.readTheWholeFiles();
    return reader;
  }

  toJSON() {
    return {
      repository: this.repository,
      excluded: this.excluded,
      mode: this.mode,
      modeReason: this.modeReason,
      namesWholeFiles: this.namesWholeFiles,
      ...(this.listsUntrackedFiles ? { listsUntrackedFiles: true } : {}),
      files: this.files.map(file => file.toJSON()),
    };
  }

  readTheWholeFiles() {
    if (this.mode === CHANGE_MODES.REPOSITORY) for (const file of this.files) file.lines = this.readFileLines(file.path);
  }

  readAddedLinesByPath() {
    return new Map(this.files.map(file => [file.path, file.collectAddedLineNumbers()]));
  }

  readFileLines(relative) {
    if (!this.repository) return null;
    try { return fs.readFileSync(joinFilesystemPath(this.repository, relative), "utf8").split(/\r?\n/); } catch { return null; }
  }

  get hunkCount() {
    return this.files.reduce((total, file) => total + file.hunks.length, 0);
  }

  get target() {
    return this.repository ? resolveAbsolutePath(this.repository) : null;
  }
}
