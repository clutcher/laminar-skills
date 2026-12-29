import { BodyAvailability, Scale, TestRole } from "../../../abstractions/Abstraction.mjs";
import { ChangeLimit } from "../../../abstractions/AbstractionChange.mjs";
import { CHECKS_BY_ID_MAP } from "../../../checks/CheckCatalog.mjs";
import { holdsKeyTreesAt, isAFileNamedByTheLanguage, isATypesOnlyFile } from "../../../code/index.mjs";
import { SIGNS_IN_THE_REVIEWED_LINES } from "../../../enrichments/declarations/SignsInTheReviewedLines.mjs";
import { FUNCTIONS_INSIDE_CALL_ARGUMENTS, OPEN_CONSTRUCTS } from "../../../enrichments/declarations/OpenConstructs.mjs";
import { MODULE_AROUND_THE_FOLDER } from "../../../enrichments/declarations/ModuleAroundTheFolder.mjs";
import { ChangeWord } from "../JudgedAbstraction.mjs";
import { listSameWords } from "../messages/PlaceList.mjs";
import { isAReviewOfAShape, isAReviewOfDocuments } from "../messages/ShownLines.mjs";
import { findTheSingleLetterName, listCommentsTheJudgeReads, onlyStoresItsParameters } from "../settled/ScriptSettledForms.mjs";

const JUDGE_BY_SCALE_WORD_MAP = new Map([
  ["VARIABLE", "judge-simplicity-variable"],
  ["METHOD", "judge-simplicity-method"],
  ["CLASS", "judge-simplicity-class"],
  ["MODULE", "judge-simplicity-module"],
]);

const INNER_ABSTRACTIONS_JUDGE_BY_SCALE_WORD_MAP = new Map([
  ["CLASS", "judge-simplicity-class-inner-abstractions"],
  ["MODULE", "judge-simplicity-module-inner-abstractions"],
]);

const PREVENTION_JUDGE = "judge-correctness-prevention";

const PERFORMANCE_JUDGE = "judge-performance-abstraction";

const DECISION_JUDGE = "judge-simplicity-decision";

const COMMENT_JUDGE = "judge-simplicity-comment";

export const TEST_METHOD_JUDGE = "judge-correctness-simplicity-test-method";

const JUDGES_THAT_NEED_NO_SLICE = Object.freeze([DECISION_JUDGE, COMMENT_JUDGE]);

export const readsTheSlice = ({ judgeType }) => !JUDGES_THAT_NEED_NO_SLICE.includes(judgeType);

const ALLOWED_OPEN_CONSTRUCTS = CHECKS_BY_ID_MAP.S6.gate.allowed;

const ALLOWED_PHASE_MARKS = CHECKS_BY_ID_MAP.S4.gate.allowed;

const holdsBehavior = judged => !(judged.path && isATypesOnlyFile(judged.path));

const isAMethod = judged => judged.scale === Scale.METHOD;

const isAModule = judged => judged.scale === Scale.MODULE;

const isOnlyRead = judged => [ChangeWord.REFERENCE, ChangeWord.RENAMED].includes(judged.changeWord);

const holdsTooManyOpenConstructs = judged => isAMethod(judged) && judged.listItems(OPEN_CONSTRUCTS, "openConstruct").length > ALLOWED_OPEN_CONSTRUCTS;

const holdsTheInternalsToJudge = judged => judged.scale !== Scale.VARIABLE && !(isAMethod(judged) && !holdsBehavior(judged));

function listSimplicityCheckIds(judged) {
  if (judged.isAFileOfFunctions && isAFileNamedByTheLanguage(judged.path)) return [];
  if (isOnlyRead(judged)) return ["S2"];
  if (judged.isTest && judged.testRole !== TestRole.HELPER) return ["S2", "S5"];
  if (onlyStoresItsParameters(judged)) return [];
  return [
    ...(findTheSingleLetterName(judged) ? [] : ["S2"]),
    ...(holdsTheInternalsToJudge(judged) || judged.holdsAnItem(FUNCTIONS_INSIDE_CALL_ARGUMENTS, "function") ? ["S5"] : []),
    ...(holdsTooManyOpenConstructs(judged) ? ["S6"] : []),
  ];
}

function listSimplicityCalls(judged) {
  const checkIds = listSimplicityCheckIds(judged);
  return [
    { judgeType: JUDGE_BY_SCALE_WORD_MAP.get(judged.scaleWord), checkIds },
    { judgeType: INNER_ABSTRACTIONS_JUDGE_BY_SCALE_WORD_MAP.get(judged.scaleWord), checkIds: checkIds.filter(checkId => checkId === "S5") },
  ];
}

const createPreventionCall = judged => ({
  judgeType: PREVENTION_JUDGE,
  checkIds: ["CP1", "CP3", "CP4", ...(judged.holdsAnItem(SIGNS_IN_THE_REVIEWED_LINES, "hiddenDependency") ? ["CP5"] : []), "CP7"],
});

