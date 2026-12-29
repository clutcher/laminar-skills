import { TargetAbstractionIds } from "../../../abstractions/TargetAbstractionIds.mjs";
import { PATH_BEHIND_THE_ENTRY_METHOD, PATH_FROM_THE_ENTRY_METHOD } from "../../../enrichments/declarations/BoundaryPath.mjs";
import { CHAIN_GROUP } from "../../../enrichments/declarations/ChainGroup.mjs";
import { CORE_OPERATION } from "../../../enrichments/declarations/CoreOperation.mjs";
import { ENTRY_BOUNDARY } from "../../../enrichments/declarations/EntryBoundary.mjs";
import { IN_OUT_OPERATION } from "../../../enrichments/declarations/InOutOperation.mjs";
import { MEMBER_GROUPS } from "../../../enrichments/declarations/MemberGroups.mjs";
import { REBUILT_VALUE } from "../../../enrichments/declarations/RebuiltValue.mjs";
import { TYPE_USED_AS_A_PARAMETER } from "../../../enrichments/declarations/TypeUsedAsAParameter.mjs";
import { TYPES_NAMED_BY_A_VARIANT_WORD } from "../../../enrichments/declarations/TypesNamedByAVariantWord.mjs";
import { JudgedAbstraction } from "../JudgedAbstraction.mjs";
import { holdsTheRole } from "../messages/ShownLines.mjs";

const compareByText = (left, right) => (left < right ? -1 : left > right ? 1 : 0);

function readPathOfAChainGroup({ items }) {
  const methods = items.listByRole("method");
  return (methods.find(method => holdsTheRole(method, "start")) ?? methods[0]).place.source;
}

const readPathOfTheFirstType = ({ items }) => items.listByRole("type")[0].place.source;

const readPathOfTheTarget = ({ target }, { abstractionsFile }) => abstractionsFile.findAbstractionOrDecision(target.ids[0]).places[0].source;

export const ENTRY_BOUNDARY_JUDGE = "judge-design-entry-boundary";

const SCALE_WORD_OF_AN_ENTRY_BOUNDARY = "CLASS";

// The design relations in the order in which their calls are numbered, each with the file and the scale by which a filter keeps it.
const DESIGN_RELATIONS = Object.freeze([
  { declaration: CHAIN_GROUP, judgeType: "judge-design-over-extraction", checkId: "D1", scaleWord: "METHOD", readPath: readPathOfAChainGroup },
  { declaration: TYPE_USED_AS_A_PARAMETER, judgeType: "judge-design-scoped-parameters", checkId: "D2", scaleWord: "CLASS", readPath: readPathOfTheTarget },
  { declaration: CORE_OPERATION, judgeType: "judge-design-leaked-details", checkId: "D3", scaleWord: "CLASS", readPath: readPathOfTheFirstType },
  { declaration: IN_OUT_OPERATION, judgeType: "judge-design-leaked-details", checkId: "D3", scaleWord: "METHOD", readPath: readPathOfTheTarget },
  { declaration: REBUILT_VALUE, judgeType: "judge-design-leaked-details", checkId: "D3", scaleWord: "METHOD", readPath: readPathOfTheTarget },
  { declaration: MEMBER_GROUPS, judgeType: "judge-design-missing-boundary", checkId: "D4", scaleWord: "CLASS", readPath: readPathOfTheTarget },
  { declaration: TYPES_NAMED_BY_A_VARIANT_WORD, judgeType: "judge-design-type-per-variant", checkId: "D5", scaleWord: "CLASS", readPath: readPathOfTheFirstType },
].map(Object.freeze));

// The file and the scale of a design relation or an entry boundary, by which a filter keeps its call and the cost plan counts it. Every other call has those of its abstraction.
export function readPlaceOfTheRelation({ judgeType, enrichment, target }, given) {
  if (judgeType === ENTRY_BOUNDARY_JUDGE) return { scaleWord: SCALE_WORD_OF_AN_ENTRY_BOUNDARY, path: readPathOfTheTarget({ target }, given) };
  const relation = DESIGN_RELATIONS.find(({ declaration }) => declaration.name === enrichment);
  if (relation === undefined) return undefined;
  return { scaleWord: relation.scaleWord, path: relation.readPath(given.enrichments.findEnrichment(relation.declaration, new TargetAbstractionIds(target.ids)), given) };
}

