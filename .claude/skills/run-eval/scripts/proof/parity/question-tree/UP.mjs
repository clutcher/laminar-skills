const YES_OR_NO = { holds: { type: "yesOrNo" } };

// A tree with each form that the engine knows: a chain, 2 branches by when, a join of either branch, a step asked with no earlier answer, a field from an answer, and a join behind a join.
export const UP = {
  failure: "Unnamed Part Failure",
  question: "Does each operation belong to what the name describes?",
  checks: {
    tree: {
      guide: "Any operation that is not a part of what the name describes is a detail to extract.",
      guideSource: "book",
      needs: { name: 1 },
      steps: {
        root: { ask: "UP1-root", sees: ["name"], answer: { left: { type: "yesOrNo" }, right: { type: "yesOrNo" } } },
        left: { ask: "UP2-left", sees: ["name"], answer: YES_OR_NO, after: ["root"], when: ({ root }) => root.left },
        right: { ask: "UP3-right", sees: ["name"], answer: YES_OR_NO, after: ["root"], when: ({ root }) => root.right },
        join: { ask: "UP4-join", sees: ["name"], answer: YES_OR_NO, afterAnyOf: ["left", "right"] },
        alone: { ask: "UP5-alone", sees: ["name"], answer: YES_OR_NO, after: ["root"], asksWithoutAnAnswerBefore: true, when: () => true },
        upper: { ask: "UP6-upper", sees: ["name"], answer: YES_OR_NO, after: ["join"], when: ({ join }) => join.holds },
        lower: { ask: "UP7-lower", sees: ["name"], answer: YES_OR_NO, after: ["join"], when: ({ join }) => !join.holds },
        joinAgain: { ask: "UP8-join-again", sees: ["name"], answer: YES_OR_NO, afterAnyOf: ["upper", "lower"] },
      },
      decide: ({ joinAgain }) => (joinAgain?.holds ? { why: "The last step of the tree holds.", cites: { name: true } } : undefined),
    },
  },
  search: null,
  decideByModel: null,
};
