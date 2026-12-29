import { createCheckOfTheJudge } from "../../../scripts/review/findings/checks/JudgeCheck.mjs";

export const IS = {
  failure: "Exclude Illegal States",
  question: "Can a caller store a value or a combination of values that the domain forbids?",
  questionSource: "the review's own",
  search: null,
  decideByModel: null,
  checks: {
    ...createCheckOfTheJudge({
      marker: "IS",
      judgeType: "judge-correctness-prevention",
      checkId: "CP1",
      guide: "For each field and each combination of fields that a type holds, ask whether the domain forbids a value that the type still accepts.",
    }),
    ...createCheckOfTheJudge({
      marker: "IS",
      judgeType: "judge-design-entry-boundary",
      checkId: "CP1",
      guide: "For each value that another application reads from this entry, ask whether that application compares free text with the values that this one knows.",
    }),
  },
};
