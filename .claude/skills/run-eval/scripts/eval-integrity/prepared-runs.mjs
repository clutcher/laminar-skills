import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { isStoredHashCurrent, removeOutputsOfCase } from "./case-inputs.mjs";

const PREPARED_MARK_FILE = "run-facts.json";

const listFilesOfSource = source => (fs.statSync(source).isDirectory()
  ? fs.readdirSync(source).flatMap(name => listFilesOfSource(path.join(source, name)))
  : [source]);

const getSourcesHashFile = runFolder => `${runFolder}.sources`;

export function getHashOfPrepareSources(rootFolder, sources) {
  const hash = createHash("sha256");
  for (const file of sources.flatMap(listFilesOfSource).sort()) {
    hash.update(`${path.relative(rootFolder, file)}\u0000`);
    hash.update(fs.readFileSync(file));
    hash.update("\u0000");
  }
  return hash.digest("hex");
}

export function isPreparedRunCurrent(runFolder, sourcesHash) {
  if (!fs.existsSync(path.join(runFolder, PREPARED_MARK_FILE))) return false;

  return isStoredHashCurrent(getSourcesHashFile(runFolder), sourcesHash);
}

export function removePreparedRun(outputFolder, runName, runFolder) {
  removeOutputsOfCase(outputFolder, runName, [runFolder, getSourcesHashFile(runFolder)]);
}

export function storeSourcesHashOfRun(runFolder, sourcesHash) {
  fs.writeFileSync(getSourcesHashFile(runFolder), `${sourcesHash}\n`);
}
