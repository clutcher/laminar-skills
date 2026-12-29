import fs from "node:fs";
import path from "node:path";
import { readSourcesWithNoCopy } from "./SourceHashes.mjs";
import { removeByteOrderMark } from "../../document/extract/StatedParts.mjs";
import { SourceStop } from "./SourceStop.mjs";

// The text of a source with no copy is not known, so its value is undefined.
export function readSourceTextByPathMap(runFolder, abstractionsFile) {
  const sourceRootFolder = path.resolve(runFolder, abstractionsFile.sourceRoot);
  const sourcesWithNoCopy = readSourcesWithNoCopy(runFolder);
  const sourceTextByPathMap = new Map(sourcesWithNoCopy.map(sourcePath => [sourcePath, undefined]));
  for (const source of abstractionsFile.sources.filter(({ path: sourcePath }) => !sourcesWithNoCopy.includes(sourcePath))) {
    const filePath = path.join(sourceRootFolder, source.path);
    if (!fs.existsSync(filePath)) throw new SourceStop(`the source "${source.path}" of the abstractions file is not under its source root "${sourceRootFolder}"`);
    sourceTextByPathMap.set(source.path, removeByteOrderMark(fs.readFileSync(filePath, "utf8")).split("\n"));
  }
  return sourceTextByPathMap;
}
