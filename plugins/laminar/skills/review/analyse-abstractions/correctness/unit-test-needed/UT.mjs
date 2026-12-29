import { createCheckOfTheJudge } from "../../../scripts/review/findings/checks/JudgeCheck.mjs";

export const UT = {
  failure: "Unit Test Needed",
  question: "Is there a rule with so many cases that only a unit test covers them well?",
  questionSource: "the review's own",
  search: null,
  decideByModel: null,
  checks: {
    ...createCheckOfTheJudge({
      marker: "UT",
      judgeType: "judge-correctness-test-plan",
      checkId: "CD5",
      guide: "For each rule with many cases, ask whether the tests through the entry reach each case.",
    }),
  },
};
