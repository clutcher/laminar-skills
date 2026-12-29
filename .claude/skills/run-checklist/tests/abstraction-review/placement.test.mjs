import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createAbstractionsFile, createPlace, createStatedText, withTheEnrichments } from "./abstractionsFixture.mjs";
import { NO_NARROWINGS, createService } from "./matchFixture.mjs";
import { ASK_SCRIPTS_FOLDER, createAnswerBook, readShippedChecks } from "./planFixture.mjs";
import { RESULTS_FOLDER } from "./resultsFixture.mjs";
import { createPiecesOfTheInternals } from "../../../../../plugins/laminar/skills/review/scripts/enrichments/declarations/PiecesOfTheInternals.mjs";

const { NotCheckedCause, createCallsOfTheStage, listStepsOfThePair, matchChecksToAbstractions } = await import("./handBuiltFilesFixture.mjs");
const { decideResults } = await import(path.join(RESULTS_FOLDER, "CheckResults.mjs"));

const SHIPPED_CHECKS = await readShippedChecks();

const MISLEADING_NAME = SHIPPED_CHECKS.find(check => check.id === "PF/misleadingName");

const MISPLACED_INNER_PART = SHIPPED_CHECKS.find(check => check.id === "PF/misplacedInnerPart");

const MUSEUM_ID = "code:/museum";

const TICKETS_ID = "code:/museum/tickets";

const GUIDES_ID = "code:/museum/guides";

const SHOP_ID = "code:/museum/shop";

const NUMBER_OF_THE_TICKETS = 1;

const NUMBER_OF_THE_GUIDES = 2;

const PF5_AND_PF6_STAGES = Object.freeze([1, 2]);

const createFolder = (id, name, line, overrides) => ({ ...createService(id, name, line), enclosingAbstractionId: MUSEUM_ID, ...overrides });

const createFile = (enclosingAbstractionId, name, line, description) => ({
  ...createService(`${enclosingAbstractionId}/${name.toLowerCase()}`, name, line),
  enclosingAbstractionId,
  visiblePart: createStatedText(description, createPlace(line)),
});

const createMuseum = () => {
  const priceList = createFile(TICKETS_ID, "PriceList", 3, "gives the price of a ticket");
  const guideRota = createFile(TICKETS_ID, "GuideRota", 4, "says which guide works on a day");
  const tourPlan = createFile(GUIDES_ID, "TourPlan", 6, "lists the tours of a guide");
  return [
    { ...createService(MUSEUM_ID, "museum", 1), innerAbstractionIds: [TICKETS_ID, GUIDES_ID, SHOP_ID] },
    createFolder(TICKETS_ID, "tickets", 2, { innerAbstractionIds: [priceList.id, guideRota.id] }),
    createFolder(GUIDES_ID, "guides", 5, { innerAbstractionIds: [tourPlan.id] }),
    createFolder(SHOP_ID, "shop", 7),
    priceList,
    guideRota,
    tourPlan,
  ];
};

const matchTheMuseum = (abstractions = createMuseum()) => matchChecksToAbstractions(createAbstractionsFile(abstractions), [MISPLACED_INNER_PART], NO_NARROWINGS);

const createAnswer = ({ namesOfTheRota, numbersNotDescribed }) => call => {
  if (call.label.startsWith("PF5 ")) return { elsewhere: numbersNotDescribed.map(number => ({ number, isFor: "the work of a guide" })) };
  return { tells: "what it gives", names: call.label.endsWith("inner part 2") ? namesOfTheRota : [NUMBER_OF_THE_TICKETS] };
};

const answerTheMuseum = (pairs, book, answers) => {
  for (const stage of PF5_AND_PF6_STAGES) {
    book.answerTheCalls(createCallsOfTheStage(pairs, book.findAnswerByHash, stage), createAnswer(answers));
  }
};

const createSecondStageCalls = numbersNotDescribed => {
  const { pairs } = matchTheMuseum();
  const book = createAnswerBook();
  book.answerTheCalls(createCallsOfTheStage(pairs, book.findAnswerByHash, 1), createAnswer({ namesOfTheRota: [], numbersNotDescribed }));
  return createCallsOfTheStage(pairs, book.findAnswerByHash, 2);
};

const decideTheMuseum = answers => {
  const { pairs } = matchTheMuseum();
  const book = createAnswerBook();
  answerTheMuseum(pairs, book, answers);
  return decideResults(pairs, book.findAnswerByHash, createAbstractionsFile(createMuseum()))[0];
};

test("should ask only what the name does not describe in the first stage", () => {
  // given
  const { pairs } = matchTheMuseum();

  // when
  const calls = createCallsOfTheStage(pairs, () => undefined, 1);

  // then
  assert.deepEqual(calls.map(call => call.label), [`PF5 ${TICKETS_ID}`]);
});

