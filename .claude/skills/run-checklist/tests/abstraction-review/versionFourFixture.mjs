const createPlace = (source, fromLine) => ({ source, heading: "Feeding", fromLine, toLine: fromLine });

const createOldAbstraction = (id, tree, type, name, place, links = {}) => ({ id, tree, type, name, namePlace: place, innerAbstractionIds: [], limits: [], partial: false, places: [place], ...links });

const createOldRelation = (relation, fromId, toId, text, place) => ({ relation, fromId, toId, place, text, evidence: "stated" });

const createOldFile = (sources, abstractions, relations, lists = {}) => ({
  version: 4,
  sourceRoot: ".",
  sources: sources.map(source => ({ path: source, lineCount: 20 })),
  abstractions,
  relations,
  checkingTexts: [],
  possiblePairs: [],
  ...lists,
});

const createRuleCell = () => ({
  text: "2 meals",
  place: createPlace("kennel.md", 10),
  columnName: "Meals",
  textWithTheHeaders: "Dog: old | Meals: 2 meals",
  saysNothingOfTheName: true,
});

export const documentRunOfVersion4 = createOldFile(
  ["kennel.md"],
  [
    createOldAbstraction("document:/", "document", "generic-abstraction", "Kennel", createPlace("kennel.md", 1), {
      mustBeOpened: true,
      namesTheSubject: true,
      listedByATemplate: true,
      ownText: [createRuleCell(), { text: "The kennel opens at 8.", place: createPlace("kennel.md", 2) }],
      innerParts: [
        { text: "| child | 4 |", name: "child", cells: [{ columnName: "Ticket", text: "child" }, { text: "4" }], place: createPlace("kennel.md", 11) },
        { text: "The feeder stands by the door.", place: createPlace("kennel.md", 12) },
      ],
    }),
    createOldAbstraction("design:/feeder", "design", "generic-abstraction", "Feeder", createPlace("kennel.md", 3), {
      mentionedInPassing: true,
      namedByAStandard: true,
      change: "modified",
      changeText: { text: "changes", place: createPlace("kennel.md", 6) },
      furtherChangeTexts: [{ text: "grows", place: createPlace("kennel.md", 7) }],
      partial: true,
      limits: [{ text: "Bowl", place: createPlace("kennel.md", 8), isTheTypeOfAField: true }, { text: "1 bowl", place: createPlace("kennel.md", 9) }],
    }),
    createOldAbstraction("design:/bowl", "design", "generic-abstraction", "Bowl", createPlace("kennel.md", 4), { notListedAsAPart: true, givenAsContext: true, change: "removed" }),
  ],
  [createOldRelation("writes", "design:/feeder", "design:/bowl", "The feeder fills the bowl.", createPlace("kennel.md", 5))],
  { checkingTexts: [createRuleCell()], possiblePairs: [{ ids: ["design:/feeder", "design:/bowl"], reason: "1 name has 1 more word at its end" }] },
);

export const documentRunWithASentAnswerOfVersion4 = {
  ...documentRunOfVersion4,
  returnMessages: [{ fromId: "design:/bowl", toId: "design:/feeder", place: createPlace("kennel.md", 5), text: "full" }],
};

const CODE_SOURCE = "src/Feeder.java";

export const codeRunOfVersion4 = createOldFile(
  [CODE_SOURCE, "folders.txt"],
  [
    createOldAbstraction("design:/src", "design", "module-scale", "src", createPlace(CODE_SOURCE, 1), { innerAbstractionIds: ["design:/src/feeder"] }),
    createOldAbstraction("design:/src/feeder", "design", "class-scale", "Feeder", createPlace(CODE_SOURCE, 2), { enclosingAbstractionId: "design:/src", innerAbstractionIds: ["design:/src/feeder/feed"] }),
    createOldAbstraction("design:/src/feeder/feed", "design", "method-scale", "feed", createPlace(CODE_SOURCE, 3), { enclosingAbstractionId: "design:/src/feeder", innerAbstractionIds: ["design:/src/feeder/feed/fill"] }),
    createOldAbstraction("design:/src/feeder/feed/fill", "design", "generic-abstraction", "fill", createPlace(CODE_SOURCE, 4), { enclosingAbstractionId: "design:/src/feeder/feed" }),
  ],
  [createOldRelation("depends", "design:/src/feeder/feed", "design:/src/feeder", "fill(bowl);", createPlace(CODE_SOURCE, 4))],
);
