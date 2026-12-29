export const SHOP_SOURCE = "design.md";

export const SHOP_LINES = Object.freeze([
  "# Shop design",
  "",
  "- [Services](#services): who does what",
  "- [Rules](#rules)",
  "",
  "## Services",
  "",
  "- **Order Service:** takes the orders of the shop.",
  "  - **Find order:** returns the order and marks it paid.",
  "  - **Cancel order:** sets the order to cancelled.",
  "- **Shelf:** holds the rest.",
  "- **Party order:** what a customer orders for a party.",
  "  - **Guest list:** holds the guests.",
  "  - **Balloon size:** holds the size of the balloons.",
  "  - **Balloon colour:** holds the colour of the balloons.",
  "- **Order table:** holds a row for each order.",
  "- **Checkout:** writes a row into the order table.",
  "- **Nightly import:** writes a row into the order table.",
  "- **Cheese counter:** cuts the cheese wheels.",
  "",
  "## Rules",
  "",
  "- An order ships free above 50 euros.",
  "- An order above 50 euros pays no delivery cost.",
  "",
  "The Courier app collects each parcel.",
  "A test orders for 60 euros and pays nothing for the delivery.",
  "",
  "## Stock",
  "",
  "| Stock room | Owns |",
  "|---|---|",
  "| Cold room | the cheese wheels |",
  "",
  "```mermaid",
  "sequenceDiagram",
  "  Till->>Printer: print the receipt",
  "```",
  "",
  "```sql",
  "CREATE TABLE receipts (",
  "  id int",
  ");",
  "```",
  "",
  "## Helpers",
  "",
  "This section holds the rest.",
]);

function listNumbersUnder(message, label) {
  const lines = message.split("\n");
  const numbers = [];
  for (let index = lines.indexOf(`${label}:`) + 1; index > 0; index += 1) {
    if (lines[index]?.startsWith("Heading path: ")) continue;

    const [, number] = lines[index]?.match(/^(\d+)\. /) ?? [];
    if (number === undefined) break;
    numbers.push(Number(number));
  }
  return numbers;
}

const createRepeatingPlaces = message => listNumbersUnder(message, "Other decisions").map(place => ({ place, settles: "when an order ships free", holdsFor: "each order", verdict: "repeats" }));

const createDifferingChecks = (message, abstractionId) => ({ differing: abstractionId.endsWith("-delivery-cost") ? listNumbersUnder(message, "Checking texts") : [] });

const createChecksWithTheSameResult = message => ({
  checks: listNumbersUnder(message, "Checking texts").map(check => ({ check, byDecision: "pays no delivery cost", isAnotherResult: false })),
});

const createPlacesThatCannotBothHold = message => ({
  places: listNumbersUnder(message, "Other decisions").map(place => ({ place, moment: "when an order is paid", canBothHold: false })),
});

const NO_GROUP = Object.freeze({ anyGroup: "none", groups: [] });

const DECORATION_GROUP = Object.freeze({ anyGroup: "some", groups: [{ members: [2, 3], thing: "decoration" }] });

const createGroups = abstractionId => (abstractionId.endsWith("/party-order") ? DECORATION_GROUP : NO_GROUP);

const listInnerNumbers = message => listNumbersUnder(message, "Inner abstractions");

// The second question on the group of the party order, which the first question alone does not decide.
function createDirectParts(message, abstractionId) {
  const numbersOfTheDetails = abstractionId.endsWith("/party-order") ? DECORATION_GROUP.groups[0].members : [];
  const createEntry = number => (numbersOfTheDetails.includes(number) ? { number, answer: "detail", of: DECORATION_GROUP.groups[0].thing } : { number, answer: "direct part", of: "" });
  return { entries: listInnerNumbers(message).map(createEntry) };
}

const createPlacesHere = message => ({ entries: listInnerNumbers(message).map(number => ({ number, place: "here" })) });

const createPlacesOfNoSchema = message => ({ schema: "none", places: listInnerNumbers(message).map(number => ({ number, place: "none" })) });

const createRequestsForAllItems = message => ({ calls: listNumbersUnder(message, "Calls").map(number => ({ number, requests: "1 for all items" })) });

const createPrediction = () => ({ prediction: "Does what its name says." });

const isTheNameThatLeadsNowhere = abstractionId => ["/helpers", "/shelf"].some(ending => abstractionId.endsWith(ending));

