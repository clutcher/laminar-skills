import { createCheckOfTheJudge } from "../../../scripts/review/findings/checks/JudgeCheck.mjs";

export const RC = {
  failure: "Resource Recreation",
  question: "Is a resource made again that could be kept and used again?",
  questionSource: "the review's own",
  search: null,
  decideByModel: null,
  checks: {
    ...createCheckOfTheJudge({
      marker: "RC",
      judgeType: "judge-performance-abstraction",
      checkId: "P4",
      guide: "For each resource that costs time to make, ask how often the code makes it.",
    }),
  },
};
