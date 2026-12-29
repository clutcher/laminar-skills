import { createCheckOfTheJudge } from "../../../scripts/review/findings/checks/JudgeCheck.mjs";

export const ER = {
  failure: "Excess Retrieval",
  question: "Does the code read more than it uses?",
  questionSource: "the review's own",
  search: null,
  decideByModel: null,
  checks: {
    ...createCheckOfTheJudge({
      marker: "ER",
      judgeType: "judge-performance-abstraction",
      checkId: "P3",
      guide: "For each read, compare what it brings with what the code after it uses.",
    }),
  },
};
