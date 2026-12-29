import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { makeFilePrivate } from "../files/privateFile.mjs";
import { AskStop } from "./AskStop.mjs";

export const GIVEN_FILE_FOLDER = "given-files";

const PATH_OF_A_GIVEN_FILE = new RegExp(`((?:/|[A-Za-z]:/)[^\\n]*?)/${GIVEN_FILE_FOLDER}/[0-9a-f]{64}\\.md`);

export const writeWithSlashes = filePath => filePath.replace(/\\/g, "/");

// The run folder whose given file a message names, or undefined where it names none.
export const findRunFolderOfTheMessage = message => PATH_OF_A_GIVEN_FILE.exec(message)?.[1];

// The name of a file is the hash of its text, so 2 checks never write over each other's file, and a changed text gives another message and another call.
export class GivenFiles {
  #writtenPaths = new Set();

  constructor(runFolder) {
    this.runFolder = path.resolve(runFolder);
    this.folder = path.join(this.runFolder, GIVEN_FILE_FOLDER);
  }

  writeTheText(text) {
    const fileName = `${crypto.createHash("sha256").update(text).digest("hex")}.md`;
    this.#writeFileOnce(path.join(this.folder, fileName), text);
    return writeWithSlashes(`${this.folder}/${fileName}`);
  }

  // Each command makes the messages of a stage several times, and the text behind a path never changes.
  #writeFileOnce(filePath, text) {
    if (this.#writtenPaths.has(filePath)) return;
    fs.mkdirSync(this.folder, { recursive: true });
    makeFilePrivate(filePath);
    fs.writeFileSync(filePath, text);
    this.#writtenPaths.add(filePath);
  }
}

// The files that 1 call names beside its own file, such as a long list of places. An agent finds such a file only where the message or another file of the call names it.
export class FilesBesideTheMessage {
  #givenFiles;
  #textByPathMap = new Map();

  constructor(givenFiles) {
    this.#givenFiles = givenFiles;
  }

  writeFileBeside(text) {
    if (typeof text !== "string") throw new AskStop("given.writeFileBeside takes the text of a file");
    if (this.#givenFiles === undefined) throw new AskStop("given.writeFileBeside writes a file, and there is no run folder to write it into");
    const filePath = this.#givenFiles.writeTheText(text);
    this.#textByPathMap.set(filePath, text);
    return filePath;
  }

  findFileThatNothingNames(texts) {
    const everyText = [...texts, ...this.#textByPathMap.values()];
    return [...this.#textByPathMap.keys()].find(filePath => !everyText.some(text => text.includes(filePath)));
  }
}
