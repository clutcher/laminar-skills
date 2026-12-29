import { CHANGE_KINDS, formatInnerAbstractionPath, FILE_STATUS, listFolderInnerAbstractionPaths, listFolderFileNames, listFolderSubfolderNames, findRepositoryToRead, Tree } from "../../../../code/index.mjs";
import { readFileName, readFolderPath } from "../../../../files/paths.mjs";
import { FROM_THE_CHANGE_ONLY, readListedPath } from "../../formats/SliceFormat.mjs";

const ADDING_STATUSES = new Set([FILE_STATUS.CREATED, FILE_STATUS.RENAMED]);

export class FolderInnerAbstractions {
  constructor(change, pathsShownAfterTheChange) {
    this.change = change;
    this.treeShownByTheChange = new Tree(pathsShownAfterTheChange);
  }

  isReadForItsParts(abstraction) {
    return abstraction.changeKind === CHANGE_KINDS.CREATED || this.listAddedFileNamesIn(abstraction.path).size > 0;
  }

  countDirectInnerAbstractions(folder) {
    const repository = findRepositoryToRead(this.change);
    const read = repository ? listFolderInnerAbstractionPaths(repository, folder) : [];
    const innerAbstractionCount = read.length ? read.length : this.treeShownByTheChange.listInnerAbstractions(folder).length;
    return { innerAbstractions: innerAbstractionCount, files: this.listFileNamesOf(folder).length };
  }

  listAddedFileNamesIn(folder) {
    return new Set(this.change.files
      .filter(file => ADDING_STATUSES.has(file.status) && readFolderPath(file.path) === folder)
      .map(file => readFileName(file.path)));
  }

  listFileNamesOf(folder) {
    const repository = findRepositoryToRead(this.change);
    const read = repository ? listFolderFileNames(repository, folder) : [];
    return read.length ? read : this.treeShownByTheChange.listInnerAbstractions(folder).filter(innerAbstraction => !innerAbstraction.isFolder).map(innerAbstraction => innerAbstraction.name);
  }

  readFileList(folder) {
    const read = this.readRepositoryFileList(folder);
    return read.length ? read : this.buildChangeFileList(folder);
  }

  readFileListOneLevelDeeper(folder) {
    const innerAbstractionsOfTheSubfolders = this.listSubfolderPathsOf(folder)
      .flatMap(subfolder => this.readFileList(subfolder).filter(line => line !== FROM_THE_CHANGE_ONLY));
    return [...this.readFileList(folder), ...innerAbstractionsOfTheSubfolders];
  }

  listSubfolderPathsOf(folder) {
    const repository = findRepositoryToRead(this.change);
    const read = repository ? listFolderSubfolderNames(repository, folder) : [];
    const names = read.length ? read : this.treeShownByTheChange.listInnerAbstractions(folder).filter(innerAbstraction => innerAbstraction.isFolder).map(innerAbstraction => innerAbstraction.name);
    return names.map(name => (folder ? `${folder}/${name}` : name));
  }

  readRepositoryFileList(folder) {
    const repository = findRepositoryToRead(this.change);
    return repository ? listFolderInnerAbstractionPaths(repository, folder) : [];
  }

  buildChangeFileList(folder) {
    const innerAbstractionPaths = this.treeShownByTheChange.listInnerAbstractions(folder).map(innerAbstraction => formatInnerAbstractionPath(folder, innerAbstraction));
    return innerAbstractionPaths.length ? [FROM_THE_CHANGE_ONLY, ...innerAbstractionPaths] : [];
  }

  listOtherInnerAbstractionsShown(abstraction) {
    return (abstraction.module || {}).joinsAFolder ? [] : this.listOtherInnerAbstractionsOfTheEnclosingFolder(abstraction.path);
  }

  listOtherInnerAbstractionsOfTheEnclosingFolder(folder) {
    if (!folder) return [];
    const enclosingFolder = folder.includes("/") ? folder.slice(0, folder.lastIndexOf("/")) : "";
    const otherInnerAbstractions = this.readFileList(enclosingFolder).filter(name => readListedPath(name) !== folder);
    return otherInnerAbstractions.some(name => name !== FROM_THE_CHANGE_ONLY) ? otherInnerAbstractions : [];
  }
}
