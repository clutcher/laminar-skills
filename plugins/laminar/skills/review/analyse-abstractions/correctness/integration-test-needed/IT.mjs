import { createCheckOfTheJudge } from "../../../scripts/review/findings/checks/JudgeCheck.mjs";
import { createCheckOfTheScript } from "../../../scripts/review/findings/checks/ScriptCheck.mjs";

export const IT = {
  failure: "Integration Test Needed",
  question: "Does a test run the changed path through its entry with the real collaborators?",
  questionSource: "the review's own",
  search: null,
  decideByModel: null,
  checks: {
    ...createCheckOfTheJudge({
      marker: "IT",
      judgeType: "judge-correctness-test-plan",
      checkId: "CD4",
      guide: "For each path that the change created or altered, ask which test enters where a user or another system enters.",
    }),
    ...createCheckOfTheScript({ name: "applicationRoot", checkId: "CD4", guide: "Start the tests of every application with integration tests, so an application needs a test runner." }),
  },
};
