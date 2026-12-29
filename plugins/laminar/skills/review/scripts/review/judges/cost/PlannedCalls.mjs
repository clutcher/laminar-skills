import { ReviewScope } from "../../../abstractions/Abstraction.mjs";
import { TargetAbstractionIds } from "../../../abstractions/TargetAbstractionIds.mjs";
import { CORE_OPERATION } from "../../../enrichments/declarations/CoreOperation.mjs";
import { MODULE_AROUND_THE_FOLDER } from "../../../enrichments/declarations/ModuleAroundTheFolder.mjs";
import { ENTRY_BOUNDARY_JUDGE, readPlaceOfTheRelation } from "../choice/CallsOfTheRelations.mjs";
import { findEndMethodOfTheCall, IO_PATHS_JUDGE } from "../io/EndMethodsOfTheRun.mjs";
import { JudgedAbstraction } from "../JudgedAbstraction.mjs";
import { getJudgedTree } from "../JudgedTree.mjs";
import { listScreenFields } from "../ScreenGates.mjs";
import { readApplicationOf, TEST_PLAN_JUDGE } from "../TestPlans.mjs";

function findModuleRoot(judged, given) {
  const tree = getJudgedTree(given);
  for (let enclosing = tree.find(judged.id); enclosing !== undefined; enclosing = tree.findEnclosing(enclosing)) {
    const [moduleRoot] = enclosing.listItems(MODULE_AROUND_THE_FOLDER, "moduleRoot");
    if (moduleRoot !== undefined) return moduleRoot.place.source;
  }
  return undefined;
}

function describeEndMethod(judgeCall, given) {
  const endMethod = findEndMethodOfTheCall(judgeCall, given);
  const reachingCalls = endMethod.listReachingCalls();
  return {
    scale: "METHOD",
    path: endMethod.place.source,
    ioPaths: {
      id: judgeCall.id,
      endMethod: endMethod.id,
      displayName: endMethod.name,
      path: endMethod.place.source,
      reachingCalls: reachingCalls.length,
      loops: reachingCalls.reduce((total, reachingCall) => total + reachingCall.listLoops().length, 0),
      endCalls: endMethod.listEndCalls().length,
    },
  };
}

function readPathOfTheApplication(judged, given) {
  const { key, isFoundByItsBuildFile } = readApplicationOf(judged, given);
  return isFoundByItsBuildFile ? key : "";
}

function describePlace(judgeCall, given) {
  if (judgeCall.judgeType === IO_PATHS_JUDGE) return describeEndMethod(judgeCall, given);

  const judged = new JudgedAbstraction(new TargetAbstractionIds(judgeCall.target.ids), given);
  if (judgeCall.judgeType === TEST_PLAN_JUDGE) return { scale: "APPLICATION", path: readPathOfTheApplication(getJudgedTree(given).find(judged.id), given) };

  const relation = readPlaceOfTheRelation(judgeCall, given);
  if (relation !== undefined) return { scale: relation.scaleWord, path: relation.path };
  return { scale: judged.scaleWord, path: judged.path, moduleRoot: findModuleRoot(judged, given) };
}

const canBeClosedByTheScreen = (judgeCall, given) => judgeCall.checkIds.every(checkId => listScreenFields(checkId, judgeCall, given).length > 0);

// A test plan is about an application, and the loops of an end method run through many files.
const JUDGES_OF_NO_SINGLE_FILE = Object.freeze([TEST_PLAN_JUDGE, IO_PATHS_JUDGE]);

// The operations of a core type bring its call, and not the type.
const listIdsThatBringTheCall = ({ enrichment, target: { ids } }) => (enrichment === CORE_OPERATION.name ? ids.slice(1) : ids);

// The field of an entry boundary, and a method that stands only as context, are judged whole where their type is.
function isJudgedWhole(id, { judgeType }, { abstractionsFile }) {
  const { reviewScope, enclosingAbstractionId } = abstractionsFile.findAbstractionOrDecision(id);
  if (reviewScope === ReviewScope.WHOLE) return true;
  const followsItsType = judgeType === ENTRY_BOUNDARY_JUDGE || reviewScope === ReviewScope.CONTEXT_ONLY;
  return followsItsType && abstractionsFile.findAbstractionOrDecision(enclosingAbstractionId)?.reviewScope === ReviewScope.WHOLE;
}

const isAboutAFileJudgedWhole = (judgeCall, given) => !JUDGES_OF_NO_SINGLE_FILE.includes(judgeCall.judgeType)
  && listIdsThatBringTheCall(judgeCall).some(id => isJudgedWhole(id, judgeCall, given));

// The calls of a run with what their cost and its groups rest on.
export const listPlannedCalls = given => given.runFacts.judgeCalls.map(judgeCall => ({
  judgeType: judgeCall.judgeType,
  canBeClosedByTheScreen: canBeClosedByTheScreen(judgeCall, given),
  isAboutAFileJudgedWhole: isAboutAFileJudgedWhole(judgeCall, given),
  ...describePlace(judgeCall, given),
}));
