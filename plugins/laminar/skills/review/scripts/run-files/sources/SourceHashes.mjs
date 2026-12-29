import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { readJsonFile, readJsonFileIfPresent, writeJsonFile } from "../../files/jsonFile.mjs";
import { ABSTRACTIONS_FILE } from "../../abstractions/Abstraction.mjs";
import { isPlainObject } from "../../collections/PlainObject.mjs";
import { AskStop } from "../../ask/AskStop.mjs";

export const SOURCE_HASHES_FILE = "sources.json";

const SHA256_PATTERN = /^[0-9a-f]{64}$/;

function createSourceHash(sourceFile) {
  if (!fs.existsSync(sourceFile)) throw new AskStop(`the source ${sourceFile} does not exist`);
  return crypto.createHash("sha256").update(fs.readFileSync(sourceFile)).digest("hex");
}

export function writeSourceHashes(runFolder, sourcesWithNoCopy = []) {
  const { sourceRoot, sources } = readJsonFile(path.join(runFolder, ABSTRACTIONS_FILE));
  const copied = sources.filter(source => !sourcesWithNoCopy.includes(source.path));
  return writeHashesOfTheFiles(runFolder, copied.map(source => path.resolve(runFolder, sourceRoot, source.path)), sourcesWithNoCopy);
}

// A source whose name is too long for a copy in the run folder, which the plan names here.
export const readSourcesWithNoCopy = runFolder => readJsonFileIfPresent(path.join(runFolder, SOURCE_HASHES_FILE), {}).sourcesWithNoCopy ?? [];

export function writeHashOfTheOutlinedSource(runFolder, sourceFile) {
  return writeHashesOfTheFiles(runFolder, [sourceFile]);
}

function writeHashesOfTheFiles(runFolder, sourceFiles, sourcesWithNoCopy = []) {
  const sourceHashes = sourceFiles.map(sourceFile => ({ sourceFile, sha256: createSourceHash(sourceFile) }));
  writeJsonFile(path.join(runFolder, SOURCE_HASHES_FILE), { sourceHashes, ...(sourcesWithNoCopy.length > 0 ? { sourcesWithNoCopy } : {}) });
  return SOURCE_HASHES_FILE;
}

const isASourceHash = entry => isPlainObject(entry) && typeof entry.sourceFile === "string" && SHA256_PATTERN.test(entry.sha256);

function parseJsonOrFindNone(text) {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

export function holdsTheHashesOfARun(folder) {
  const hashesPath = path.join(folder, SOURCE_HASHES_FILE);
  if (!fs.existsSync(hashesPath) || !fs.statSync(hashesPath).isFile()) return false;

  const sourceHashes = parseJsonOrFindNone(fs.readFileSync(hashesPath, "utf8"))?.sourceHashes;
  return Array.isArray(sourceHashes) && sourceHashes.length > 0 && sourceHashes.every(isASourceHash);
}

export function stopOnAChangedSource(runFolder) {
  const hashesPath = path.join(runFolder, SOURCE_HASHES_FILE);
  if (!fs.existsSync(hashesPath)) throw new AskStop(`${hashesPath} is missing; run extract first`);

  for (const { sourceFile, sha256 } of readJsonFile(hashesPath).sourceHashes) {
    if (createSourceHash(sourceFile) !== sha256) throw new AskStop(`the source ${sourceFile} changed after the run read it; start a new run`);
  }
}
