import { CHECK_NAMES, SCREEN_FIELDS, SCREEN_FIELDS_BY_CHECK_MAP } from "../../checks/CheckCatalog.mjs";
import { TargetAbstractionIds } from "../../abstractions/TargetAbstractionIds.mjs";
import { CORE_OPERATION } from "../../enrichments/declarations/CoreOperation.mjs";
import { IN_OUT_OPERATION } from "../../enrichments/declarations/InOutOperation.mjs";
import { JudgedAbstraction } from "./JudgedAbstraction.mjs";

const JUDGES_OF_AN_ABSTRACTION_BEHIND_THE_SCREEN = Object.freeze(["judge-correctness-prevention", "judge-performance-abstraction"]);

const JUDGE_OF_THE_LEAKED_DETAILS = "judge-design-leaked-details";

export const isAJudgeBehindTheScreen = judgeType => JUDGES_OF_AN_ABSTRACTION_BEHIND_THE_SCREEN.includes(judgeType) || judgeType === JUDGE_OF_THE_LEAKED_DETAILS;

const NO_FIELDS = Object.freeze([]);

const FIELD_OF_A_BUSINESS_RULE = "decidesBusinessRule";

const givesItsOwnOutput = ({ target }, { enrichments }) => enrichments.findEnrichment(CORE_OPERATION, new TargetAbstractionIds(target.ids)).items.listByRole("ownOutput").length > 0;

// The answers of the screen that must all be yes before the check of the call is asked. A check with none is asked at once.
export function listScreenFields(checkId, judgeCall, given) {
  const { judgeType, enrichment, target } = judgeCall;
  if (JUDGES_OF_AN_ABSTRACTION_BEHIND_THE_SCREEN.includes(judgeType)) {
    return new JudgedAbstraction(target, given).isTest ? NO_FIELDS : SCREEN_FIELDS_BY_CHECK_MAP[checkId] ?? NO_FIELDS;
  }
  if (judgeType !== JUDGE_OF_THE_LEAKED_DETAILS) return NO_FIELDS;
  if (enrichment === IN_OUT_OPERATION.name) return [FIELD_OF_A_BUSINESS_RULE];
  return enrichment === CORE_OPERATION.name && !givesItsOwnOutput(judgeCall, given) ? SCREEN_FIELDS_BY_CHECK_MAP[checkId] : NO_FIELDS;
}

export const isScreened = (judgeCall, given) => judgeCall.checkIds.some(checkId => listScreenFields(checkId, judgeCall, given).length > 0);

// The checks that the answer of the screen leaves open. Only a no closes a check, so where the screen gave no answer, or left out the one that the check waits for, the check is asked.
export function listOpenCheckIds(judgeCall, screenAnswer, given) {
  if (screenAnswer === undefined) return judgeCall.checkIds;
  return judgeCall.checkIds.filter(checkId => listScreenFields(checkId, judgeCall, given).every(field => screenAnswer[field] !== false));
}

// The judge must not read an answer that the screen left out as a no, so the line leaves out an awaited one.
export function formatScreenAnswers(screenAnswer, judgeCall, given) {
  const awaitedFields = new Set([FIELD_OF_A_BUSINESS_RULE, ...judgeCall.checkIds.flatMap(checkId => listScreenFields(checkId, judgeCall, given))]);
  const shownFields = SCREEN_FIELDS.filter(field => screenAnswer[field] !== undefined || !awaitedFields.has(field));
  return `Screen answers: ${shownFields.map(field => `${field} ${screenAnswer[field] === true}`).join(", ")}`;
}

export const formatChecksToAnswer = checkIds => `Checks to answer: ${checkIds.map(checkId => `${checkId} ${CHECK_NAMES[checkId]}`).join(", ")}`;
