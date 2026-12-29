import { createCheckOfTheJudge } from "../../../scripts/review/findings/checks/JudgeCheck.mjs";

export const PS = {
  failure: "Protect the State",
  question: "Can other code change the state past the rule that guards it?",
  questionSource: "the review's own",
  search: null,
  decideByModel: null,
  checks: {
    ...createCheckOfTheJudge({
      marker: "PS",
      judgeType: "judge-correctness-prevention",
      checkId: "CP3",
      guide: "For each state that is kept beyond a call, ask who writes it and whether each writer passes the rule that keeps it right.",
    }),
  },
};
