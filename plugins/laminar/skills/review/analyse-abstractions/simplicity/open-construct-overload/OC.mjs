import { createCheckOfTheJudge } from "../../../scripts/review/findings/checks/JudgeCheck.mjs";

export const OC = {
  failure: "Open Construct Overload",
  question: "Is a reader holding too many open constructs to read this line?",
  questionSource: "the review's own",
  search: null,
  decideByModel: null,
  checks: {
    ...createCheckOfTheJudge({
      marker: "OC",
      judgeType: "judge-simplicity-method",
      checkId: "S6",
      guide: "At the deepest line of a method, count what is still open around it, and ask whether a reader must hold all of it.",
    }),
  },
};
