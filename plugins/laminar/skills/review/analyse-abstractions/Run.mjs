import { ANSWER_FINDER, REFUTER, VERIFIER } from "../scripts/review/findings/SecondLookSlots.mjs";
import { SCREEN_OF_THE_IO_RULES } from "../scripts/review/judges/IoRuleScreen.mjs";

export const Run = {
  prepare: SCREEN_OF_THE_IO_RULES,
  answerQuestions: ANSWER_FINDER,
  refute: REFUTER,
  verify: VERIFIER,
  ownSection: null,
};
