import { formatTextStageName, TEXT_QUESTION_MODEL, TextStage } from "./TextQuestions.mjs";

// Assumed for each text question of the extraction of a document; no paid run has measured 1 yet.
export const STARTING_DOLLARS_OF_A_TEXT_CALL = 0.001;

// Measured on 2026-12-25 on Haiku at low effort, 1581 calls on 1 sentence each for $0.37, the cost of the 3 sessions included.
export const STARTING_DOLLARS_OF_A_CALL_ON_1_SENTENCE = 0.00023;

const STAGE_OF_THE_CALLS_ON_1_SENTENCE = formatTextStageName(TextStage.THIRD);

const readDollarsOfATextCall = stage => (stage === STAGE_OF_THE_CALLS_ON_1_SENTENCE ? STARTING_DOLLARS_OF_A_CALL_ON_1_SENTENCE : STARTING_DOLLARS_OF_A_TEXT_CALL);

export function estimateExtractionCost(callsByStageMap) {
  return Object.entries(callsByStageMap).map(([stage, calls]) => ({ stage, calls, dollars: calls * readDollarsOfATextCall(stage), model: TEXT_QUESTION_MODEL }));
}