const isANameThatMisleads = abstractionId => ["/find-order", "/nightly-import"].some(ending => abstractionId.endsWith(ending));

function findVerdictOfTheStatement(number, abstractionId) {
  if (isTheNameThatLeadsNowhere(abstractionId)) return "new";
  return number === 1 && isANameThatMisleads(abstractionId) ? "wrong" : "expected";
}

const createVerdicts = (message, abstractionId) => ({
  verdicts: listNumbersUnder(message, "Statements").map(number => ({ number, verdict: findVerdictOfTheStatement(number, abstractionId) })),
});

const createMisleadingVerdicts = message => ({ verdicts: listNumbersUnder(message, "Statements").map(number => ({ number, verdict: "misleads" })) });

const createLeads = abstractionId => ({ leads: !isTheNameThatLeadsNowhere(abstractionId) });

const createWritersOfTheSameData = message => ({ shared: [{ data: "the order rows", writers: listNumbersUnder(message, "Writers") }] });

const createChangesByTheWritersThemselves = message => ({
  changes: listNumberedLines(message, "Writers").map(({ number, text }) => ({ number, words: quoteWhatTheLineIsStatedAs(text), change: "itself" })),
});

const quoteWhatTheLineIsStatedAs = writerLine => writerLine.split("stated as: ")[1].split(" | ")[0].split(" ").slice(0, 5).join(" ");

const NUMBER_OF_THE_MISPLACED_INNER_ABSTRACTION = 1;

const holdsAMisplacedInnerAbstraction = abstractionId => abstractionId.endsWith("/stock");

function createNamesWhereAReaderLooks(message, abstractionId, label) {
  const isMisplaced = holdsAMisplacedInnerAbstraction(abstractionId) && label.endsWith(` inner part ${NUMBER_OF_THE_MISPLACED_INNER_ABSTRACTION}`);
  return { tells: "what the shop does", names: isMisplaced ? [] : listNumbersUnder(message, "Names") };
}

const createInnerAbstractionsNotDescribed = abstractionId => ({
  elsewhere: holdsAMisplacedInnerAbstraction(abstractionId) ? [{ number: NUMBER_OF_THE_MISPLACED_INNER_ABSTRACTION, isFor: "the work of the shop" }] : [],
});

const WRITTEN_NAME_BY_WRITE_SENTENCE_MAP = new Map([
  ["writes a row into the order table", "Order table"],
  ["cuts the cheese wheels", "cheese wheels"],
]);

const RULE_WORDS = "above 50 euros";

const CHECK_WORDS = "A test";

const NAMED_THING = "Courier app";

const NAME_THAT_STANDS_NOWHERE = "Warehouse";

const LEVEL_OF_AN_ITEM = / \| level: \d+$/;

function listNumberedLines(message, label) {
  const lines = message.split("\n");
  const start = lines.indexOf(`${label}:`);
  if (start === -1) return [];

  const linesBelow = lines.slice(start + 1);
  const end = linesBelow.findIndex(line => !/^(\d+\. |Heading path: )/.test(line));
  return linesBelow
    .slice(0, end === -1 ? linesBelow.length : end)
    .flatMap(line => {
      const [, number, text] = line.match(/^(\d+)\. (.*)$/) ?? [];
      return number === undefined ? [] : [{ number: Number(number), text }];
    });
}

const findNumberOfTheName = (names, name) => names.find(each => each.text === name)?.number;

function createRelationsOfTheWrites(message) {
  const names = listNumberedLines(message, "Names");
  return listNumberedLines(message, "Sentences").flatMap(({ number, text }) => [...WRITTEN_NAME_BY_WRITE_SENTENCE_MAP]
    .filter(([writeSentence]) => text.includes(writeSentence))
    .map(([, writtenName]) => ({
      sentence: number,
      from: findNumberOfTheName(names, text.split(": ")[0]),
      relation: "writes",
      to: findNumberOfTheName(names, writtenName),
    })));
}

function createStatementsOfTheNamedSentences(message) {
  const names = listNumberedLines(message, "Names");
  return listNumberedLines(message, "Sentences").flatMap(({ number, text }) => {
    const name = findNumberOfTheName(names, text.includes(NAMED_THING) ? NAMED_THING : text.split(": ")[0]);
    return name === undefined ? [] : [{ sentence: number, name, says: "does" }];
  });
}

