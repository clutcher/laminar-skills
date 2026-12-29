import { createCheckOfTheJudge } from "../../../scripts/review/findings/checks/JudgeCheck.mjs";

export const OE = {
  failure: "Over-Extraction",
  question: "Does a reader follow several methods to learn 1 decision?",
  questionSource: "the review's own",
  search: null,
  decideByModel: null,
  checks: {
    ...createCheckOfTheJudge({
      marker: "OE",
      judgeType: "judge-design-over-extraction",
      checkId: "D1",
      guide: "For each method that only its own caller calls, ask what its boundary hides from that caller.",
    }),
  },
};
