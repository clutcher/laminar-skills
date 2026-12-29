import { TargetAbstractionIds } from "../../abstractions/TargetAbstractionIds.mjs";
import { CORE_OPERATION } from "../../enrichments/declarations/CoreOperation.mjs";
import { IN_OUT_OPERATION } from "../../enrichments/declarations/InOutOperation.mjs";
import { REBUILT_VALUE } from "../../enrichments/declarations/RebuiltValue.mjs";
import { CHAIN_GROUP } from "../../enrichments/declarations/ChainGroup.mjs";
import { TYPE_USED_AS_A_PARAMETER } from "../../enrichments/declarations/TypeUsedAsAParameter.mjs";
import { MEMBER_GROUPS } from "../../enrichments/declarations/MemberGroups.mjs";
import { TYPES_NAMED_BY_A_VARIANT_WORD } from "../../enrichments/declarations/TypesNamedByAVariantWord.mjs";
import { findJudgeCall, listJudgeCallsOfTheCheck } from "./JudgeCalls.mjs";

const NO_NAMED_ENRICHMENT = Object.freeze([undefined]);

// A judge of a design relation reads 1 enrichment of its target, and the call names it, because 1 target can stand in several of them.
const ENRICHMENT_NAMES_BY_JUDGE_MAP = new Map([
  ["judge-design-over-extraction", [CHAIN_GROUP.name]],
  ["judge-design-scoped-parameters", [TYPE_USED_AS_A_PARAMETER.name]],
  ["judge-design-leaked-details", [CORE_OPERATION.name, IN_OUT_OPERATION.name, REBUILT_VALUE.name]],
  ["judge-design-missing-boundary", [MEMBER_GROUPS.name]],
  ["judge-design-type-per-variant", [TYPES_NAMED_BY_A_VARIANT_WORD.name]],
]);

export function findJudgeCallAbout(target, judgeType, given) {
  const enrichmentNames = ENRICHMENT_NAMES_BY_JUDGE_MAP.get(judgeType) ?? NO_NAMED_ENRICHMENT;
  return enrichmentNames.map(enrichment => findJudgeCall(given, { judgeType, target, enrichment })).find(judgeCall => judgeCall !== undefined);
}

export const createTargetLister = (judgeType, checkId) => (abstractionsFile, enrichments, { runFacts }) =>
  listJudgeCallsOfTheCheck({ runFacts }, judgeType, checkId).map(({ target }) => new TargetAbstractionIds(target.ids, target.aboutId));