export const listCallsOfTheDesignRelations = (filter, given) => DESIGN_RELATIONS
  .filter(({ judgeType, scaleWord }) => filter.keepsJudgeType(judgeType) && filter.keepsScale(scaleWord))
  .flatMap(({ declaration, judgeType, checkId, readPath }) => given.enrichments.listEnrichments(declaration)
    .filter(enrichment => filter.keepsPath(readPath(enrichment, given)))
    .map(({ target }) => ({ judgeType, checkIds: [checkId], target: { ids: [...target.ids] }, enrichment: declaration.name })));

const MOST_CALLS_ON_ENTRY_BOUNDARIES = 12;

const MOST_ENTRY_BOUNDARIES_OF_1_CALL = 6;

const splitIntoChunks = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, index) => list.slice(index * size, (index + 1) * size));

const listCallerApplications = ({ items }) => items.listByRole("callerApplication").map(({ name }) => name);

const readEnclosingPlace = ({ items }) => items.findByRole("enclosingType").place;

const readFirstLine = ({ items }) => items.listByRole("line")[0].place.fromLine;

function createKeyOfTheEnclosingType(entryBoundary) {
  const { source, fromLine } = readEnclosingPlace(entryBoundary);
  return JSON.stringify([holdsTheRole(entryBoundary, "route"), source, fromLine]);
}

const createEntryBoundaryGroup = (entryBoundaries, index) => {
  const { source, fromLine } = readEnclosingPlace(entryBoundaries[0]);
  return { entryBoundaries, source, fromLine, sortKey: `entry:${source}:${fromLine}${index > 0 ? `:${index + 1}` : ""}`, callerCount: new Set(entryBoundaries.flatMap(listCallerApplications)).size };
};

const compareByTheMostCallers = (left, right) => right.callerCount - left.callerCount
  || compareByText(left.source, right.source) || left.fromLine - right.fromLine || compareByText(left.sortKey, right.sortKey);

// The fields or endpoints of 1 type are judged together, and the types with the most callers first, because only so many are asked.
export function listCallsOfTheEntryBoundaries(filter, given) {
  if (!filter.keepsJudgeType(ENTRY_BOUNDARY_JUDGE) || !filter.keepsScale(SCALE_WORD_OF_AN_ENTRY_BOUNDARY)) return [];
  const called = given.enrichments.listEnrichments(ENTRY_BOUNDARY)
    .filter(entryBoundary => filter.keepsPath(readPathOfTheTarget(entryBoundary, given)) && listCallerApplications(entryBoundary).length > 0);
  return [...Map.groupBy(called, createKeyOfTheEnclosingType).values()]
    .flatMap(entryBoundaries => splitIntoChunks([...entryBoundaries].sort((left, right) => readFirstLine(left) - readFirstLine(right)), MOST_ENTRY_BOUNDARIES_OF_1_CALL).map(createEntryBoundaryGroup))
    .sort(compareByTheMostCallers)
    .slice(0, MOST_CALLS_ON_ENTRY_BOUNDARIES)
    .map(({ entryBoundaries }) => ({ judgeType: ENTRY_BOUNDARY_JUDGE, checkIds: ["S1", "CP1", "D3"], target: { ids: entryBoundaries.flatMap(({ target }) => target.ids) } }));
}

const BOUNDARY_PATH_JUDGE = "judge-correctness-validate-at-the-boundary";

const MOST_CALLS_ON_BOUNDARY_PATHS = 24;

const DECLARATIONS_OF_A_BOUNDARY_PATH = Object.freeze([PATH_FROM_THE_ENTRY_METHOD, PATH_BEHIND_THE_ENTRY_METHOD]);

const compareByPlace = (left, right) => compareByText(left.path, right.path) || left.place.fromLine - right.place.fromLine;

export function listCallsOfTheBoundaryPaths(filter, idsJudgedAtTheirOwnScale, given) {
  if (!filter.keepsJudgeType(BOUNDARY_PATH_JUDGE)) return [];
  return DECLARATIONS_OF_A_BOUNDARY_PATH
    .flatMap(declaration => given.enrichments.listEnrichments(declaration).map(({ target }) => new JudgedAbstraction(new TargetAbstractionIds(target.ids), given)).sort(compareByPlace))
    .filter(judged => filter.keepsPath(judged.path) && idsJudgedAtTheirOwnScale.has(judged.id) && filter.keepsScale(judged.scaleWord))
    .slice(0, MOST_CALLS_ON_BOUNDARY_PATHS)
    .map(({ target }) => ({ judgeType: BOUNDARY_PATH_JUDGE, checkIds: ["CP6"], target: { ids: [...target.ids] } }));
}
