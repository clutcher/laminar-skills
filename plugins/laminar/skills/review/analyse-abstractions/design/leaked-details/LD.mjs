import { createCheckOfTheJudge } from "../../../scripts/review/findings/checks/JudgeCheck.mjs";

const LEADING_ARTICLE = /^(?:an?|the)\s+/i;

const SCREEN = "a screen";

const PART_THAT_PASSES_DATA_ON = "a part that passes data on";

const PARTS_THAT_HOLD_NO_BUSINESS_RULE = Object.freeze([SCREEN, PART_THAT_PASSES_DATA_ON]);

const BUSINESS_RULE = "a business rule";

const WHETHER_AN_ACT_IS_OFFERED = "whether an act is offered";

const WORKS_IT_OUT = "works it out";

const ONLY_USES_IT = "only uses it";

const NOBODY_IS_NAMED = "nobody is named";

const UNDER_A_CONDITION = "under a condition";

export const LD = {
  failure: "Leaked Details",
  question: "Does a screen, or a part that only passes data on, decide a business rule?",
  questionSource: "the review's own",
  report: {
    position: 5,
    title: "Rules decided in the wrong part",
    explanation: "A reader looks for the rule in the part that holds the business rules, and does not find it there.",
    keepsItsOwnEntry: true,
  },
  checks: {
    ruleInTheWrongPart: {
      guide: "Give each business rule to a part that holds business rules, and let a screen or a part that passes data on only ask for the answer.",
      guideSource: "the review's own",
      needs: { decision: 1 },
      wholeOnly: true,
      joinsTheEntryOf: ["IM/decisionInSeveralPlaces"],
      steps: {
        whoWorksOutTheAnswer: {
          ask: "LD1-who-works-out-the-answer",
          when: (answers, { decider }) => decider === undefined,
          sees: ["headingPath", "path", "decision"],
          answer: { who: { type: "text", words: 6 }, does: { type: "oneOf", values: [WORKS_IT_OUT, ONLY_USES_IT, NOBODY_IS_NAMED] } },
        },
        whatTheDeciderIs: {
          ask: "LD2-what-the-decider-is",
          elseFromAnAnswer: { decider: "answers.whoWorksOutTheAnswer.who" },
          when: (answers, fields) => findDeciderName(answers, fields) !== undefined,
          sees: ["decider", "pathOfTheDecider", "textsOfTheDecider"],
          answer: { is: { type: "oneOf", values: [SCREEN, PART_THAT_PASSES_DATA_ON, "a part that holds business rules", "a person", "not said"] } },
        },
        whatTheDecisionSettles: {
          ask: "LD3-what-the-decision-settles",
          after: ["whatTheDeciderIs"],
          when: ({ whatTheDeciderIs }) => holdsNoBusinessRule(whatTheDeciderIs),
          sees: ["headingPath", "path", "decision"],
          answer: { settles: { type: "oneOf", values: ["whether an entered value is allowed", "who somebody is", WHETHER_AN_ACT_IS_OFFERED, "how something looks", "how the work runs", BUSINESS_RULE] } },
        },
        howTheActIsOffered: {
          ask: "LD4-how-the-act-is-offered",
          after: ["whoWorksOutTheAnswer"],
          when: ({ whoWorksOutTheAnswer }, { sentenceAfterTheDecision }) => sentenceAfterTheDecision !== undefined && namesNobodyWhoWorksItOut(whoWorksOutTheAnswer),
          sees: ["decision", "sentenceAfterTheDecision"],
          answer: { offered: { type: "oneOf", values: [UNDER_A_CONDITION, "by role alone", "no way is named"] } },
        },
      },
      decide: (answers, fields) => findRuleInTheWrongPart(answers, fields) ?? findOfferWithNoDecider(answers, fields),
    },
    ...createCheckOfTheJudge({
      marker: "LD",
      judgeType: "judge-design-leaked-details",
      checkId: "D3",
      guide: "Ask whether an operation of the domain is named for a business capability or for a detail of its caller.",
    }),
    ...createCheckOfTheJudge({
      marker: "LD",
      judgeType: "judge-design-entry-boundary",
      checkId: "D3",
      guide: "For each value that another application reads from this entry, ask whether that application decides a business rule on it.",
    }),
  },
  search: null,
  decideByModel: null,
};

function findDeciderName({ whoWorksOutTheAnswer }, { decider }) {
  if (decider !== undefined) return decider;
  if (whoWorksOutTheAnswer === undefined || whoWorksOutTheAnswer.does === NOBODY_IS_NAMED) return undefined;

  const name = whoWorksOutTheAnswer.who.trim().replace(LEADING_ARTICLE, "");
  return name === "" ? undefined : name;
}

const holdsNoBusinessRule = whatTheDeciderIs => PARTS_THAT_HOLD_NO_BUSINESS_RULE.includes(whatTheDeciderIs?.is);

const namesNobodyWhoWorksItOut = whoWorksOutTheAnswer => whoWorksOutTheAnswer !== undefined && whoWorksOutTheAnswer.does !== WORKS_IT_OUT;

const doesTheDeciderWorkOutABusinessRule = (whoWorksOutTheAnswer, settles) => settles === BUSINESS_RULE && whoWorksOutTheAnswer?.does !== ONLY_USES_IT;

function findRuleInTheWrongPart(answers, fields) {
  const { whoWorksOutTheAnswer, whatTheDeciderIs, whatTheDecisionSettles } = answers;
  const deciderName = findDeciderName(answers, fields);
  if (deciderName === undefined || !holdsNoBusinessRule(whatTheDeciderIs)) return undefined;

  const settles = whatTheDecisionSettles?.settles;
  const decision = removeEndMarks(fields.decision);
  const cites = { decision: [1] };
  if (doesTheDeciderWorkOutABusinessRule(whoWorksOutTheAnswer, settles)) return { why: `${deciderName} decides "${decision}", and it is ${whatTheDeciderIs.is}.`, cites };
  if (settles !== WHETHER_AN_ACT_IS_OFFERED) return undefined;
  return { consider: `Which part works out the condition by which ${deciderName} offers the act: "${decision}"?`, cites };
}

function findOfferWithNoDecider({ howTheActIsOffered }, { decision, sentenceAfterTheDecision }) {
  if (howTheActIsOffered?.offered !== UNDER_A_CONDITION) return undefined;
  return { consider: `Which part works out the condition by which the act is offered: "${removeEndMarks(decision)}. ${removeEndMarks(sentenceAfterTheDecision)}"?`, cites: { decision: [1] } };
}

const removeEndMarks = text => text.trim().replace(/[.!?]+$/, "");
