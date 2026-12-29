import { createCheckOfTheJudge } from "../../../scripts/review/findings/checks/JudgeCheck.mjs";

export const SP = {
  failure: "Scoped Parameters",
  question: "Do the parameters match what the name of the operation describes?",
  questionSource: "the review's own",
  search: null,
  decideByModel: null,
  checks: {
    ...createCheckOfTheJudge({
      marker: "SP",
      judgeType: "judge-design-scoped-parameters",
      checkId: "D2",
      guide: "For each member that an operation never reads, ask whether it belongs to another concept than the one that the operation names.",
    }),
  },
};
