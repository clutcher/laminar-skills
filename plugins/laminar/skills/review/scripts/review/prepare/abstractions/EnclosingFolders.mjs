import path from "node:path";

// The folder right above a folder, the top folder as an empty path, and nothing above the top or above the root of an absolute path.
function readFolderAbove(folderPath) {
  if (folderPath === "") return undefined;
  const above = path.posix.dirname(folderPath);
  if (above === folderPath) return undefined;
  return above === "." ? "" : above;
}

// The enclosing abstraction of a folder is the nearest folder above it, with a context abstraction for each folder between. A folder with only a system above it has none, because the system names its folder in its place.
export class EnclosingFolders {
  #moduleIdByPathMap;
  #systemPaths;

  constructor(folders) {
    this.#moduleIdByPathMap = new Map(folders.filter(folder => !folder.isASystem).map(folder => [folder.path, folder.id]));
    this.#systemPaths = new Set(folders.filter(folder => folder.isASystem).map(folder => folder.path));
  }

  // The paths of the folders between, which need a line in the listing of the folders.
  listFoldersBetween(folders) {
    return [...new Set(folders.filter(folder => !folder.isASystem).flatMap(folder => this.#findWayUp(folder.path).between))];
  }

  findEnclosingIdOf(folder, contextAbstractions) {
    if (folder.isASystem) return undefined;
    const { between, idAbove } = this.#findWayUp(folder.path);
    return between.reduceRight((enclosingId, folderPath) => contextAbstractions.addFolder(folderPath, enclosingId), idAbove);
  }

  // The folders between stand from the nearest to the farthest; where no folder of the run or only a system stands above, there is nothing between, because nothing would link to it.
  #findWayUp(folderPath) {
    const between = [];
    if (this.#systemPaths.has(folderPath)) return { between };
    for (let above = readFolderAbove(folderPath); above !== undefined; above = readFolderAbove(above)) {
      if (this.#moduleIdByPathMap.has(above)) return { between, idAbove: this.#moduleIdByPathMap.get(above) };
      if (this.#systemPaths.has(above)) return { between: [] };
      between.push(above);
    }
    return { between: [] };
  }
}
