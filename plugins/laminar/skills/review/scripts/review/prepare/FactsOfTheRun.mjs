import { CHANGE_MODES, chooseRepositoryToRead, findDeployableRoots } from "../../code/index.mjs";
import { hashTheCodeGraph } from "../../run-files/CodeGraphHash.mjs";
import { listFieldGroups, listIdsOfTheJudged } from "./abstractions/FieldsOfTheGroups.mjs";

const createPropertyWhenGiven = (key, value) => (value === undefined || value === null || (typeof value === "object" && Object.keys(value).length === 0) ? {} : { [key]: value });

// The facts that a run has before its plan: what was read and what was left out. reviewed is what the extract step or the builder of a shape or of a document gives.
export const createFactsOfTheExtract = (reviewed, { isAskedByFailure } = {}) => ({
  mode: reviewed.mode,
  modeReason: reviewed.modeReason,
  target: reviewed.target ?? "",
  counts: reviewed.counts,
  excluded: reviewed.excluded ?? [],
  notParsed: reviewed.notParsed ?? [],
  ...createPropertyWhenGiven("leftOutFiles", reviewed.leftOutFiles),
  ...createPropertyWhenGiven("changedLinesOfTheKindBase", reviewed.changedLinesOfTheKindBase),
  ...createPropertyWhenGiven("wholeFiles", reviewed.wholeFiles),
  dependencies: reviewed.dependencies,
  publicChangeKinds: reviewed.publicChangeKinds,
  ...(isAskedByFailure ? { isAskedByFailure: true } : {}),
});

export const createFactsOfTheCode = (runFolder, { mode, target }) => ({
  codeGraphHash: hashTheCodeGraph(runFolder),
  applicationRoots: findDeployableRoots(chooseRepositoryToRead(mode, target) || ""),
});

// A shape and a document have constants with no value to name. Only a document run names its documents.
export const createFactsOfNoCode = ({ mode, documents, constantsWithNoValue, constantsNotRead }) => ({
  ...(mode === CHANGE_MODES.DOCUMENT ? { documents } : {}),
  constantsWithNoValue,
  constantsNotRead,
});

export const createFactsOfTheFilter = filter => ({ filter: { paths: filter.convertToPathArguments(), scales: filter.scales, judges: filter.judges } });

export const createFactsOfTheFieldGroups = judgedAbstractions => createPropertyWhenGiven("fieldGroups", listFieldGroups(judgedAbstractions));

// The order in which the judges are asked, with the abstraction that the tree of the scripts lists each one under where the file says another one.
export const createJudgedOrder = (judgedAbstractions, listedUnderByIdMap) => ({
  judgedOrder: judgedAbstractions.flatMap(judged => listIdsOfTheJudged(judged).map(id => ({ id, ...listedUnderByIdMap.get(id) }))),
});
