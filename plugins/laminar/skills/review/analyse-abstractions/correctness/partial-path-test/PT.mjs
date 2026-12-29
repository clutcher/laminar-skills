import { createCheckOfTheJudge } from "../../../scripts/review/findings/checks/JudgeCheck.mjs";

export const PT = {
  failure: "Partial Path Test",
  question: "Does a test skip a part of the path that it claims to cover?",
  questionSource: "the review's own",
  search: null,
  decideByModel: null,
  checks: {
    ...createCheckOfTheJudge({
      marker: "PT",
      judgeType: "judge-correctness-test-plan",
      checkId: "CD7",
      guide: "For each test of a path, ask where it enters, where it stops and which step between them is not the real one.",
    }),
  },
};
