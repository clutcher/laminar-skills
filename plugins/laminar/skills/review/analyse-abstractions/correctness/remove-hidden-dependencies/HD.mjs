import { createCheckOfTheJudge } from "../../../scripts/review/findings/checks/JudgeCheck.mjs";

export const HD = {
  failure: "Remove Hidden Dependencies",
  question: "Does the code read or change something that its boundary does not show?",
  questionSource: "the review's own",
  search: null,
  decideByModel: null,
  checks: {
    ...createCheckOfTheJudge({
      marker: "HD",
      judgeType: "judge-correctness-prevention",
      checkId: "CP5",
      guide: "For each value that the code takes from outside its parameters and its fields, ask whether a reader of the boundary would expect it.",
    }),
  },
};
