import { createCheckOfTheJudge } from "../../../scripts/review/findings/checks/JudgeCheck.mjs";

export const RT = {
  failure: "Unit Test to Remove",
  question: "Does another test already check what this unit test checks?",
  questionSource: "the review's own",
  search: null,
  decideByModel: null,
  checks: {
    ...createCheckOfTheJudge({
      marker: "RT",
      judgeType: "judge-correctness-test-plan",
      checkId: "CD6",
      guide: "For each unit test, ask what it would find that a test through the entry does not find.",
    }),
  },
};
