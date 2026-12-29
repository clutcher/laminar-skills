import fs from "node:fs";
import { joinFilesystemPath } from "../../../../../../files/paths.mjs";
import { isAFolderNeverWalked } from "../../../../../inputs/repository/RepositoryFileKinds.mjs";

const MAX_HEAD_LINES = 400;

export class ModuleFolderFiles {
  constructor(repository) {
    this.repository = repository;
    this.innerAbstractionsByFolderMap = new Map();
    this.linesByFileMap = new Map();
  }

  listInnerAbstractions(folder) {
    if (!this.repository) return [];
    if (this.innerAbstractionsByFolderMap.has(folder)) return this.innerAbstractionsByFolderMap.get(folder);
    let innerAbstractions = [];
    try {
      innerAbstractions = fs.readdirSync(joinFilesystemPath(this.repository, folder || "."), { withFileTypes: true })
        .filter(dirent => !dirent.name.startsWith("."))
        .map(dirent => ({ name: dirent.name, isFolder: dirent.isDirectory(), path: folder ? `${folder}/${dirent.name}` : dirent.name }))
        .sort((left, right) => left.name.localeCompare(right.name));
    } catch { innerAbstractions = []; }
    this.innerAbstractionsByFolderMap.set(folder, innerAbstractions);
    return innerAbstractions;
  }

  readFileLines(filePath) {
    if (this.linesByFileMap.has(filePath)) return this.linesByFileMap.get(filePath);
    let lines = [];
    try { lines = fs.readFileSync(joinFilesystemPath(this.repository, filePath), "utf8").split(/\r?\n/).slice(0, MAX_HEAD_LINES); }
    catch { lines = []; }
    this.linesByFileMap.set(filePath, lines);
    return lines;
  }

  listFiles(folder) {
    return this.listInnerAbstractions(folder).filter(innerAbstraction => !innerAbstraction.isFolder);
  }

  listFolders(folder) {
    return this.listInnerAbstractions(folder).filter(innerAbstraction => innerAbstraction.isFolder && !isAFolderNeverWalked(innerAbstraction.name));
  }
}
