import { createCheckOfTheJudge } from "../../../scripts/review/findings/checks/JudgeCheck.mjs";

export const VB = {
  failure: "Validate at the Boundary",
  question: "Is each value from outside checked once, where it comes in?",
  questionSource: "the review's own",
  search: null,
  decideByModel: null,
  checks: {
    ...createCheckOfTheJudge({
      marker: "VB",
      judgeType: "judge-correctness-validate-at-the-boundary",
      checkId: "CP6",
      guide: "Follow each value from the entry to where it leaves the process, and ask where it is checked.",
    }),
  },
};
