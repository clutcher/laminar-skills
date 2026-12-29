import { constants } from "node:buffer";
import fs from "node:fs";
import { readRunFileText, RunFileStop } from "./runFile.mjs";

const INDENT = " ";
const FLUSH_LENGTH = 1 << 20;

class FileTooLongStop extends RunFileStop {}

class BufferedFileWriter {
  constructor(descriptor, mostCharacters = Number.POSITIVE_INFINITY) {
    this.descriptor = descriptor;
    this.charactersLeft = mostCharacters;
    this.pending = [];
    this.length = 0;
  }

  push(text) {
    this.pending.push(text);
    this.length += text.length;
    this.charactersLeft -= text.length;
    if (this.charactersLeft < 0) throw new FileTooLongStop();
    if (this.length >= FLUSH_LENGTH) this.flush();
  }

  flush() {
    if (this.pending.length) fs.writeSync(this.descriptor, this.pending.join(""));
    this.pending = [];
    this.length = 0;
  }
}

const isLeftOut = value => value === undefined || typeof value === "function" || typeof value === "symbol";

const convertToJsonValue = (value, key) => (value !== null && typeof value === "object" && typeof value.toJSON === "function" ? value.toJSON(key) : value);

const isAContainer = value => value !== null && typeof value === "object";

function pushArray(chunks, array, depth) {
  if (!array.length) { chunks.push("[]"); return; }
  const inner = INDENT.repeat(depth + 1);
  chunks.push("[");
  array.forEach((element, index) => {
    const value = convertToJsonValue(element, String(index));
    chunks.push(`${index ? "," : ""}\n${inner}`);
    if (isLeftOut(value)) chunks.push("null");
    else pushValue(chunks, value, depth + 1);
  });
  chunks.push(`\n${INDENT.repeat(depth)}]`);
}

function pushObject(chunks, object, depth) {
  const keptPairs = Object.keys(object)
    .map(key => [key, convertToJsonValue(object[key], key)])
    .filter(([, value]) => !isLeftOut(value));
  if (!keptPairs.length) { chunks.push("{}"); return; }
  const inner = INDENT.repeat(depth + 1);
  chunks.push("{");
  keptPairs.forEach(([key, value], index) => {
    chunks.push(`${index ? "," : ""}\n${inner}${JSON.stringify(key)}: `);
    pushValue(chunks, value, depth + 1);
  });
  chunks.push(`\n${INDENT.repeat(depth)}}`);
}

function pushValue(chunks, value, depth) {
  if (!isAContainer(value)) { chunks.push(JSON.stringify(value)); return; }
  if (Array.isArray(value)) pushArray(chunks, value, depth);
  else pushObject(chunks, value, depth);
}

export function readJsonFile(filePath) {
  const text = readRunFileText(filePath);
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new RunFileStop(`cannot parse ${filePath} as JSON: ${error.message}`);
  }
}

export const createPropertyWhenNotEmpty = (key, list) => (list.length ? { [key]: list } : {});

export const readJsonFileIfPresent = (filePath, absent) => (fs.existsSync(filePath) ? readJsonFile(filePath) : absent);

export function writeJsonFile(filePath, value, mostCharacters) {
  const descriptor = fs.openSync(filePath, "w");
  try {
    const chunks = new BufferedFileWriter(descriptor, mostCharacters);
    pushValue(chunks, convertToJsonValue(value, ""), 0);
    chunks.flush();
  } finally {
    fs.closeSync(descriptor);
  }
}

// Node reads a file as 1 text of a limited length. A longer file would stop the first reader, after the user paid for answers, so the writer stops first and leaves the file empty.
export function writeJsonFileThatCanBeRead(filePath, value, wordsOfTheStop, mostCharacters = constants.MAX_STRING_LENGTH) {
  try {
    writeJsonFile(filePath, value, mostCharacters);
  } catch (error) {
    if (!(error instanceof FileTooLongStop)) throw error;
    fs.writeFileSync(filePath, "");
    throw new RunFileStop(wordsOfTheStop);
  }
}
