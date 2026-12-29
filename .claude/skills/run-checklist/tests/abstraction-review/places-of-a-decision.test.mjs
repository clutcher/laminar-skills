import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { AGENT_OF_THE_PLUGIN, approveTheRun, createClassRecords, createTargetsRun, planTheRun, readFindings, readResults, readSentCalls, returnTheAnswers, WORD_SCHEMA, writeCheck, writeCheckScript } from "./targetsRunFixture.mjs";

const JUDGE = `judge: { ask: "PF90-judge", agent: "${AGENT_OF_THE_PLUGIN}", answerSchema: ${WORD_SCHEMA}, writeMessage: (fields, answers, given) => given.target.ids.join(" ") }`;

const citation = (line, extra = "") => `{ field: "place", recordId: "A${line}", place: { source: "Shop.java", fromLine: ${line}${extra} } }`;

const REPORTED_AT_A1 = `{ recordId: "A1", shownName: "ShopA1", place: { source: "Shop.java", fromLine: 1 } }`;

async function createJudgedRun(decide, { targets = `() => [{ ids: ["A1", "A2"] }]`, checkKeys = "" } = {}) {
  const checks = writeCheck("judge", { targets, steps: JUDGE, decide }).replace("guide:", `${checkKeys} guide:`);
  const run = createTargetsRun({ abstractions: createClassRecords(2), scripts: { "PF.mjs": writeCheckScript({ checks }) } });
  await planTheRun(run);
  await returnTheAnswers(run, readSentCalls(await approveTheRun(run)), () => ({ word: "w" }));
  return run;
}

const readReport = ({ runFolder }) => fs.readFileSync(path.join(runFolder, "report.md"), "utf8");

test("should read a place with no last line as 1 line", async () => {
  // given
  const run = await createJudgedRun(`() => ({ why: "w", citations: [${citation(2)}, ${citation(2, ", toLine: 2")}, ${citation(1)}], reportedAt: ${REPORTED_AT_A1} })`);

  // when
  await readResults(run);

  // then
  const [finding] = readFindings(run).findings;
  assert.deepEqual(finding.places.map(({ fromLine, toLine }) => [fromLine, toLine]), [[1, 1], [2, 2]]);
});

for (const [condition, places, field] of [
  ["a citation with no place", `citations: [{ field: "place", recordId: "A1" }], reportedAt: ${REPORTED_AT_A1}`, "citations[0].place"],
  ["a citation place whose first line is no number", `citations: [{ field: "place", place: { source: "Shop.java", fromLine: "2" } }], reportedAt: ${REPORTED_AT_A1}`, "citations[0].place"],
  ["citations that are no list", `citations: "A1", reportedAt: ${REPORTED_AT_A1}`, "citations"],
  ["a reported place with no place", `citations: [], reportedAt: { recordId: "A1" }`, "reportedAt.place"],
  ["a reported place with neither a record nor a shown name", `citations: [], reportedAt: { place: { source: "Shop.java", fromLine: 1 } }`, "reportedAt"],
  ["a reported place with a key that it does not hold", `citations: [], reportedAt: { abstractionId: "A1", place: { source: "Shop.java", fromLine: 1 } }`, "reportedAt.abstractionId"],
]) {
  test(`should stop the results with the check and the field when decide gives ${condition}`, async () => {
    // given
    const run = await createJudgedRun(`() => ({ why: "w", ${places} })`);

    // when
    const reading = readResults(run);

    // then
    await assert.rejects(reading, error => error.message.includes("PF/judge") && error.message.includes(`"${field}"`));
  });
}

for (const [condition, citations] of [["with citations", `[${citation(2)}]`], ["with no citation", "[]"]]) {
  test(`should print the shown name of a finding that no record names ${condition}`, async () => {
    // given
    const run = await createJudgedRun(`() => ({ why: "w", citations: ${citations}, reportedAt: { shownName: "the payment block", place: { source: "Shop.java", fromLine: 1 } } })`);

    // when
    await readResults(run);

    // then
    const [finding] = readFindings(run).findings;
    assert.equal(finding.abstractionPath, "the payment block");
    assert.match(readReport(run), /#### the payment block\n/);
    assert.doesNotMatch(readReport(run), /undefined/);
  });
}

test("should join 2 findings by a citation when no record names their places", async () => {
  // given
  const decide = `() => ["a", "b"].map(why => ({ why, citations: [{ field: "place", place: { source: "Shop.java", fromLine: 2 } }], reportedAt: { shownName: why, place: { source: "Shop.java", fromLine: 1 } } }))`;
  const run = await createJudgedRun(decide, { checkKeys: "joinsFindings: true," });

  // when
  const results = await readResults(run);

  // then
  assert.equal(results.joinedFindings[0].reportedAt.shownName, "a");
});

test("should print the confidence that a check gives", async () => {
  // given
  const run = await createJudgedRun(`() => ({ why: "w", confidence: "low", citations: [${citation(2)}], reportedAt: ${REPORTED_AT_A1} })`);

  // when
  await readResults(run);

  // then
  assert.equal(readFindings(run).findings[0].confidence, "low");
  assert.match(readReport(run), /\n- Confidence: low\n/);
});

test("should name no confidence when a check gives none", async () => {
  // given
  const run = await createJudgedRun(`() => ({ why: "w", citations: [${citation(2)}], reportedAt: ${REPORTED_AT_A1} })`);

  // when
  await readResults(run);

  // then
  assert.equal(Object.hasOwn(readFindings(run).findings[0], "confidence"), false);
  assert.doesNotMatch(readReport(run), /Confidence/);
});

test("should give a joined finding the lowest confidence of its members", async () => {
  // given
  const decide = `() => ["high", "low", "moderate"].map(confidence => ({ why: confidence, confidence, citations: [${citation(2)}], reportedAt: ${REPORTED_AT_A1} }))`;
  const run = await createJudgedRun(decide, { checkKeys: "joinsFindings: true," });

  // when
  await readResults(run);

  // then
  assert.equal(readFindings(run).findings[0].confidence, "low");
});

test("should store what a judge gives: its lines, its further places, its citations in its own order and a file with no line", async () => {
  // given
  const decide = `() => ({
    consider: "Is it one?", keepsTheOrderOfTheCitations: true, judgeAnswer: { field: "price" }, scriptCheck: "listed",
    citations: [${citation(2)}, { field: "place", place: { source: "Shop.java" } }, ${citation(1)}], reportedAt: ${REPORTED_AT_A1},
    lines: [{ name: "prediction", text: "a  shop" }], alsoAt: [{ shownName: "the cart", place: { source: "Shop.java", fromLine: 2 } }],
  })`;
  const run = await createJudgedRun(decide);

  // when
  const { checkResults } = await readResults(run);

  // then
  const [finding] = checkResults[0].findings;
  assert.deepEqual(finding.citations.map(({ place }) => place.fromLine), [2, undefined, 1]);
  assert.deepEqual([finding.lines, finding.alsoAt[0].shownName, finding.judgeAnswer, finding.scriptCheck], [[{ name: "prediction", text: "a shop", citations: [] }], "the cart", { field: "price" }, "listed"]);
});

test("should stop the results when a further place of a finding has no name", async () => {
  // given
  const run = await createJudgedRun(`() => ({ why: "w", citations: [], reportedAt: ${REPORTED_AT_A1}, alsoAt: [{ place: { source: "Shop.java", fromLine: 1 } }] })`);

  // when
  const reading = readResults(run);

  // then
  await assert.rejects(reading, /"alsoAt\[0\]" out of form/);
});
