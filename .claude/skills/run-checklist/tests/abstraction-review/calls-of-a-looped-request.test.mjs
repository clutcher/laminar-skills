import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createAbstractionsFile, createPlace, createRelation, createStatedText, withTheEnrichments } from "./abstractionsFixture.mjs";
import { createService, NO_NARROWINGS } from "./matchFixture.mjs";
import { ASK_SCRIPTS_FOLDER, createAnswerBook, readShippedChecks } from "./planFixture.mjs";
import { createTextOnTheHeading } from "../../../../../plugins/laminar/skills/review/scripts/enrichments/declarations/TextOnTheHeading.mjs";

const { createCallsOfTheStage, matchChecksToAbstractions, NotCheckedCause } = await import("./handBuiltFilesFixture.mjs");

const SHIPPED_CHECKS = await readShippedChecks();

const LOOPED_REQUEST = SHIPPED_CHECKS.filter(({ id }) => id === "LI/oneRequestForEachItem");

const JOB_ID = "design:/job";

const FERRIES_ID = "design:/get-ferries";

const CODES_ID = "design:/get-ferries/codes";

const SEATS_ID = "design:/get-ferries/seats";

const createFerries = () => [
  { ...createService(JOB_ID, "job", 1), mention: "in passing" },
  { ...createService(FERRIES_ID, "GET /ferries", 3), visiblePart: createStatedText("lists the ferries", createPlace(3)) },
  { ...createService(CODES_ID, "codes", 4), enclosingAbstractionId: FERRIES_ID, visiblePart: createStatedText("1 to 20 codes of ferries", createPlace(4)) },
  { ...createService(SEATS_ID, "seats", 5), enclosingAbstractionId: FERRIES_ID, visiblePart: createStatedText("the free seats", createPlace(5)) },
];

const CALL_OF_THE_JOB = "The job calls GET /ferries?codes= once for each ferry.";

function matchTheFerries(abstractions, checks = LOOPED_REQUEST, wordsOfTheCall = CALL_OF_THE_JOB, enrichments = []) {
  const call = createRelation({ fromId: JOB_ID, toId: FERRIES_ID, place: createPlace(2), text: wordsOfTheCall });
  return matchChecksToAbstractions(withTheEnrichments(createAbstractionsFile(abstractions, [call]), ...enrichments), checks, NO_NARROWINGS);
}

function readMessages(abstractions, wordsOfTheCall, enrichments) {
  const { pairs } = matchTheFerries(abstractions, LOOPED_REQUEST, wordsOfTheCall, enrichments);
  const { findAnswerByHash, answerTheCalls } = createAnswerBook();
  const firstCalls = createCallsOfTheStage(pairs, findAnswerByHash, 1);
  answerTheCalls(firstCalls, () => ({ calls: [{ number: 1, requests: "1 for each item" }] }));
  return { first: firstCalls[0].message, second: createCallsOfTheStage(pairs, findAnswerByHash, 2)[0].message };
}

test("should ask about a caller when only a sentence names it", () => {
  // when
  const { pairs } = matchTheFerries(createFerries());

  // then
  assert.deepEqual(pairs.map(({ target }) => target.ids[0]), [JOB_ID]);
});

test("should still leave out a name that only a sentence names when another check says so", () => {
  // given
  const misleadingName = SHIPPED_CHECKS.filter(({ id }) => id === "PF/misleadingName");

  // when
  const { unsent } = matchTheFerries(createFerries(), misleadingName);

  // then
  assert.equal(unsent.find(({ target }) => target.ids[0] === JOB_ID).notCheckedReason.cause, NotCheckedCause.MENTIONED_IN_PASSING);
});

test("should show what the source says of a parameter when the call names the parameter", () => {
  // when
  const { first } = readMessages(createFerries());

  // then
  assert.match(first, /said of it: lists the ferries; codes: 1 to 20 codes of ferries$/m);
});

test("should leave out what the source says of a field of the response when the call names the field", () => {
  // when
  const { first } = readMessages(createFerries(), "The job calls GET /ferries for the seats of each ferry.");

  // then
  assert.match(first, /said of it: lists the ferries$/m);
});

test("should show what the source says of a parameter when only the contract tells that it stands in the query", () => {
  // given
  const ferries = createFerries().map(abstraction => (abstraction.id === CODES_ID ? { ...abstraction, declaredTypes: [createStatedText("in: query", createPlace(4))] } : abstraction));

  // when
  const { first } = readMessages(ferries, "The job calls GET /ferries with the codes of 1 ferry.");

  // then
  assert.match(first, /said of it: lists the ferries; codes: 1 to 20 codes of ferries$/m);
});

const LINE_OF_THE_TEAMS = 9;

const OUR_OWN_WORDS = "The job and GET /ferries belong to our own 2 developers.";

const createTeams = () => ({ ...createService("document:/teams", "Teams", 8), naming: { namesTheSubject: true } });

const createTextOfTheTeams = text => createTextOnTheHeading("document:/teams", [createStatedText(text, createPlace(LINE_OF_THE_TEAMS))]);

const nameTheJobInTheTeams = abstractions => abstractions.map(abstraction => (abstraction.id === JOB_ID ? { ...abstraction, places: [...abstraction.places, createPlace(LINE_OF_THE_TEAMS)] } : abstraction));

test("should show each text of a place of the caller that names it only to the question on what a call reaches", () => {
  // given
  const abstractions = [...nameTheJobInTheTeams(createFerries()), createTeams()];

  // when
  const { first, second } = readMessages(abstractions, undefined, [createTextOfTheTeams(OUR_OWN_WORDS)]);

  // then
  assert.doesNotMatch(first, /developers/);
  assert.ok(second.endsWith(`Texts on Name and Calls:\n1. ${OUR_OWN_WORDS}\n`), second);
});

test("should show the text on the heading of the caller to the question on what a call reaches when it stands at a place of the caller", () => {
  // given
  const statement = "It runs at night.";

  // when
  const { second } = readMessages(createFerries(), undefined, [createTextOnTheHeading(JOB_ID, [createStatedText(statement, createPlace(1))])]);

  // then
  assert.ok(second.endsWith(`Texts on Name and Calls:\n1. ${statement}\n`), second);
});

test("should leave out a text that names neither side when it stands at a place of the caller", () => {
  // given
  const abstractions = [...nameTheJobInTheTeams(createFerries()), createTeams()];

  // when
  const { second } = readMessages(abstractions, undefined, [createTextOfTheTeams("The office opens at 9.")]);

  // then
  assert.doesNotMatch(second, /Texts on Name and Calls/);
});
