import { Mention } from "../../../abstractions/Abstraction.mjs";
import { ABSTRACTION_KINDS, Scale } from "../../../code/index.mjs";
import { ReviewedAbstractionStop, WORD_OF_THE_SCALE_BY_LISTED_SCALE_MAP, stopOnAWordWithNoForm } from "../../abstractions/ReviewedAbstractions.mjs";
import { TOP_FOLDER } from "../../abstractions/TopFolder.mjs";
import { createMarksOfTheAbstraction } from "./AbstractionMarks.mjs";
import { isAFolder, AbstractionPlaces, readListedFolder } from "./AbstractionPlaces.mjs";
import { EnclosingFolders } from "./EnclosingFolders.mjs";
import { encloseTheAbstractions } from "./EnclosingTree.mjs";
import { isANamespace } from "./statements/GraphDeclarations.mjs";

const LISTED_SCALE_BY_WORD_MAP = new Map([...WORD_OF_THE_SCALE_BY_LISTED_SCALE_MAP].map(([scale, word]) => [word, scale]));

// The list says of the kind of an abstraction only that it is a file of functions; a section of a document follows from its missing scale.
const KINDS_THE_LIST_CAN_TELL = Object.freeze([ABSTRACTION_KINDS.FILE, ABSTRACTION_KINDS.DOCUMENT_SECTION]);

const createKeyWhereGiven = (key, value) => (value === undefined ? {} : { [key]: value });

const readListedScale = scale => LISTED_SCALE_BY_WORD_MAP.get(scale) ?? stopOnAWordWithNoForm("scale", scale);

// A section of a document and a namespace stand on no rung of the ladder of scales, so the list holds no scale for them.
function createScaleOfAListedAbstraction({ id, scale, kind }, idsOfTheNamespaces) {
  if (kind && !KINDS_THE_LIST_CAN_TELL.includes(kind)) stopOnAWordWithNoForm("kind", kind);
  const hasNoRung = scale === undefined || kind === ABSTRACTION_KINDS.DOCUMENT_SECTION || idsOfTheNamespaces.has(id);
  return createKeyWhereGiven("scale", hasNoRung ? undefined : readListedScale(scale));
}

// The folder at the top of the repository has no name of its own, which the engine cannot read.
const readListedName = abstraction => (isAFolder(abstraction) && abstraction.path === "" && abstraction.name === "" ? TOP_FOLDER : abstraction.name);

const createListedAbstraction = (abstraction, { idsOfTheNamespaces, abstractionPlaces, mode }) => ({
  id: abstraction.id,
  ...createScaleOfAListedAbstraction(abstraction, idsOfTheNamespaces),
  name: readListedName(abstraction),
  ...abstractionPlaces.createPlaces(abstraction),
  ...(abstraction.kind === ABSTRACTION_KINDS.FILE ? { isAFileOfFunctions: true } : {}),
  // A file is not made of its namespace, so no list of its parts names it.
  ...(idsOfTheNamespaces.has(abstraction.id) ? { mention: Mention.NOT_AS_A_PART } : {}),
  ...createMarksOfTheAbstraction(abstraction, mode),
});

const listInTheOrderOfTheTree = (abstractions, listedUnderId) => abstractions.flatMap(abstraction => [
  { abstraction, listedUnderId },
  ...listInTheOrderOfTheTree(abstraction.innerAbstractions || [], abstraction.id),
]);

// A method with no body stands outside the tree of today, so it follows the tree in the list, and the reader knows it by its scale and its body. The list of the builder says that it has none, also where a shape run of an earlier release set no mark on it.
function listMethodsWithNoBody(methodsWithNoBody) {
  const other = methodsWithNoBody.find(({ scale, holdsAMethodBody }) => scale !== Scale.METHOD.name || holdsAMethodBody === true);
  if (other) throw new ReviewedAbstractionStop(`${other.id} is listed as a method with no body and is none`);
  return listInTheOrderOfTheTree(methodsWithNoBody.map(method => ({ ...method, holdsAMethodBody: false })));
}

const listIdsOfTheNamespaces = graphAbstractions => new Set(graphAbstractions.filter(isANamespace).map(({ reviewId }) => reviewId));

// The folders that the links of the run need beside those of the tree, so that the listing holds their lines.
function createEnclosingFolders(abstractions) {
  const folders = abstractions.filter(isAFolder).map(folder => ({ id: folder.id, path: folder.path, isASystem: folder.scale === Scale.APPLICATION.name }));
  const enclosingFolders = new EnclosingFolders(folders);
  return { enclosingFolders, foldersBetween: enclosingFolders.listFoldersBetween(folders) };
}

// The abstractions of a run in the form of its file, without what the enrichments and the texts of the code add. The evidence says where they stand: the abstractions of the code graph, the paths of the context, the lines of the files the run read and the lines in which a document states a name.
export function listAbstractionsOfTheRun(reviewAbstractions, evidence = {}) {
  const { abstractions, methodsWithNoBody, mode } = reviewAbstractions;
  const listed = [...listInTheOrderOfTheTree(abstractions), ...listMethodsWithNoBody(methodsWithNoBody ?? [])];
  const builtAbstractions = listed.map(({ abstraction }) => abstraction);
  const idsOfTheNamespaces = listIdsOfTheNamespaces(evidence.graphAbstractions ?? []);
  const { enclosingFolders, foldersBetween } = createEnclosingFolders(builtAbstractions);
  const abstractionPlaces = new AbstractionPlaces(builtAbstractions, { ...evidence, mode, foldersBetween: foldersBetween.map(folderPath => readListedFolder({ path: folderPath })) });
  const linesBySourcePathMap = abstractionPlaces.createLinesBySourcePathMap();
  const items = listed.map(({ abstraction, listedUnderId }) => ({
    built: abstraction,
    listedUnderId,
    listed: createListedAbstraction(abstraction, { idsOfTheNamespaces, abstractionPlaces, mode }),
  }));
  const { abstractions: enclosed, listedUnderByIdMap } = encloseTheAbstractions(items, { evidence, mode, enclosingFolders, abstractionPlaces, linesBySourcePathMap });
  return { abstractions: enclosed, listedUnderByIdMap, builtAbstractions, linesBySourcePathMap, folderListing: abstractionPlaces.folderListing };
}
