import { Scale } from "../../../abstractions/Abstraction.mjs";
import { CHANGE_KINDS, CHANGE_MODES } from "../../../code/index.mjs";
import { LISTED_UNDER_KEY, SCALES_OF_A_FOLDER, buildShownName, findListedUnderByTheEnclosing, givesItsNameToWhatStandsInside } from "../../abstractions/ReviewedAbstractions.mjs";
import { ContextAbstractions } from "./ContextAbstractions.mjs";
import { EnclosingIds, listDeclaredTypesOfTheCodeGraph, listNamesOfNoTypeBySourceMap, listReviewIdsBesideTheTypes, listReviewIdsOfTheFiles } from "./EnclosingIds.mjs";
import { ListedWord } from "../../abstractions/FolderListing.mjs";

const compareTexts = (left, right) => {
  if (left === right) return 0;
  return left < right ? -1 : 1;
};

const readPathInTheTree = ({ scale, places: [place] }) => (SCALES_OF_A_FOLDER.has(scale) ? place.heading : place.source);

const readFirstLine = ({ scale, places: [place] }) => (SCALES_OF_A_FOLDER.has(scale) ? 0 : place.fromLine ?? Number.MAX_SAFE_INTEGER);

const compareInTheTree = (left, right) => compareTexts(readPathInTheTree(left), readPathInTheTree(right)) || readFirstLine(left) - readFirstLine(right);

// The order of the tree: what 1 abstraction encloses stands behind it, folders and files by their path and all else by their first line.
export function listInTheOrderOfTheEnclosingTree(abstractions) {
  const abstractionsByEnclosingIdMap = Map.groupBy([...abstractions].sort(compareInTheTree), abstraction => abstraction.enclosingAbstractionId);
  const ordered = [];
  const visit = abstraction => {
    ordered.push(abstraction);
    for (const inner of abstractionsByEnclosingIdMap.get(abstraction.id) ?? []) visit(inner);
  };
  for (const root of abstractionsByEnclosingIdMap.get(undefined) ?? []) visit(root);
  // Enclosing ids that go round stand below no root; those abstractions stay in the file, so the truth check names the fault and no review stops.
  const reached = new Set(ordered);
  return [...ordered, ...abstractions.filter(abstraction => !reached.has(abstraction))];
}

const readFoldersOfTheTree = items => items
  .filter(({ listed }) => SCALES_OF_A_FOLDER.has(listed.scale))
  .map(({ listed, built }) => ({ id: listed.id, path: built.path, isASystem: listed.scale === Scale.SYSTEM }));

const createContextAbstractions = (abstractionPlaces, linesBySourcePathMap) => new ContextAbstractions({
  createFolderPlace: folderPath => abstractionPlaces.createListedPlace(ListedWord.FOLDER, folderPath),
  createFilePlace: source => abstractionPlaces.createListedPlace(ListedWord.FILE, source),
  countLines: source => linesBySourcePathMap.get(source)?.length ?? 0,
});

function createRuleOfTheEnclosing(items, { graphAbstractions = [] }, contextAbstractions) {
  const codeGraph = { abstractions: graphAbstractions };
  const placed = items.map(({ listed, built, listedUnderId }) => ({
    abstraction: listed,
    listedUnderId,
    enclosingTypeName: built.enclosingTypeName,
    shownName: built.displayName,
    isAMention: built.changeKind === CHANGE_KINDS.REFERENCE,
  }));
  return new EnclosingIds(placed, listDeclaredTypesOfTheCodeGraph(codeGraph), listReviewIdsBesideTheTypes(codeGraph), listReviewIdsOfTheFiles(codeGraph), {
    namesOfNoTypeBySourceMap: listNamesOfNoTypeBySourceMap(codeGraph),
    contextAbstractions,
  });
}

// A document says itself what encloses a section, so the tree of the run gives it there.
function findEnclosingIds(items, evidence, { mode, enclosingFolders, contextAbstractions }) {
  const rule = createRuleOfTheEnclosing(items, evidence, contextAbstractions);
  const folderByIdMap = new Map(readFoldersOfTheTree(items).map(folder => [folder.id, folder]));
  return new Map(items.map(({ listed, listedUnderId }) => {
    const folder = folderByIdMap.get(listed.id);
    if (folder) return [listed.id, enclosingFolders.findEnclosingIdOf(folder, contextAbstractions)];
    return [listed.id, mode === CHANGE_MODES.DOCUMENT ? listedUnderId : rule.findEnclosingIdOf(listed.id)];
  }));
}

const withTheShownName = (listed, shownName) => ({ ...listed, shownName });

const withTheEnclosingId = (listed, enclosingAbstractionId) => (enclosingAbstractionId === undefined ? listed : { ...listed, enclosingAbstractionId });

// The file holds a shown name only where the reader would not build the name of today, or the name around it, from the enclosing abstraction.
function createShownNameWhereNeeded(listed, built, nameOfTheEnclosing) {
  const { displayName, enclosingTypeName = null } = built;
  const isBuiltFromTheEnclosing = buildShownName(listed, nameOfTheEnclosing) === displayName && enclosingTypeName === nameOfTheEnclosing;
  return displayName === undefined || isBuiltFromTheEnclosing ? listed : withTheShownName(listed, displayName);
}

// The name that an abstraction gives to what stands inside it, which is the name of today of a reviewed one.
function readNameForWhatStandsInside(enclosing, shownNameByIdMap) {
  return givesItsNameToWhatStandsInside(enclosing) ? shownNameByIdMap.get(enclosing.id) ?? enclosing.name : null;
}

const createListedContext = ({ abstraction, shownName }) => (shownName === abstraction.name ? abstraction : withTheShownName(abstraction, shownName));

const readListedUnder = (listed, listedUnderId, enclosing) => (listedUnderId === findListedUnderByTheEnclosing(listed, enclosing) ? {} : { [LISTED_UNDER_KEY]: listedUnderId ?? null });

// Gives each abstraction of a run the id of the one that encloses it, with the context abstractions that this needs. An item is 1 abstraction of the file, the abstraction of the builder it is made of and the id the tree of today lists it under.
export function encloseTheAbstractions(items, { evidence, mode, enclosingFolders, abstractionPlaces, linesBySourcePathMap }) {
  const contextAbstractions = createContextAbstractions(abstractionPlaces, linesBySourcePathMap);
  const enclosingIdByIdMap = findEnclosingIds(items, evidence, { mode, enclosingFolders, contextAbstractions });
  const contexts = contextAbstractions.list();
  const abstractionByIdMap = new Map([...items.map(({ listed }) => listed), ...contexts.map(({ abstraction }) => abstraction)].map(abstraction => [abstraction.id, abstraction]));
  const shownNameByIdMap = new Map([
    ...items.map(({ built }) => [built.id, built.displayName]),
    ...contexts.map(({ abstraction, shownName }) => [abstraction.id, shownName]),
  ]);

  const enclosed = items.map(({ listed, built, listedUnderId }) => {
    const enclosing = abstractionByIdMap.get(enclosingIdByIdMap.get(listed.id));
    const named = createShownNameWhereNeeded(listed, built, readNameForWhatStandsInside(enclosing, shownNameByIdMap));
    return { listed: withTheEnclosingId(named, enclosing?.id), listedUnder: readListedUnder(listed, listedUnderId, enclosing) };
  });
  return {
    abstractions: listInTheOrderOfTheEnclosingTree([...enclosed.map(({ listed }) => listed), ...contexts.map(createListedContext)]),
    listedUnderByIdMap: new Map(enclosed.map(({ listed, listedUnder }) => [listed.id, listedUnder])),
  };
}
