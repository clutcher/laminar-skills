import { isAText, readList } from "../model/DesignModel.mjs";
import { standsInTheTree, listFilesThatDeclareTheKey, listPlacesOfTheKey } from "./ConfigurationKeys.mjs";

export const listRenamedKeys = model => readList(model.decisions.renamedKeys).filter(({ oldKey, newKey }) => isAText(oldKey) && isAText(newKey));

const isRenamedInTheTree = (currentTree, { oldKey, newKey }) => !standsInTheTree(currentTree, oldKey) && standsInTheTree(currentTree, newKey);

const groupTheKeys = (model, currentTree, readGroupOfTheFiles) => {
  const keysByGroupMap = new Map();
  for (const renamedKey of listRenamedKeys(model).filter(key => !isRenamedInTheTree(currentTree, key))) {
    const group = readGroupOfTheFiles(listFilesThatDeclareTheKey(currentTree, renamedKey.oldKey));
    keysByGroupMap.set(group, [...(keysByGroupMap.get(group) || []), renamedKey]);
  }
  return [...keysByGroupMap];
};

const mergeThePlaces = places => {
  const lineNumbersByFileMap = new Map();
  for (const { file, lineNumbers } of places) lineNumbersByFileMap.set(file, new Set([...(lineNumbersByFileMap.get(file) || []), ...lineNumbers]));
  return [...lineNumbersByFileMap].map(([file, lineNumbers]) => ({ file, lineNumbers: [...lineNumbers].sort((first, second) => first - second) }));
};

const describeThePlace = ({ file, lineNumbers }) => `${file} line${lineNumbers.length > 1 ? "s" : ""} ${lineNumbers.join(", ")}`;

const describeTheKeys = renamedKeys => `renames the configuration key${renamedKeys.length > 1 ? "s" : ""} ${renamedKeys.map(({ oldKey, newKey }) => `${oldKey} to ${newKey}`).join(" and ")}`;

export const listRenamedKeySteps = (model, currentTree, { readGroupOfTheFiles, findFileInTheGroup, createStep }) => groupTheKeys(model, currentTree, readGroupOfTheFiles).flatMap(([group, renamedKeys]) => {
  const places = renamedKeys.flatMap(({ oldKey }) => listPlacesOfTheKey(currentTree, oldKey))
    .map(place => ({ ...place, file: findFileInTheGroup(place.file, group) }))
    .filter(({ file }) => file !== null);
  if (!places.length) return [];

  const mergedPlaces = mergeThePlaces(places);
  const step = createStep(group, `${describeTheKeys(renamedKeys)}, in the configuration, the class that binds it, the scripts, the tests and the documents: ${mergedPlaces.map(describeThePlace).join("; ")}`, mergedPlaces.map(({ file }) => file));
  return [{ ...step, renamesAKey: true }];
});

export const isARenamedKeyStep = step => step.renamesAKey === true;
