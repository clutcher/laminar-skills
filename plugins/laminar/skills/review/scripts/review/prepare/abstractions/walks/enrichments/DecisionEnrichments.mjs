import { POSSIBLE_PLACES_OF_THE_SAME_DECISION } from "../../../../../enrichments/declarations/PossiblePlacesOfTheSameDecision.mjs";
import { createCount, createEnrichmentAbout, createItem, createLeftOutWhere, createModuleRoot, createPlace, createSearchedOnlyThePatch, listIdsOfTheTarget } from "./ItemForms.mjs";

const MINIFIED_FILES = "minified files";

const VALUES_THAT_IT_READS = "values that it reads";

const NO_MODULE_FORM_REASON = "no module form for this language";

const createNoModuleForm = module => (!module?.root && module?.reason === NO_MODULE_FORM_REASON ? [{ role: "hasNoModuleForm" }] : []);

const createFoundPlaceItem = (role, { path, line, text, moduleRoot, role: use, member }) => createItem(role, { place: createPlace(path, line), text },
  [...createModuleRoot(moduleRoot), ...(use === undefined ? [] : [{ role: "usedAs", name: member, value: use }])]);

const createUsesInOtherModules = ({ typeName, places, leftOut }) => createItem("usesInOtherModules", { name: typeName },
  [...places.map(place => createFoundPlaceItem("foundPlace", place)), ...createLeftOutWhere(leftOut, "places", leftOut)]);

const createMappingItem = ({ head, built }) => createItem("mapping", { place: createPlace(head.path, head.line), text: head.text },
  [...createModuleRoot(head.moduleRoot), ...(built ? [{ role: "builtAt", place: createPlace(built.path, built.line), text: built.text }] : [])]);

const createMappings = ({ names, mappings, leftOut }) => createItem("mappingsOfThe2Types", {}, [
  ...createLeftOutWhere(leftOut, "mappings", leftOut),
  ...names.map(name => ({ role: "typeName", name })),
  ...mappings.map(createMappingItem),
]);

// A leftOut with no value says that the search of these words stopped; one with a value counts what was cut with no word in a message.
const createSameWordsItem = occurrence => createItem("sameWords", { kind: occurrence.kind, name: occurrence.key }, [
  ...occurrence.places.map(place => createFoundPlaceItem("foundPlace", place)),
  ...createLeftOutWhere(occurrence.stopped || occurrence.leftOut, "places", occurrence.leftOut),
  ...createLeftOutWhere(occurrence.cutPlaceCount, "places", occurrence.cutPlaceCount),
  ...createCount("memberCount", occurrence.members),
  ...createCount("sharedMemberCount", occurrence.shared),
  ...(occurrence.namedInOtherModules ?? []).map(createUsesInOtherModules),
  ...(occurrence.mapped ? [createMappings(occurrence.mapped)] : []),
]);

const addUpTheCounts = (occurrences, key) => occurrences.reduce((count, occurrence) => count + (occurrence[key] ?? 0), 0);

// What a test was searched for is thrown away, so a test has no such enrichment.
function wasSearched({ sameDecisionAt, homeModule, searchScope, isTest }) {
  return Boolean(sameDecisionAt?.length || homeModule || (searchScope && !isTest));
}

// A value that is read in too many places has an occurrence with no place, and the module of the places is told only beside a found place.
export function createEnrichmentsOfTheDecisions(abstraction, { isAPatch }) {
  if (!wasSearched(abstraction)) return [];
  const { searchScope, homeModule, sameDecisionAt = [] } = abstraction;
  const holdsAPlace = sameDecisionAt.some(occurrence => occurrence.places.length);
  const cutPlaceCount = addUpTheCounts(sameDecisionAt, "cutFromTheSearchCount");
  const cutValueCount = addUpTheCounts(sameDecisionAt, "cutValueCount");
  const items = [
    ...(searchScope ? [{ role: "searchedLanguageFamily", name: searchScope.family }] : []),
    ...createLeftOutWhere(searchScope?.minifiedSkipped, MINIFIED_FILES, searchScope?.minifiedSkipped),
    ...(holdsAPlace ? [...createModuleRoot(homeModule?.root), ...createNoModuleForm(homeModule)] : []),
    ...createSearchedOnlyThePatch(isAPatch),
    ...createLeftOutWhere(sameDecisionAt.some(occurrence => occurrence.isAValueLeftUnsearched), VALUES_THAT_IT_READS),
    ...createLeftOutWhere(cutPlaceCount, "places", cutPlaceCount),
    ...createLeftOutWhere(cutValueCount, VALUES_THAT_IT_READS, cutValueCount),
    ...sameDecisionAt.map(createSameWordsItem),
  ];
  return [createEnrichmentAbout(POSSIBLE_PLACES_OF_THE_SAME_DECISION, listIdsOfTheTarget(abstraction), items)];
}