const PERFORMANCE_CALL = Object.freeze({ judgeType: PERFORMANCE_JUDGE, checkIds: Object.freeze(["P2", "P3", "P4"]) });

const DECISION_CALL = Object.freeze({ judgeType: DECISION_JUDGE, checkIds: Object.freeze(["S1"]) });

const COMMENT_CALL = Object.freeze({ judgeType: COMMENT_JUDGE, checkIds: Object.freeze(["S2", "S5"]) });

const createTestMethodCall = judged => ({ judgeType: TEST_METHOD_JUDGE, checkIds: ["S2", ...((judged.body.phaseMarkCount ?? 0) > ALLOWED_PHASE_MARKS ? ["S4"] : []), "S5", "CD2"] });

function listCallsOfATestMethod(judged) {
  if (judged.testRole === TestRole.HOOK) return [];
  return judged.testRole === TestRole.HELPER ? listSimplicityCalls(judged) : [createTestMethodCall(judged)];
}

function listCallsOfTestCode(judged) {
  if (isAMethod(judged) && judged.isChangedInItsCode) return listCallsOfATestMethod(judged);
  return (judged.isAClass && judged.isChangedAtItsBoundary) || isAModule(judged) ? listSimplicityCalls(judged) : [];
}

const isOnlyMoreFolders = judged => isAModule(judged)
  && (judged.isLimitedTo(ChangeLimit.CREATED_SUBFOLDERS) || judged.isLimitedTo(ChangeLimit.WHAT_THE_FOLDER_EXPOSES) || judged.changeWord === ChangeWord.INTERNALS_CHANGED);

const isJudgedByItsNameAlone = judged => (!judged.isJudgedWhole && (isOnlyRead(judged) || isOnlyMoreFolders(judged))) || holdsKeyTreesAt(judged.path);

const isAskedForPrevention = judged => judged.isAClass || isAModule(judged) || (isAMethod(judged) && holdsBehavior(judged));

const isWithNoBodyInTheShape = judged => judged.body.availability === BodyAvailability.NOT_GIVEN;

const isAskedForPerformance = judged => (judged.isAClass || isAMethod(judged)) && holdsBehavior(judged) && !isWithNoBodyInTheShape(judged);

const listCallsOfProductionCode = judged => [
  ...listSimplicityCalls(judged),
  ...(isAskedForPrevention(judged) ? [createPreventionCall(judged)] : []),
  ...(isAskedForPerformance(judged) ? [PERFORMANCE_CALL] : []),
  ...(listSameWords(judged).length > 0 ? [DECISION_CALL] : []),
  ...(listCommentsTheJudgeReads(judged).length > 0 ? [COMMENT_CALL] : []),
];

function listCallsOfItsKind(judged) {
  if (judged.isADocumentSection) return [...(judged.name ? listSimplicityCalls(judged) : []), createPreventionCall(judged)];
  if (judged.isLimitedTo(ChangeLimit.COMMENTS)) return listCommentsTheJudgeReads(judged).length > 0 ? [COMMENT_CALL] : [];
  if (judged.holdsAnItem(MODULE_AROUND_THE_FOLDER, "holdsOnlyPlacedTestFiles")) return [];
  if (judged.isTest) return listCallsOfTestCode(judged);
  return isJudgedByItsNameAlone(judged) ? listSimplicityCalls(judged) : listCallsOfProductionCode(judged);
}

// A folder of a shape or a document shows only the heads of what stands in it, which the calls on its classes hold already.
const isLeftOut = (judged, { judgeType }, runFacts) => judgeType === PREVENTION_JUDGE && isAModule(judged) && (isAReviewOfAShape(runFacts) || isAReviewOfDocuments(runFacts));

// The judges that are asked about 1 abstraction, each with its checks, in the order in which their calls are numbered.
export const listCallsOfAnAbstraction = (judged, runFacts) => listCallsOfItsKind(judged)
  .filter(({ judgeType, checkIds }) => judgeType !== undefined && checkIds.length > 0)
  .filter(call => !isLeftOut(judged, call, runFacts));

const FACTS_AT_A_BOUNDARY = Object.freeze(["exposedDomainType", "importOfInOrOutCode", "spiImplementedInsideTheApp", "hiddenCrossing"]);

const holdsAFactAtItsBoundary = judged => FACTS_AT_A_BOUNDARY.some(fact => judged.holdsAnItem(MODULE_AROUND_THE_FOLDER, fact));

const isChangedOnlyInside = judged => [ChangeWord.INTERNALS_CHANGED, ChangeWord.MOVED].includes(judged.changeWord);

// Where only the internals changed, the changed inner abstractions are judged in the place of the one that encloses them.
export function isJudgedAtItsOwnScale(judged) {
  if (judged.isJudgedWhole || !isChangedOnlyInside(judged)) return true;
  return (isAMethod(judged) && judged.changeWord !== ChangeWord.MOVED) || (isAModule(judged) && holdsAFactAtItsBoundary(judged));
}
