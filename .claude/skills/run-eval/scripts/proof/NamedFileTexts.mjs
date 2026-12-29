import fs from "node:fs";
import path from "node:path";
import { GIVEN_FILE_FOLDER } from "../../../../../plugins/laminar/skills/review/scripts/ask/GivenFiles.mjs";

export const RUN_FOLDER_WORD = "<run>";

const FORMER_FOLDER_OF_THE_JUDGE_FILES = "code-under-review";

const FOLDERS_OF_THE_NAMED_FILES = Object.freeze([GIVEN_FILE_FOLDER, FORMER_FOLDER_OF_THE_JUDGE_FILES, "screen-batches", "refute", "verify", "questions"]);

const IO_SUMMARY_FILE = "io-summary.md";

const isGivenToAnAgent = file => file === IO_SUMMARY_FILE || FOLDERS_OF_THE_NAMED_FILES.some(folder => file.startsWith(`${folder}/`));

const escapeForAPattern = text => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const createPathPattern = writtenPath => new RegExp(`${escapeForAPattern(writtenPath)}(?:/([\\w./-]*[\\w-]))?`, "g");

const isAFile = filePath => fs.existsSync(filePath) && fs.statSync(filePath).isFile();

// The review of today names a file by the number of its call and the engine by the hash of its text, so a message is compared with the text of each named file in the place of its path.
export class NamedFileTexts {
  constructor(folders, writtenPaths = []) {
    this.folders = folders;
    this.pathPatterns = [...new Set([...writtenPaths, ...folders])].sort((left, right) => right.length - left.length).map(createPathPattern);
  }

  expand(text) {
    return this.pathPatterns.reduce((expanded, pathPattern) => expanded.replace(pathPattern, (_, file) => this.formatNamedPath(file)), text);
  }

  formatNamedPath(file) {
    if (file === undefined) return RUN_FOLDER_WORD;
    // A question on a patch names the folder of the judge files as the root of the search.
    if (file === FORMER_FOLDER_OF_THE_JUDGE_FILES) return `${RUN_FOLDER_WORD}/${GIVEN_FILE_FOLDER}`;

    const folder = isGivenToAnAgent(file) ? this.folders.find(each => isAFile(path.join(each, file))) : undefined;
    if (folder === undefined) return `${RUN_FOLDER_WORD}/${file}`;
    return `${RUN_FOLDER_WORD}/ holding {{\n${this.expand(fs.readFileSync(path.join(folder, file), "utf8").trimEnd())}\n}}`;
  }
}