test("should ask where a reader looks only for the inner parts that the name does not describe", () => {
  // given
  const numbersNotDescribed = [2];

  // when
  const calls = createSecondStageCalls(numbersNotDescribed);

  // then
  assert.deepEqual(calls.map(call => call.label), [`PF6 ${TICKETS_ID} inner part 2`]);
});

test("should ask nothing more and pass when the name describes each inner part", () => {
  // given
  const answers = { namesOfTheRota: [], numbersNotDescribed: [] };

  // when
  const calls = createSecondStageCalls(answers.numbersNotDescribed);
  const result = decideTheMuseum(answers);

  // then
  assert.deepEqual(calls, []);
  assert.equal(result.determineState(), "pass");
});

test("should find the answer of an inner part by its number when the numbers have gaps", () => {
  // given
  const innerParts = [1, 2, 3, 4].map(number => ({ number, name: `part ${number}`, line: "" }));
  const namesBeside = [{ number: NUMBER_OF_THE_TICKETS, name: "tickets", abstractionId: TICKETS_ID }, { number: NUMBER_OF_THE_GUIDES, name: "guides", abstractionId: GUIDES_ID }];
  const answers = {
    whatTheNameDoesNotDescribe: { elsewhere: [{ number: 2 }, { number: 4 }] },
    underWhichNamesAReaderLooks: { 2: { names: [NUMBER_OF_THE_TICKETS] }, 4: { names: [NUMBER_OF_THE_GUIDES] } },
  };

  // when
  const results = MISPLACED_INNER_PART.decide(answers, { abstractionId: TICKETS_ID, name: "tickets", namesBeside, innerParts });

  // then
  assert.deepEqual(results.map(({ cites }) => cites), [{ innerParts: [4] }]);
});

test("should keep the finding of the misleading name when the check of the inner parts has no answer", () => {
  // given
  const abstractions = createMuseum().map(abstraction => (abstraction.id === TICKETS_ID ? { ...abstraction, internals: createStatedText("sells the guided tours", createPlace(2)) } : abstraction));
  const { pairs } = matchChecksToAbstractions(createAbstractionsFile(abstractions), [MISLEADING_NAME, MISPLACED_INNER_PART], NO_NARROWINGS);
  const book = createAnswerBook();
  const createMisleadingAnswer = call => {
    if (call.label.startsWith("PF1 ")) return { prediction: "Sells tickets." };
    if (call.label.startsWith("PF2 ")) return { verdicts: call.shownFields.statements.map(({ number }) => ({ number, verdict: "wrong" })) };
    if (call.label.startsWith("PF3 ")) return { verdicts: call.shownFields.statements.map(({ number }) => ({ number, verdict: "misleads" })) };
    return undefined;
  };
  for (const stage of [1, 2, 3]) {
    const answeredCalls = createCallsOfTheStage(pairs, book.findAnswerByHash, stage).filter(call => createMisleadingAnswer(call) !== undefined);
    book.answerTheCalls(answeredCalls, createMisleadingAnswer);
  }

  // when
  const results = decideResults(pairs, book.findAnswerByHash, createAbstractionsFile(createMuseum())).filter(result => result.target.ids[0] === TICKETS_ID);

  // then
  assert.deepEqual(results.map(result => [result.checkId, result.determineState()]), [["PF/misleadingName", "fail"], ["PF/misplacedInnerPart", "not judged"]]);
});

test("should show the names beside each other and 1 inner abstraction, and never say where it stands", () => {
  // given
  const numbersNotDescribed = [1, 2];

  // when
  const [, callOfTheRota] = createSecondStageCalls(numbersNotDescribed);

  // then
  assert.equal(callOfTheRota.message, ["Source: museum", "Names:", "1. tickets", "2. guides", "Inner abstraction:", "GuideRota", "says which guide works on a day", ""].join("\n"));
});

test("should show 1 name with the inner abstractions that stand under it", () => {
  // given
  const { pairs } = matchTheMuseum();

  // when
  const callOfTheName = createCallsOfTheStage(pairs, () => undefined, 1).at(-1);

  // then
  assert.equal(callOfTheName.message, ["Source: museum", "Name: tickets", "Inner abstractions:", "1. PriceList: gives the price of a ticket", "2. GuideRota: says which guide works on a day", ""].join("\n"));
});

const matchTheMuseumWithThePieces = pieces =>
  matchChecksToAbstractions(withTheEnrichments(createAbstractionsFile(createMuseum()), createPiecesOfTheInternals(TICKETS_ID, pieces)), [MISPLACED_INNER_PART], NO_NARROWINGS);

