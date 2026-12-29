import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const scriptsFolder = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const listFilesInFolder = folder => fs.readdirSync(folder, { withFileTypes: true })
  .flatMap(dirent => dirent.isDirectory() ? listFilesInFolder(path.join(folder, dirent.name)) : [path.join(folder, dirent.name)]);

const readFileSource = file => [file, fs.readFileSync(path.join(scriptsFolder, file), "utf8")];

const readFolderSources = folder => listFilesInFolder(path.join(scriptsFolder, folder))
  .map(file => path.relative(scriptsFolder, file).split(path.sep).join("/"))
  .sort()
  .flatMap(readFileSource);

export const readSourcesInFolders = folders => folders.flatMap(readFolderSources);

export const readSourcesOfFiles = files => files.flatMap(readFileSource);
