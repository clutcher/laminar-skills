import { createCheckOfTheJudge } from "../../../scripts/review/findings/checks/JudgeCheck.mjs";

export const TV = {
  failure: "Type per Variant",
  question: "Would 1 type with the variant as a value hold what these types hold several times?",
  questionSource: "the review's own",
  search: null,
  decideByModel: null,
  checks: {
    ...createCheckOfTheJudge({
      marker: "TV",
      judgeType: "judge-design-type-per-variant",
      checkId: "D5",
      guide: "For types whose names differ by 1 word, ask whether their members answer the same questions.",
    }),
  },
};
