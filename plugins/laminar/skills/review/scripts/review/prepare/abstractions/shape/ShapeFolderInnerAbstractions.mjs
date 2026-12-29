import { FolderInnerAbstractions } from "../slices/FolderInnerAbstractions.mjs";

const joinInnerAbstractionPath = (folder, name) => (folder ? `${folder}/${name}` : name);

export class ShapeFolderInnerAbstractions extends FolderInnerAbstractions {
  readRepositoryFileList(folder) {
    return this.treeShownByTheChange.listInnerAbstractions(folder).map(innerAbstraction => joinInnerAbstractionPath(folder, innerAbstraction.name));
  }
}
