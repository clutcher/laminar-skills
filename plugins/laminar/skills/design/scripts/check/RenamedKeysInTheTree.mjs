import { isAText, readList } from "../model/DesignModel.mjs";
import { standsInTheTree, listPlacesOfTheKey } from "../migration/ConfigurationKeys.mjs";
import { DEFECT_CODES, createDefect, createRecheckDefect } from "./DesignDefect.mjs";

const standsWhole = (currentTree, key) => isAText(key) && standsInTheTree(currentTree, key);

export const findOldKeyNotInTreeDefects = (model, currentTree) => readList(model.decisions.renamedKeys).flatMap(({ oldKey, newKey }, at) => {
  if (!isAText(oldKey) || standsWhole(currentTree, oldKey) || standsWhole(currentTree, newKey)) return [];

  const keyPath = `decisions.renamedKeys[${at}].oldKey`;
  const files = [...new Set(listPlacesOfTheKey(currentTree, oldKey).map(({ file }) => file))];
  if (!files.length) return [createDefect(DEFECT_CODES.OLD_KEY_NOT_IN_TREE, keyPath, `no file of the current tree holds the key ${oldKey}; write the whole key with its path, such as shop.orders.max-retries`)];
  return [createRecheckDefect(DEFECT_CODES.OLD_KEY_NOT_IN_TREE, keyPath, `no file of the current tree holds the whole key ${oldKey}, and ${files.join(", ")} hold${files.length > 1 ? "" : "s"} its last part; write the whole key with its path, or answer under scriptCases with the line that declares it`)];
});
