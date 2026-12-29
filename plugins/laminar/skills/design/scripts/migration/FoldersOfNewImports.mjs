import { listFoldersReachedAfterTheMove } from "../check/CycleCheck.mjs";
import { readZoneOrder } from "../check/ZoneOrder.mjs";
import { readFolderOfTheFile } from "../model/DesignModel.mjs";

export class FoldersOfNewImports {
  constructor(model, currentTree) {
    this.model = model;
    this.currentTree = currentTree;
  }

  staysOutOfTheModel(step, file) {
    if (!step.newImport?.files.includes(file)) return false;

    const fromFolder = readFolderOfTheFile(file);
    const newFolder = readFolderOfTheFile(step.newImport.newFile);
    if (newFolder === readFolderOfTheFile(step.newImport.oldFile) || newFolder === fromFolder) return true;

    return !listFoldersReachedAfterTheMove(this.model, step.newImport, this.currentTree).has(fromFolder) && this.keepsTheZoneOrder(fromFolder, newFolder);
  }

  keepsTheZoneOrder(fromFolder, newFolder) {
    const zoneOrder = readZoneOrder(this.model.decisions.conventions?.zoneOrder, this.currentTree, [...this.model.listScopeFolderPaths(), fromFolder]);
    if (!zoneOrder.appliesToTheFolder(fromFolder) || !zoneOrder.appliesToTheFolder(newFolder)) return true;

    const fromZone = zoneOrder.findZoneOfTheFolder(fromFolder);
    const newZone = zoneOrder.findZoneOfTheFolder(newFolder);
    if (fromZone === null || newZone === null) return false;
    return zoneOrder.allowsTheCall(fromZone, newZone) || zoneOrder.allowsTheCallAcrossModules(fromZone, fromFolder, newZone, newFolder);
  }
}
