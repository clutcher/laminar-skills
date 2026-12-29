import { createCheckOfTheJudge } from "../../../scripts/review/findings/checks/JudgeCheck.mjs";

export const CF = {
  failure: "Compression Failure",
  question: "Do the lines share a known shape or a purpose that a reader can take as 1 step?",
  questionSource: "the review's own",
  search: null,
  decideByModel: null,
  checks: {
    ...createCheckOfTheJudge({
      marker: "CF",
      judgeType: "judge-correctness-simplicity-test-method",
      checkId: "S4",
      guide: "Read the body of a test in its phases, and ask whether each phase can be read as 1 step.",
    }),
  },
};
