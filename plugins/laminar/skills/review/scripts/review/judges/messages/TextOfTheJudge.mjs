import { CORE_OPERATION } from "../../../enrichments/declarations/CoreOperation.mjs";
import { IN_OUT_OPERATION } from "../../../enrichments/declarations/InOutOperation.mjs";
import { REBUILT_VALUE } from "../../../enrichments/declarations/RebuiltValue.mjs";
import { JudgedAbstraction } from "../JudgedAbstraction.mjs";
import { writeAbstractionText } from "./AbstractionText.mjs";
import { writeBoundaryPathText } from "./BoundaryPathText.mjs";
import { writeChainGroupText } from "./ChainGroupText.mjs";
import { writeCommentText } from "./CommentText.mjs";
import { writeCoreOperationText } from "./CoreOperationText.mjs";
import { writeEntryBoundaryText } from "./EntryBoundaryText.mjs";
import { writeInOutOperationText } from "./InOutOperationText.mjs";
import { writeIoPathsText } from "./IoPathsText.mjs";
import { writeMemberGroupsText } from "./MemberGroupsText.mjs";
import { writeParameterTypeText } from "./ParameterTypeText.mjs";
import { writeRebuiltValueText } from "./RebuiltValueText.mjs";
import { writeTestPlanText } from "./TestPlanText.mjs";
import { writeVariantTypesText } from "./VariantTypesText.mjs";

const TEXT_OF_LEAKED_DETAILS_BY_ENRICHMENT_MAP = new Map([
  [CORE_OPERATION.name, writeCoreOperationText],
  [IN_OUT_OPERATION.name, writeInOutOperationText],
  [REBUILT_VALUE.name, writeRebuiltValueText],
]);

const writeLeakedDetailsText = (target, judgeCall, given) => TEXT_OF_LEAKED_DETAILS_BY_ENRICHMENT_MAP.get(judgeCall.enrichment)(target, judgeCall, given);

const writeTextOf1Abstraction = (target, judgeCall, given) => writeAbstractionText(new JudgedAbstraction(target, given), judgeCall, given);

const writeTextOfTheComments = (target, judgeCall, given) => writeCommentText(new JudgedAbstraction(target, given), judgeCall, given);

const WRITER_BY_JUDGE_MAP = new Map([
  ["judge-design-over-extraction", writeChainGroupText],
  ["judge-design-scoped-parameters", writeParameterTypeText],
  ["judge-design-leaked-details", writeLeakedDetailsText],
  ["judge-design-missing-boundary", writeMemberGroupsText],
  ["judge-design-type-per-variant", writeVariantTypesText],
  ["judge-design-entry-boundary", writeEntryBoundaryText],
  ["judge-correctness-validate-at-the-boundary", writeBoundaryPathText],
  ["judge-correctness-test-plan", writeTestPlanText],
  ["judge-performance-io-paths", writeIoPathsText],
  ["judge-simplicity-comment", writeTextOfTheComments],
]);

// The text of the file that a call of a judge names.
export function writeTextOfTheJudge(target, judgeCall, given) {
  const writeText = WRITER_BY_JUDGE_MAP.get(judgeCall.judgeType) ?? writeTextOf1Abstraction;
  return writeText(target, judgeCall, given);
}