const showTheTickets = pieces => {
  return createCallsOfTheStage(matchTheMuseumWithThePieces(pieces).pairs, () => undefined, 1)[0].message;
};

const createPart = (name, text, line, cells) => ({ name, text, ...(cells === undefined ? {} : { cells }), place: createPlace(line) });

test("should show each cell of a row with its header when the source has a header row", () => {
  // given
  const cells = [{ columnName: "Not shown here", text: "child" }, { columnName: "Where it stands", text: "**the** price list" }];

  // when
  const message = showTheTickets([createPart("child", "| child | **the** price list |", 3, cells), createPart(undefined, "A ticket is paid at the desk.", 5)]);

  // then
  assert.equal(message, ["Source: museum", "Name: tickets", "Inner abstractions:", "1. Not shown here: child | Where it stands: the price list", "2. A ticket is paid at the desk.", ""].join("\n"));
});

test("should count only the words of the cells and not the headers when a row is cut", () => {
  // given
  const createWords = count => Array.from({ length: count }, (_, index) => `w${index}`).join(" ");
  const cells = [{ columnName: "Ticket", text: "child" }, { columnName: "What the desk says of it", text: createWords(20) }, { columnName: "Note", text: createWords(9) }];

  // when
  const message = showTheTickets([createPart("child", "| child |", 3, cells), createPart(undefined, "A ticket is paid at the desk.", 5)]);

  // then
  assert.ok(message.includes(`1. Ticket: child | What the desk says of it: ${createWords(20)} | Note: ${createWords(8)} ...\n`), message);
});

test("should show a line of a folder tree by its path and its words", () => {
  // when
  const message = showTheTickets([createPart("museum/lamp.txt", "├── `lamp.txt`   says who cleans the lamp", 4), createPart("museum/guides/", "  guides/", 5)]);

  // then
  assert.equal(message, ["Source: museum", "Name: tickets", "Inner abstractions:", "1. museum/lamp.txt: says who cleans the lamp", "2. museum/guides/: ", ""].join("\n"));
});

test("should leave out a name that has fewer than 2 inner abstractions with a text", () => {
  // given
  const abstractions = createMuseum();

  // when
  const { unsent } = matchTheMuseum(abstractions);

  // then
  const unsentGuides = unsent.find(pair => pair.target.ids[0] === GUIDES_ID);
  assert.equal(unsentGuides.notCheckedReason.cause, NotCheckedCause.LESS_THAN_THE_CHECK_NEEDS);
});

test("should leave out a name that stands below the outermost names of the source", () => {
  // given
  const priceListId = `${TICKETS_ID}/pricelist`;

  // when
  const { unsent } = matchTheMuseum();

  // then
  const reasonOf = abstractionId => unsent.find(pair => pair.target.ids[0] === abstractionId).notCheckedReason.cause;
  assert.equal(reasonOf(priceListId), NotCheckedCause.NOT_AN_OUTERMOST_NAME);
  assert.equal(reasonOf(MUSEUM_ID), NotCheckedCause.NOT_AN_OUTERMOST_NAME);
});

test("should leave out the names inside a box that nothing encloses when the source has a title around its names", () => {
  // given
  const titleId = "document:/";
  const roomId = "document:/rooms";
  const boxId = "design:/tower";
  const lampId = "design:/tower/lamp";
  const abstractions = [
    { ...createService(titleId, "Lighthouse museum", 1), naming: { namesTheSubject: true } },
    { ...createService(roomId, "Rooms", 2), enclosingAbstractionId: titleId },
    createService(boxId, "Tower", 5),
    { ...createService(lampId, "Lamp", 6), enclosingAbstractionId: boxId },
  ];

  // when
  const { unsent } = matchTheMuseum(abstractions);

  // then
  const reasonOf = abstractionId => unsent.find(pair => pair.target.ids[0] === abstractionId).notCheckedReason.cause;
  assert.equal(reasonOf(boxId), NotCheckedCause.NOT_AN_OUTERMOST_NAME);
  assert.equal(reasonOf(lampId), NotCheckedCause.NOT_AN_OUTERMOST_NAME);
  assert.equal(reasonOf(roomId), NotCheckedCause.LESS_THAN_THE_CHECK_NEEDS);
});

test("should ask the writer about the names where a reader looks when the reader looks under another name", () => {
  // given
  const answers = { namesOfTheRota: [NUMBER_OF_THE_GUIDES], numbersNotDescribed: [2] };

  // when
  const result = decideTheMuseum(answers);

  // then
  assert.equal(result.determineState(), "to consider");
  assert.equal(result.findings[0].claim, "GuideRota stands under tickets. Does a reader look for it under guides?");
  assert.deepEqual(result.findings[0].citations.map(({ place }) => place.fromLine), [4]);
});

