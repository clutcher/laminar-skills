import { Scale } from "../../../../../code/index.mjs";
import { NAMED_DECLARATIONS } from "../../../../../enrichments/declarations/NamedDeclarations.mjs";
import { REACHING_TESTS } from "../../../../../enrichments/declarations/ReachingTests.mjs";
import { TEST_FRICTION } from "../../../../../enrichments/declarations/TestFriction.mjs";
import { createCount, createEnrichmentAbout, createItem, createLeftOut, createLeftOutWhere, createLines, createMark, createModuleRoot, createNamedItems, createPlace, createSearchedOnlyThePatch, createValue, listIdsOfTheTarget } from "./ItemForms.mjs";

const MINIFIED_FILES = "minified files";

function createFriction(abstraction, isAPatch) {
  const { testFriction } = abstraction;
  if (!testFriction) return [];
  const items = [
    ...testFriction.map(({ kind, path, line, text }) => ({ role: "friction", kind, place: createPlace(path, line), text })),
    ...createLeftOutWhere(testFriction.leftOut?.length, "lines", testFriction.leftOut?.length),
    ...createSearchedOnlyThePatch(isAPatch),
  ];
  return [createEnrichmentAbout(TEST_FRICTION, listIdsOfTheTarget(abstraction), items)];
}

const createTopClassItem = topClass => createItem("topClass", { name: topClass.name, place: createPlace(topClass.path, topClass.line) },
  [...createNamedItems("step", topClass.chain), ...(topClass.methods ?? []).map(method => ({ role: "entryMethod", name: method.name, place: createPlace(topClass.path, method.line) }))]);

const createTestItem = reach => createItem("test", { kind: reach.kind, place: createPlace(reach.path) }, [
  ...createNamedItems("step", reach.chain),
  ...createValue("stepCount", reach.hops),
  ...createNamedItems("testMethod", reach.methods),
  ...createMark("isChangedToo", reach.changedInTheChange),
  ...createMark("hasTheNameOfTheClass", reach.exactFileName),
  { role: "sharedWordCount", value: reach.sharedStems },
  { role: "sharedFileNameWordCount", value: reach.fileNameStems },
]);

// The number of members of a class says whether it holds data alone, which the test plan asks about.
const createMemberCount = abstraction => (abstraction.scale === Scale.CLASS.name ? createCount("memberCount", abstraction.measures?.stepCount) : []);

function createReachingTests(abstraction, isAPatch) {
  const reach = abstraction.reachingTests;
  if (!reach) return [];
  const items = [
    ...createNamedItems("testedType", [reach.testedTypeName]),
    ...createMemberCount(abstraction),
    ...createNamedItems("supertype", reach.supertypes),
    ...createNamedItems("implementation", reach.implementations),
    ...reach.topClasses.map(createTopClassItem),
    ...reach.ranked.map(createTestItem),
    ...reach.stops.map(text => createLeftOut("searches", undefined, text)),
    ...createLeftOutWhere(reach.leftOutTopClassCount, "top classes", reach.leftOutTopClassCount),
    ...createLeftOutWhere(reach.minifiedSkipped, MINIFIED_FILES, reach.minifiedSkipped),
    ...createSearchedOnlyThePatch(isAPatch),
  ];
  return [createEnrichmentAbout(REACHING_TESTS, listIdsOfTheTarget(abstraction), items)];
}

const createReadAtItem = readPlace => createItem("readAt", { place: createPlace(readPlace.path, readPlace.line), text: readPlace.text },
  [...createModuleRoot(readPlace.moduleRoot), ...createLines(readPlace.path, readPlace.below, "lineBelow")]);

const createDeclarationItem = ({ name, path, line, text, readAt }) => createItem("declaration", { name, place: createPlace(path, line), text },
  [...(readAt ?? []).map(createReadAtItem), ...createMark("isReadByNoProductionCode", readAt?.length === 0)]);

function createNamedDeclarations(abstraction, isAPatch) {
  const named = abstraction.namedDeclarations;
  if (!named) return [];
  const items = [
    ...named.declarations.map(createDeclarationItem),
    ...createModuleRoot(named.homeRoot),
    ...createLeftOutWhere(named.stopped, "declarations"),
    ...createSearchedOnlyThePatch(isAPatch),
  ];
  return [createEnrichmentAbout(NAMED_DECLARATIONS, listIdsOfTheTarget(abstraction), items)];
}

export function createEnrichmentsOfTheTests(abstraction, { isAPatch }) {
  return [...createFriction(abstraction, isAPatch), ...createReachingTests(abstraction, isAPatch), ...createNamedDeclarations(abstraction, isAPatch)];
}
