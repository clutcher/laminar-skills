import { createCheckOfTheJudge } from "../../../scripts/review/findings/checks/JudgeCheck.mjs";

export const MB = {
  failure: "Missing Boundary",
  question: "Does a group of members serve something that the class never names?",
  questionSource: "the review's own",
  search: null,
  decideByModel: null,
  checks: {
    ...createCheckOfTheJudge({
      marker: "MB",
      judgeType: "judge-design-missing-boundary",
      checkId: "D4",
      guide: "For each group of members that share nothing with the others, ask what the group is for.",
    }),
  },
};
