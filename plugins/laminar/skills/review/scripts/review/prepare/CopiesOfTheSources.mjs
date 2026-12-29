import fs from "node:fs";
import path from "node:path";
import { SOURCE_HASHES_FILE } from "../../run-files/sources/SourceHashes.mjs";
import { liesInsideTheFolder } from "../../files/paths.mjs";
import { readJsonFileIfPresent } from "../../files/jsonFile.mjs";
import { MODE_OF_A_PRIVATE_FILE } from "../../files/privateFile.mjs";
import { RunFileStop } from "../../files/runFile.mjs";

export const FOLDER_OF_THE_COPIES = "source";

const NAME_TOO_LONG = "ENAMETOOLONG";

const readStateOf = givenPath => fs.lstatSync(givenPath, { throwIfNoEntry: false });

const listFoldersDownTo = (runFolder, folder) => {
  const steps = path.relative(runFolder, folder).split(path.sep).filter(Boolean);
  return steps.map((_, index) => path.join(runFolder, ...steps.slice(0, index + 1)));
};

const isAPlaceOf = ({ source, fromLine }) => typeof source === "string" && fromLine !== undefined;

function addLinesOfThePlaces(value, linesBySourceMap) {
  if (value === null || typeof value !== "object") return;
  if (isAPlaceOf(value)) {
    if (!linesBySourceMap.has(value.source)) linesBySourceMap.set(value.source, []);
    linesBySourceMap.get(value.source).push({ from: value.fromLine, to: value.toLine ?? value.fromLine });
    return;
  }
  for (const inner of Object.values(value)) addLinesOfThePlaces(inner, linesBySourceMap);
}

function keepOnlyTheLines(lines, keptSpans) {
  const kept = new Set(keptSpans.flatMap(({ from, to }) => Array.from({ length: Math.max(Math.min(to, lines.length) - from + 1, 0) }, (_, index) => from + index)));
  return lines.map((line, index) => (kept.has(index + 1) ? line : ""));
}

// The copies of the sources in the run folder, which the agents and the check of the lines read. sources.json names each copy, so only a copy of an earlier plan is ever deleted.
export class CopiesOfTheSources {
  #runFolder;
  #folder;

  constructor(runFolder) {
    this.#runFolder = path.resolve(runFolder);
    this.#folder = path.join(this.#runFolder, FOLDER_OF_THE_COPIES);
  }

  // After a second extract or a second plan no copy of the first one stays.
  removeTheEarlierCopies() {
    const hashesFile = path.join(this.#runFolder, SOURCE_HASHES_FILE);
    const { sourceHashes = [] } = readJsonFileIfPresent(hashesFile, {});
    for (const { sourceFile } of sourceHashes) if (this.#isACopy(sourceFile)) fs.rmSync(sourceFile, { force: true });
    fs.rmSync(hashesFile, { force: true });
  }

  // A file outside the change is copied with the lines that the run names, and its other lines are empty, so no secret of a file that nobody reviews leaves it and each line keeps its number. Gives the paths of the sources whose name is too long for a copy: the review goes on without them.
  write(linesBySourcePathMap, { isInTheChange, content }) {
    const namedSpansBySourceMap = new Map();
    addLinesOfThePlaces(content, namedSpansBySourceMap);
    this.#createTheFolder(this.#folder);
    const isCopied = ([sourcePath, lines]) => this.#writeCopyWhereTheNameFits(sourcePath, isInTheChange(sourcePath) ? lines : keepOnlyTheLines(lines, namedSpansBySourceMap.get(sourcePath) ?? []));
    return [...linesBySourcePathMap].filter(source => !isCopied(source)).map(([sourcePath]) => sourcePath);
  }

  #isACopy(file) {
    return liesInsideTheFolder(file, this.#folder) && file !== this.#folder && this.#findRedirectOnTheWayTo(path.dirname(file)) === undefined;
  }

  #writeCopyWhereTheNameFits(sourcePath, lines) {
    try {
      this.#writeCopy(sourcePath, lines);
      return true;
    } catch (error) {
      if (error.code !== NAME_TOO_LONG) throw error;
      return false;
    }
  }

  #writeCopy(sourcePath, lines) {
    const copyPath = path.join(this.#folder, ...sourcePath.split("/"));
    if (!liesInsideTheFolder(copyPath, this.#folder)) throw new RunFileStop(`the source ${sourcePath} leads out of the run folder, so the review copies nothing`);
    this.#createTheFolder(path.dirname(copyPath));
    if (readStateOf(copyPath) !== undefined) throw new RunFileStop(`${copyPath} stands already and is no copy of this review; give --run a new folder`);
    fs.writeFileSync(copyPath, lines.join("\n"), { mode: MODE_OF_A_PRIVATE_FILE, flag: "wx" });
  }

  #createTheFolder(folder) {
    const redirect = this.#findRedirectOnTheWayTo(folder);
    if (redirect !== undefined) throw new RunFileStop(`${redirect} is a link, and a copy written through it would change the folder it leads to; give --run a new folder`);
    fs.mkdirSync(folder, { recursive: true });
  }

  #findRedirectOnTheWayTo(folder) {
    return listFoldersDownTo(this.#runFolder, folder).find(given => readStateOf(given)?.isSymbolicLink());
  }
}
