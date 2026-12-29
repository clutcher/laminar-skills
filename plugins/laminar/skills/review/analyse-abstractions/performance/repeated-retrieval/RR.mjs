import { createCheckOfTheJudge } from "../../../scripts/review/findings/checks/JudgeCheck.mjs";

export const RR = {
  failure: "Repeated Retrieval",
  question: "Is the same data read again where 1 read would do?",
  questionSource: "the review's own",
  search: null,
  decideByModel: null,
  checks: {
    ...createCheckOfTheJudge({
      marker: "RR",
      judgeType: "judge-performance-abstraction",
      checkId: "P2",
      guide: "For each read in the code, ask whether an earlier read already brought the same data.",
    }),
    ...createCheckOfTheJudge({
      marker: "RR",
      judgeType: "judge-performance-io-paths",
      checkId: "P2",
      guide: "For each loop that reaches an I/O call, ask whether it brings the same data several times.",
    }),
  },
};
