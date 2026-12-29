import { Scale } from "../../../abstractions/Abstraction.mjs";
import { readLanguageFamily } from "../../../code/index.mjs";
import { ENTRY_BOUNDARY_JUDGE, IO_PATHS_JUDGE, JUDGE_TYPE_BY_DESIGN_CHECK_MAP, TEST_PLAN_JUDGE } from "../../../checks/JudgeType.mjs";
import { TargetAbstractionIds } from "../../../abstractions/TargetAbstractionIds.mjs";
import { CHAIN_GROUP } from "../../../enrichments/declarations/ChainGroup.mjs";
import { ENTRY_BOUNDARY } from "../../../enrichments/declarations/EntryBoundary.mjs";
import { readPathOfTheAbstraction } from "../JudgedCode.mjs";
import { readEndMethodOfTheLoops } from "../LoopsOfTheEndMethod.mjs";

// The test plan is about the application, or about the language where no build file names one.
function readNameOfTheApplication({ first, path, abstractionsFile }) {
  const application = abstractionsFile.listEnclosingAbstractions(first.id).find(({ scale }) => scale === Scale.SYSTEM);
  return application === undefined ? readLanguageFamily(path) : readPathOfTheAbstraction(application) || application.name;
}

function readNameOfTheFirstMethod(code) {
  const methods = code.listItems(CHAIN_GROUP, "method");
  return (methods.find(({ items }) => items.findByRole("start") !== undefined) ?? methods[0]).name;
}

const readNameOfTheEnclosingType = code => code.enrichments.findEnrichment(ENTRY_BOUNDARY, new TargetAbstractionIds([code.id])).items.findByRole("enclosingType").items.findByRole("displayName").name;

const READ_NAME_BY_JUDGE_TYPE_MAP = new Map([
  [TEST_PLAN_JUDGE, readNameOfTheApplication],
  [IO_PATHS_JUDGE, code => readEndMethodOfTheLoops(code).name],
  [ENTRY_BOUNDARY_JUDGE, readNameOfTheEnclosingType],
  [JUDGE_TYPE_BY_DESIGN_CHECK_MAP.D1, readNameOfTheFirstMethod],
]);

export const readNameOfTheJudgeCall = code => (READ_NAME_BY_JUDGE_TYPE_MAP.get(code.judgeType) ?? (({ shownName }) => shownName))(code);
