import { createCheckOfTheJudge } from "../../../scripts/review/findings/checks/JudgeCheck.mjs";

export const TB = {
  failure: "Test Behavior",
  question: "Would the test still pass after a change of the internals that keeps the behavior?",
  questionSource: "the review's own",
  search: null,
  decideByModel: null,
  checks: {
    ...createCheckOfTheJudge({
      marker: "TB",
      judgeType: "judge-correctness-simplicity-test-method",
      checkId: "CD2",
      guide: "For each assertion of a test, ask whether it checks an outcome that a caller sees or a step that the code takes.",
    }),
  },
};
