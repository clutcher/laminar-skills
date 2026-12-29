import { PF as SHIPPED } from "../../../../../../../plugins/laminar/skills/review/analyse-abstractions/simplicity/prediction-failure/PF.mjs";

const SHIPPED_CHECK = SHIPPED.checks.misleadingName;

export const PF = {
  ...SHIPPED,
  checks: {
    misleadingName: {
      ...SHIPPED_CHECK,
      steps: {
        both: {
          ask: "PF1-prediction-and-comparison",
          sees: ["sourceWord", "name", "enclosing.name", "statements"],
          answer: { ...SHIPPED_CHECK.steps.whatTheNamePredicts.answer, ...SHIPPED_CHECK.steps.whatEachStatementDoes.answer, ...SHIPPED_CHECK.steps.whetherTheNameLeadsToIt.answer },
        },
      },
      decide: ({ both }, abstraction) => SHIPPED_CHECK.decide({
        whatTheNamePredicts: both,
        whetherTheNameMisleads: { verdicts: both.verdicts.map(nameTheWrongStatementsMisleading) },
        whetherTheNameLeadsToIt: SHIPPED_CHECK.steps.whetherTheNameLeadsToIt.when({ whatEachStatementDoes: both }, abstraction) ? both : undefined,
      }, abstraction),
    },
  },
};

function nameTheWrongStatementsMisleading({ number, verdict }) {
  return { number, verdict: verdict === "wrong" ? "misleads" : "fits" };
}
