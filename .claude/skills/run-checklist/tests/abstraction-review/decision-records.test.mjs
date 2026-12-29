import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";
import { createAbstraction, createAbstractionsFile, createChange, createPlace, createRelation, createStatedText, DOCUMENT_SOURCE, listRecords, REVIEW_DOCUMENT_SCRIPTS_FOLDER } from "./abstractionsFixture.mjs";
import { createAbstractionsOfTheReadings, createReading, createReadingAbstraction, createStatedTextOfTheLine } from "./documentExtractFixture.mjs";
import { AbstractionsFile } from "../../../../../plugins/laminar/skills/review/scripts/abstractions/file/AbstractionsFile.mjs";

const { listAbstractionFields, matchChecksToAbstractions } = await import("./handBuiltFilesFixture.mjs");
const { createAbstractionsFileFromJson } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "../enrichments/file/AbstractionsFileReading.mjs"));
const { PartialMarks } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "../abstractions/PartialMarks.mjs"));
const { readEnrichmentsBeside } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "../enrichments/declarations/SourceEnrichments.mjs"));

const RULE = "An order over 500 euro needs a second approval.";

const PRICE_LIST_ID = "design:/price-list";

const DESK_ID = "design:/desk";

const createPriceList = () => createAbstraction({ id: PRICE_LIST_ID, name: "price list", namePlace: createPlace(1), places: [createPlace(1)] });

const createDesk = () => createAbstraction({ id: DESK_ID, name: "Desk", namePlace: createPlace(2), places: [createPlace(2)] });

const createPlainDecision = (id, line, overrides) => ({ id, statements: [createStatedText(`${id} holds`, createPlace(line))], ...overrides });

const withTheDecisions = (abstractionsFile, ...decisions) => ({ ...abstractionsFile, decisions });

const createCodePlace = (line, source = "src/orders.mjs") => ({ source, fromLine: line, toLine: line });

function createFileWithARuleInCode(overridesOfTheDecision, relations = []) {
  const file = createAbstractionsFile([createPriceList(), createDesk()], relations);
  const statements = [{ text: "if (total > 500) {", place: createCodePlace(4) }];
  return withTheDecisions(file, { id: "design:/rule", statements, ...overridesOfTheDecision });
}

const createOwnership = (fromId, toId) => createRelation({ kind: "owns", fromId, toId, place: createPlace(2), text: `${fromId} owns ${toId}` });

const findDeciderName = (abstractionsFile, decisionId) => listAbstractionFields(abstractionsFile, decisionId).decider;

test("should keep a business rule and a design decision that stand in no abstraction with their places", () => {
  // given
  const file = withTheDecisions(createAbstractionsFile([]), createPlainDecision("document:/business", 3), createPlainDecision("document:/design", 5));

  // when
  const records = listRecords(createAbstractionsFileFromJson(file));

  // then
  assert.deepEqual(records.map(({ id, places }) => [id, places.map(({ fromLine }) => fromLine)]), [["document:/business", [3]], ["document:/design", [5]]]);
});

for (const [condition, headingLines, expectedStatementCounts] of [
  ["1 heading", ["## Orders", "", `- ${RULE}`, "", `- ${RULE}`], [2]],
  ["2 headings", ["## Orders", "", `- ${RULE}`, "## Refunds", `- ${RULE}`], [1, 1]],
]) {
  test(`should keep 1 decision for each heading when a rule stands 2 times under ${condition}`, () => {
    // given
    const lines = ["# Shop", "", ...headingLines];
    const ruleLines = lines.flatMap((line, index) => (line === `- ${RULE}` ? [index + 1] : []));
    const rules = ruleLines.map((line, index) => createReadingAbstraction(`rule-${index}`, RULE, line, { decision: createStatedTextOfTheLine(RULE, line) }));

    // when
    const { abstractionsFile } = createAbstractionsOfTheReadings(lines, [createReading(rules, { origin: "sentence" })]);

    // then
    assert.deepEqual(abstractionsFile.decisions.map(({ statements }) => statements.length), expectedStatementCounts);
  });
}

test("should keep the order of the file when its rules stand on the lines 8, 5 and 3", () => {
  // given
  const file = withTheDecisions(createAbstractionsFile([]), createPlainDecision("document:/c", 8), createPlainDecision("document:/b", 5), createPlainDecision("document:/a", 3));

  // when
  const records = listRecords(file);

  // then
  assert.deepEqual(records.map(({ id }) => id), ["document:/c", "document:/b", "document:/a"]);
});

test("should put the abstraction first when it and a rule stand on 1 line", () => {
  // given
  const file = withTheDecisions(createAbstractionsFile([createPriceList(), createDesk()]), createPlainDecision("document:/rule", 2), createPlainDecision("document:/earlier", 1));

  // when
  const records = listRecords(file);

  // then
  assert.deepEqual(records.map(({ id }) => id), [PRICE_LIST_ID, DESK_ID, "document:/rule", "document:/earlier"]);
});