test("should report the inner abstraction when the reader finds no name for it", () => {
  // given
  const answers = { namesOfTheRota: [], numbersNotDescribed: [2] };

  // when
  const result = decideTheMuseum(answers);

  // then
  assert.equal(result.determineState(), "fail");
  assert.deepEqual(result.findings[0].lines.map(({ name, text }) => [name, text]), [["GuideRota", "stands under tickets. None of the names beside it leads a reader to it"]]);
  assert.deepEqual(result.findings[0].lines[0].citations.map(({ place }) => place.fromLine), [4]);
});

test("should report 1 inner abstraction and ask about the other when only 1 of them has another name where a reader looks", () => {
  // given
  const innerParts = [1, 2].map(number => ({ number, name: `part ${number}`, line: "" }));
  const namesBeside = [{ number: NUMBER_OF_THE_TICKETS, name: "tickets", abstractionId: TICKETS_ID }, { number: NUMBER_OF_THE_GUIDES, name: "guides", abstractionId: GUIDES_ID }];
  const answers = {
    whatTheNameDoesNotDescribe: { elsewhere: [{ number: 1 }, { number: 2 }] },
    underWhichNamesAReaderLooks: { 1: { names: [NUMBER_OF_THE_GUIDES] }, 2: { names: [] } },
  };

  // when
  const results = MISPLACED_INNER_PART.decide(answers, { abstractionId: TICKETS_ID, name: "tickets", namesBeside, innerParts });

  // then
  assert.deepEqual(results.map(({ why, consider }) => why ?? consider), ["part 2 stands under tickets. None of the names beside it leads a reader to it.", "part 1 stands under tickets. Does a reader look for it under guides?"]);
});

const ANSWERS_THAT_DO_NOT_AGREE = [
  ["a reader also looks under the name where it stands", { namesOfTheRota: [NUMBER_OF_THE_TICKETS, NUMBER_OF_THE_GUIDES], numbersNotDescribed: [2] }],
  ["the name describes it", { namesOfTheRota: [NUMBER_OF_THE_GUIDES], numbersNotDescribed: [] }],
  ["the 2 answers name different inner abstractions", { namesOfTheRota: [NUMBER_OF_THE_GUIDES], numbersNotDescribed: [1] }],
];

for (const [situation, answers] of ANSWERS_THAT_DO_NOT_AGREE) {
  test(`should pass the name when ${situation}`, () => {
    // given
    const answersOfTheMuseum = answers;

    // when
    const result = decideTheMuseum(answersOfTheMuseum);

    // then
    assert.equal(result.determineState(), "pass");
  });
}

test("should leave the name unanswered when 1 of its asked inner abstractions has no answer", () => {
  // given
  const { pairs } = matchTheMuseum();
  const book = createAnswerBook();
  const answers = { namesOfTheRota: [], numbersNotDescribed: [1, 2] };
  book.answerTheCalls(createCallsOfTheStage(pairs, book.findAnswerByHash, 1), createAnswer(answers));
  book.answerTheCalls(createCallsOfTheStage(pairs, book.findAnswerByHash, 2).slice(1), createAnswer(answers));

  // when
  const step = listStepsOfThePair(pairs[0], book.findAnswerByHash).get("underWhichNamesAReaderLooks");

  // then
  assert.equal(step.state, "unanswered");
});

test("should show the last name of the path and then its text when a keyboard character draws the branch", () => {
  // given
  const place = createPlace(3);
  const innerParts = [{ name: "museum/tour plans/", text: "`-- tour plans/   lists the tours", place }, { name: "museum/PriceList.java", text: "|-- PriceList.java   gives the price", place }];

  // when
  const { pairs } = matchTheMuseumWithThePieces(innerParts);

  // then
  const { fields } = pairs.find(({ target }) => target.ids[0] === TICKETS_ID);
  assert.deepEqual(fields.innerParts.map(({ line }) => line), ["museum/tour plans/: lists the tours", "museum/PriceList.java: gives the price"]);
});

test("should keep a name below a design root as an outermost name when another design root states a rule", () => {
  // given
  const ruleId = "design:/cancel-window";
  const orderId = "design:/order";
  const linesId = "design:/order/lines";
  const abstractions = [
    { ...createService(ruleId, "Cancel window", 1), decision: createStatedText("30 minutes", createPlace(1)) },
    { ...createService(orderId, "Order", 2), innerAbstractionIds: [linesId] },
    { ...createService(linesId, "lines", 3), enclosingAbstractionId: orderId },
  ];

  // when
  const { unsent } = matchTheMuseum(abstractions);

  // then
  assert.equal(unsent.find(pair => pair.target.ids[0] === linesId).notCheckedReason.cause, NotCheckedCause.LESS_THAN_THE_CHECK_NEEDS);
});
