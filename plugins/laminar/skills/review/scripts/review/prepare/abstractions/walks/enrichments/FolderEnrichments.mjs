import { CHANGE_MODES, Scale } from "../../../../../code/index.mjs";
import { MODULE_AROUND_THE_FOLDER } from "../../../../../enrichments/declarations/ModuleAroundTheFolder.mjs";
import { OUTSIDE_DECLARATION } from "../../../../../enrichments/declarations/OutsideDeclaration.mjs";
import { createItemsOfTheSettledFacts } from "./SettledFolderFacts.mjs";
import { createEnrichmentAbout, createLines, createMark, createModuleRoot, createSearchedOnlyThePatch, listIdsOfTheTarget } from "./ItemForms.mjs";

const NO_MODULE_FORM_REASON = "no module form for this language";

const HIDDEN_CROSSING_PATTERN = / · hidden in /;

const KEY_OF_THE_MODULE_BY_ROLE = Object.freeze({
  holdsOnlyPlacedTestFiles: "followsAKnownTestLayout",
  exposedDomainType: "exposedDomain",
  importOfInOrOutCode: "appImportsInOut",
  spiImplementedInsideTheApp: "spiImplementedInsideApp",
});

const listFactsOfTheBoundary = module => [
  ...Object.entries(KEY_OF_THE_MODULE_BY_ROLE).flatMap(([role, key]) => createMark(role, module[key])),
  ...(module.crossings ?? []).filter(line => HIDDEN_CROSSING_PATTERN.test(line)).map(text => ({ role: "hiddenCrossing", text })),
];

// In a patch nobody looks for the root of a folder that shows none of these facts.
function createModuleAroundTheFolder(abstraction, isAPatch) {
  const { module } = abstraction;
  if (!module) return [];
  const facts = listFactsOfTheBoundary(module);
  const settled = createItemsOfTheSettledFacts(module);
  if (isAPatch && !facts.length && !settled.length) return [];
  const items = [
    ...createModuleRoot(module.root),
    ...createMark("hasNoModuleForm", !module.root && module.reason === NO_MODULE_FORM_REASON),
    ...createSearchedOnlyThePatch(isAPatch),
    ...facts,
    ...settled,
  ];
  return [createEnrichmentAbout(MODULE_AROUND_THE_FOLDER, listIdsOfTheTarget(abstraction), items)];
}

function createOutsideDeclaration(abstraction, isAPatch) {
  const { outsideDeclaration } = abstraction;
  if (!outsideDeclaration) return [];
  const lines = outsideDeclaration.lines.flatMap(({ path, line, text }) => createLines(path, [{ line, text }]));
  return [createEnrichmentAbout(OUTSIDE_DECLARATION, listIdsOfTheTarget(abstraction), [...lines, ...createSearchedOnlyThePatch(isAPatch)])];
}

export function createEnrichmentsOfTheSurroundings(abstraction, { mode }) {
  const isAPatch = mode === CHANGE_MODES.PATCH;
  return [...createOutsideDeclaration(abstraction, isAPatch), ...(abstraction.scale === Scale.METHOD.name ? [] : createModuleAroundTheFolder(abstraction, isAPatch))];
}