for (const [condition, decision, relations, expectedName] of [
  ["it stands in an abstraction", { enclosingAbstractionId: PRICE_LIST_ID }, [], "price list"],
  ["1 owner is stated, which goes before the abstraction around the line", { enclosingAbstractionId: PRICE_LIST_ID }, [createOwnership(DESK_ID, "design:/rule")], "Desk"],
  ["2 owners are stated", { enclosingAbstractionId: PRICE_LIST_ID }, [createOwnership(DESK_ID, "design:/rule"), createOwnership(PRICE_LIST_ID, "design:/rule")], "price list"],
  ["nothing stands around it", {}, [], undefined],
]) {
  test(`should name who decides a line of code when ${condition}`, () => {
    // given
    const file = createFileWithARuleInCode(decision, relations);

    // when
    const name = findDeciderName(file, "design:/rule");

    // then
    assert.equal(name, expectedName);
  });
}

for (const [condition, relations, expectedName] of [
  ["1 owner is stated", [createOwnership(DESK_ID, "document:/rule")], "Desk"],
  ["no owner is stated", [], undefined],
  ["2 owners are stated", [createOwnership(DESK_ID, "document:/rule"), createOwnership(PRICE_LIST_ID, "document:/rule")], undefined],
]) {
  test(`should name who decides a sentence when ${condition}`, () => {
    // given
    const file = createAbstractionsFile([createPriceList(), createDesk()], relations);
    const withTheRule = withTheDecisions(file, createPlainDecision("document:/rule", 3, { enclosingAbstractionId: PRICE_LIST_ID }));

    // when
    const name = findDeciderName(withTheRule, "document:/rule");

    // then
    assert.equal(name, expectedName);
  });
}

test("should name the title as the one that decides when a line of code is the rule of an abstraction", () => {
  // given
  const file = createAbstractionsFile([createPriceList()]);
  const titled = withTheDecisions(file, { titleAbstractionId: PRICE_LIST_ID, statements: [{ text: "if (total > 500) {", place: createCodePlace(4) }] });

  // when
  const name = findDeciderName(titled, PRICE_LIST_ID);

  // then
  assert.equal(name, "price list");
});

test("should count the stated owner of a rule among the possible deciders of another rule", () => {
  // given
  const file = createAbstractionsFile([createDesk()], [createOwnership(DESK_ID, "document:/owned")]);
  const named = { id: "document:/named", statements: [createStatedText("The Desk refuses a late order.", createPlace(9))] };
  const withTheRules = withTheDecisions(file, createPlainDecision("document:/owned", 3), named);

  // when
  const { possibleDecidersInTheDecision } = listAbstractionFields(withTheRules, "document:/named");

  // then
  assert.deepEqual(possibleDecidersInTheDecision, ["desk"]);
});

test("should give the same fields when a place has no heading and when its heading is empty", () => {
  // given
  const createFile = heading => withTheDecisions(createAbstractionsFile([]), { id: "document:/rule", statements: [{ text: RULE, place: { source: DOCUMENT_SOURCE, fromLine: 1, toLine: 1, ...heading } }] });

  // when
  const [withNoHeading, withAnEmptyHeading] = [{}, { heading: "" }].map(heading => listAbstractionFields(createFile(heading), "document:/rule"));

  // then
  assert.equal(withNoHeading.headingPath, withAnEmptyHeading.headingPath);
  assert.equal(withNoHeading.path, withAnEmptyHeading.path);
});

test("should judge no plain decision that is given as context only", () => {
  // given
  const file = withTheDecisions(createAbstractionsFile([]), createPlainDecision("document:/context", 3, { reviewScope: "context only" }), createPlainDecision("document:/judged", 5));
  const checks = [{ id: "IM/decisionInSeveralPlaces", needs: {}, steps: [] }];

  // when
  const { pairs } = matchChecksToAbstractions(file, checks, []);

  // then
  assert.deepEqual(pairs.map(pair => pair.target.ids[0]), ["document:/judged"]);
});

test("should not mark a change as stated only in part when the only inner thing is a plain decision", () => {
  // given
  const file = createAbstractionsFile([createPriceList()], [], [createChange(PRICE_LIST_ID, "modified", createStatedText("the price list changes", createPlace(1)))]);
  const withTheRule = withTheDecisions(file, createPlainDecision("document:/rule", 3, { enclosingAbstractionId: PRICE_LIST_ID }));

  // when
  const ids = new PartialMarks(withTheRule).listAbstractionIdsToMarkPartial();

  // then
  assert.deepEqual(ids, []);
});