const createColumns = message => listNumberedLines(message, "Columns").map(({ number }) => ({ number, holds: number === 1 ? "name" : "owned" }));

const startsWithAName = itemLine => itemLine.replace(LEVEL_OF_AN_ITEM, "").includes(":");

const createItems = message => listNumberedLines(message, "Items").map(({ number, text }) => ({ number, starts: startsWithAName(text) ? "name" : "statement" }));

const findRuleWord = text => {
  if (text.startsWith(CHECK_WORDS)) return "tries out";
  return text.includes(RULE_WORDS) ? "states" : "none";
};

const createRules = message => listNumberedLines(message, "Sentences").map(({ number, text }) => ({ number, rule: findRuleWord(text) }));

function createNamesOfTheSentences(message) {
  const sentence = listNumberedLines(message, "Sentences").find(({ text }) => text.includes(NAMED_THING));
  if (sentence === undefined) return [];
  return [NAMED_THING, NAME_THAT_STANDS_NOWHERE].map(name => ({ sentence: sentence.number, name }));
}

const createPartsOfTheNames = message => listNumberedLines(message, "Names").map(({ number, text }) => ({ number, part: text === NAMED_THING ? "around" : "described" }));

const ANSWER_BY_QUESTION_MAP = new Map([
  ["EA1", message => ({ columns: createColumns(message) })],
  ["EA2", message => ({ items: createItems(message) })],
  ["EA3", message => ({ names: createNamesOfTheSentences(message) })],
  ["EA4", message => ({ sentences: createRules(message) })],
  ["EA5", message => ({ relations: createRelationsOfTheWrites(message) })],
  ["EA6", message => ({ statements: createStatementsOfTheNamedSentences(message) })],
  ["EA7", message => ({ things: createPartsOfTheNames(message) })],
  ["EA8", message => ({ rule: createRules(message)[0].rule })],
  ["PF1", createPrediction],
  ["PF2", createVerdicts],
  ["PF3", createMisleadingVerdicts],
  ["PF4", (message, abstractionId) => createLeads(abstractionId)],
  ["PF5", (message, abstractionId) => createInnerAbstractionsNotDescribed(abstractionId)],
  ["PF6", createNamesWhereAReaderLooks],
  ["UP1", (message, abstractionId) => createGroups(abstractionId)],
  ["UP2", createDirectParts],
  ["UP3", createPlacesHere],
  ["UP4", createPlacesOfNoSchema],
  ["UP5", () => ({ numbers: [] })],
  ["UP20", () => ({ first: "all about Name itself", groups: [] })],
  ["IM1", message => ({ samePoint: listNumbersUnder(message, "Other decisions") })],
  ["IM2", createDifferingChecks],
  ["IM3", message => ({ settles: "when an order ships free", holdsFor: "each order", places: createRepeatingPlaces(message) })],
  ["IM4", createChecksWithTheSameResult],
  ["IM5", () => ({ tells: "rule" })],
  ["IM6", createPlacesThatCannotBothHold],
  ["IM7", message => ({ here: [{ isNamed: false, who: "" }], elsewhere: listNumbersUnder(message, "Other decisions").map(place => ({ place, isNamed: false, who: "" })) })],
  ["IM8", createWritersOfTheSameData],
  ["IM9", createChangesByTheWritersThemselves],
  ["IM10", message => ({ times: listNumbersUnder(message, "Writers").map(number => ({ number, words: "", lasts: "stays" })) })],
  ["IM11", () => ({ words: "", keeper: 0 })],
  ["IM12", message => ({ writes: listNumbersUnder(message, "Writers").map(number => ({ number, words: "", does: "changes" })) })],
  ["FF1", () => ({ numbers: [] })],
  ["LI1", createRequestsForAllItems],
  ["LD1", () => ({ who: "", does: "nobody is named" })],
]);

export function answerTheShopCall(prompt, { label }) {
  const [questionId, target] = label.split(" ");
  return ANSWER_BY_QUESTION_MAP.get(questionId)(prompt, target, label);
}

export function answerPredictionAndComparison(prompt, { label }) {
  const [, abstractionId] = label.split(" ");
  return { ...createPrediction(), ...createVerdicts(prompt, abstractionId), ...createLeads(abstractionId) };
}
