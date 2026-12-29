import { createCheckOfTheJudge } from "../../../scripts/review/findings/checks/JudgeCheck.mjs";

export const EC = {
  failure: "Remove Edge Cases",
  question: "Could a normal result take away the case that each caller must handle?",
  questionSource: "the review's own",
  search: null,
  decideByModel: null,
  checks: {
    ...createCheckOfTheJudge({
      marker: "EC",
      judgeType: "judge-correctness-prevention",
      checkId: "CP4",
      guide: "For each error or special value that callers must handle, ask whether a normal result would say the same.",
    }),
  },
};