test("should name the decision by the id of its title when it has one", () => {
  // given
  const file = createAbstractionsFile([createPriceList()]);
  const titled = withTheDecisions(file, { titleAbstractionId: PRICE_LIST_ID, statements: [createStatedText("a price is in euro", createPlace(3))] });

  // when
  const found = new AbstractionsFile(createAbstractionsFileFromJson(titled)).findAbstractionOrDecision(PRICE_LIST_ID);

  // then
  assert.equal(found.decision.text, "a price is in euro");
});

const WRITE_IT_AS_AN_ABSTRACTION = "write the rule as an abstraction with the sentence as its name, and a decision that has it as its title";

const createRightFile = () => withTheDecisions(createAbstractionsFile([createPriceList()]), createPlainDecision("document:/rule", 3));

for (const [condition, breakTheFile, namedWayOut] of [
  ["an abstraction holds a decision", file => ({ ...file, abstractions: [{ ...file.abstractions[0], decision: createStatedText(RULE) }] }), 'write a record in "decisions"'],
  ["an abstraction holds a decider", file => ({ ...file, abstractions: [{ ...file.abstractions[0], decider: createStatedText("Desk") }] }), 'write a relation "owns" from it to the decision'],
  ["a change names a plain decision", file => ({ ...file, changes: [createChange("document:/rule", "removed", createStatedText(RULE))] }), WRITE_IT_AS_AN_ABSTRACTION],
  ["a thing stands inside a plain decision", file => ({ ...file, abstractions: [{ ...file.abstractions[0], enclosingAbstractionId: "document:/rule" }] }), WRITE_IT_AS_AN_ABSTRACTION],
  ["2 decisions have 1 title", file => ({ ...file, decisions: [1, 2].map(line => ({ titleAbstractionId: PRICE_LIST_ID, statements: [createStatedText(RULE, createPlace(line))] })) }), 'leave the first one with the title, and give the second an "id"'],
  ["a decision holds an id and a title", file => ({ ...file, decisions: [{ ...file.decisions[0], titleAbstractionId: PRICE_LIST_ID }] }), '"titleAbstractionId"'],
  ["a decision has the id of an abstraction", file => ({ ...file, decisions: [{ ...file.decisions[0], id: PRICE_LIST_ID }] }), PRICE_LIST_ID],
  ["a statement has no line", file => ({ ...file, decisions: [{ id: "document:/rule", statements: [{ text: RULE, place: { source: DOCUMENT_SOURCE } }] }] }), "fromLine"],
  ["a place has a last line and no first one", file => ({ ...file, abstractions: [{ ...file.abstractions[0], places: [{ source: DOCUMENT_SOURCE, toLine: 3 }] }] }), "fromLine"],
]) {
  test(`should stop and name the way out when ${condition}`, () => {
    // given
    const file = breakTheFile(createRightFile());

    // when
    const readFile = () => createAbstractionsFileFromJson(file);

    // then
    assert.throws(readFile, error => error.message.includes(namedWayOut));
  });
}

test("should take a place with only a source and complete the last line of a place with only a first one", () => {
  // given
  const file = createRightFile();
  const places = [{ source: DOCUMENT_SOURCE }, { source: DOCUMENT_SOURCE, fromLine: 4 }];
  const withShortPlaces = { ...file, abstractions: [{ ...file.abstractions[0], places }] };

  // when
  const [abstraction] = createAbstractionsFileFromJson(withShortPlaces).abstractions;

  // then
  assert.deepEqual(abstraction.places, [{ source: DOCUMENT_SOURCE }, { source: DOCUMENT_SOURCE, fromLine: 4, toLine: 4 }]);
});

function readEnrichmentsWithThePlace(place) {
  const folder = createTemporaryFolder("enrichment-place-");
  const enrichments = [{ name: "textsThatCheckARule", items: [{ role: "text", text: RULE, place }] }];
  fs.writeFileSync(path.join(folder, "abstractions.json"), "{}");
  fs.writeFileSync(path.join(folder, "enrichments.json"), JSON.stringify({ enrichments }));
  return () => readEnrichmentsBeside(path.join(folder, "abstractions.json"));
}

for (const [condition, place] of [
  ["only a source", { source: DOCUMENT_SOURCE }],
  ["only a first line", { source: DOCUMENT_SOURCE, fromLine: 3 }],
]) {
  test(`should read an enrichment whose place holds ${condition}`, () => {
    // when
    const read = readEnrichmentsWithThePlace(place);

    // then
    assert.doesNotThrow(read);
  });
}

for (const [condition, place] of [
  ["only a last line", { source: DOCUMENT_SOURCE, toLine: 3 }],
  ["no source", { fromLine: 3 }],
]) {
  test(`should stop on an enrichment whose place holds ${condition}`, () => {
    // when
    const read = readEnrichmentsWithThePlace(place);

    // then
    assert.throws(read, error => error.message.includes("a place with"));
  });
}
