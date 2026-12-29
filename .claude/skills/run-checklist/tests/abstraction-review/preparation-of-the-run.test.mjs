import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { AGENT_OF_THE_PLUGIN, approveTheRun, createClassRecords, createTargetsRun, planTheRun, readFindings, readResults, readSentCalls, returnTheAnswers, WORD_SCHEMA, writeCheck, writeCheckScript } from "./targetsRunFixture.mjs";

const WORDS_SCHEMA = `{ type: "object", properties: { ids: { type: "array", items: { type: "string" } } }, required: ["ids"] }`;

// The preparation marks each class that an end call stands for, and asks a second time about what the first answer leaves out.
const RUN_SCRIPT = `
import { OUTSIDE_DECLARATION } from "ENRICHMENTS_URL";
const WANTED = ["A1", "A2"];
const listMarked = answers => [...(answers.first?.ids ?? []), ...(answers.second?.ids ?? [])];
export const Run = {
  answerQuestions: null,
  refute: null,
  verify: null,
  ownSection: null,
  prepare: {
    steps: {
      first: { ask: "PF91-first-round", agent: "${AGENT_OF_THE_PLUGIN}", answerSchema: ${WORDS_SCHEMA}, writeMessage: () => "Mark " + WANTED.join(" ") },
      second: {
        ask: "PF92-second-round", agent: "${AGENT_OF_THE_PLUGIN}", answerSchema: ${WORDS_SCHEMA}, after: ["first"],
        when: answers => WANTED.some(id => !answers.first.ids.includes(id)),
        writeFile: answers => undefined,
        writeMessage: (fields, answers) => "Mark " + WANTED.filter(id => !answers.first.ids.includes(id)).join(" "),
      },
    },
    enrichmentNames: [OUTSIDE_DECLARATION.name],
    createEnrichments: answers => listMarked(answers).map(id => OUTSIDE_DECLARATION.createEnrichment([{ role: "line", place: { source: "Shop.java", fromLine: 1 }, text: "marked " + id }], { ids: [id], createKey: () => JSON.stringify([id]) })),
  },
};
`;

const JUDGE = `judge: { ask: "PF90-judge", agent: "${AGENT_OF_THE_PLUGIN}", answerSchema: ${WORD_SCHEMA},
  when: (answers, fields, findTheOtherSide, given) => given.enrichments.findEnrichment(OUTSIDE_DECLARATION, given.target) !== undefined,
  writeMessage: (fields, answers, given) => given.enrichments.findEnrichment(OUTSIDE_DECLARATION, given.target).items.listByRole("line")[0].text }`;

const DECIDE = `(answers, fields, findTheOtherSide, given) => given.enrichments.findEnrichment(OUTSIDE_DECLARATION, given.target) === undefined
  ? { cause: "left out by what was prepared" }
  : { why: answers.judge.word, cites: {} }`;

const DECLARATIONS_FILE = new URL("../../../../../plugins/laminar/skills/review/scripts/enrichments/declarations/OutsideDeclaration.mjs", import.meta.url).href;

const createRun = (runScript = RUN_SCRIPT) => createTargetsRun({
  abstractions: createClassRecords(2),
  scripts: {
    "PF.mjs": writeCheckScript({ checks: writeCheck("judge", { targets: `() => [{ ids: ["A1"] }, { ids: ["A2"] }]`, steps: JUDGE, decide: DECIDE }) }),
    "Run.mjs": runScript.replace("ENRICHMENTS_URL", DECLARATIONS_FILE),
  },
});

const readMessages = calls => calls.map(({ message }) => message);

const readOutcomes = results => results.checkResults.map(({ target, findings, notCheckedReason }) => [target.ids[0], findings[0]?.claim ?? notCheckedReason?.cause, notCheckedReason?.unansweredStepNames]);

test("should ask a second time about what the first answer leaves out and judge each prepared target", async () => {
  // given
  const run = createRun();
  await planTheRun(run);
  const first = readSentCalls(await approveTheRun(run));

  // when
  const second = readSentCalls(await returnTheAnswers(run, first, () => ({ ids: ["A1"] })));
  const questions = readSentCalls(await returnTheAnswers(run, second, () => ({ ids: ["A2"] })));
  await returnTheAnswers(run, questions, () => ({ word: "judged" }));
  const results = await readResults(run);

  // then
  assert.deepEqual([first, second, questions].map(readMessages), [["Mark A1 A2"], ["Mark A2"], ["marked A1", "marked A2"]]);
  assert.deepEqual(readOutcomes(results), [["A1", "judged", undefined], ["A2", "judged", undefined]]);
});

test("should not judge a target and give the reason when both rounds leave it out", async () => {
  // given
  const run = createRun();
  await planTheRun(run);

  // when
  const second = readSentCalls(await returnTheAnswers(run, readSentCalls(await approveTheRun(run)), () => ({ ids: ["A1"] })));
  const questions = readSentCalls(await returnTheAnswers(run, second, () => ({ ids: [] })));
  await returnTheAnswers(run, questions, () => ({ word: "judged" }));
  const results = await readResults(run);

  // then
  assert.deepEqual(readMessages(questions), ["marked A1"]);
  assert.deepEqual(readOutcomes(results)[1], ["A2", "left out by what was prepared", undefined]);
  assert.equal(readFindings(run).findings.length, 1);
});

test("should give no answer to each step that reads what the preparation owes when it has no answer", async () => {
  // given
  const run = createRun();
  await planTheRun(run);
  const first = readSentCalls(await approveTheRun(run));

  // when
  const askedAgain = readSentCalls(await returnTheAnswers(run, first, () => undefined));
  const afterTheSecondAsk = await returnTheAnswers(run, askedAgain, () => undefined);
  const results = await readResults(run);

  // then
  assert.equal(afterTheSecondAsk.result.done, true);
  assert.deepEqual(readOutcomes(results), [["A1", "an answer is missing", ["prepare"]], ["A2", "an answer is missing", ["prepare"]]]);
});

test("should offer nothing of the preparation to listTargets", async () => {
  // given
  const run = createRun();
  const listPrepared = writeCheck("judge", { targets: `(file, enrichments) => enrichments.listEnrichments(OUTSIDE_DECLARATION).map(({ target }) => target)`, steps: JUDGE });
  fs.writeFileSync(path.join(run.checksFolder, "PF.mjs"), writeCheckScript({ checks: listPrepared }));

  // when
  const { result } = await planTheRun(run);
  const sent = readSentCalls(await approveTheRun(run));

  // then
  assert.equal(result.stageCosts.filter(({ stage }) => !String(stage).startsWith("prepare")).reduce((total, cost) => total + cost.calls, 0), 0);
  assert.deepEqual(sent, []);
});

test("should add a failure of the folder and keep the list of the checks not asked as it is", async () => {
  // given
  const script = writeCheckScript({ checks: writeCheck("judge", { targets: `() => [{ ids: ["A1"] }]`, steps: `judge: { ask: "OE90-judge", agent: "${AGENT_OF_THE_PLUGIN}", answerSchema: ${WORD_SCHEMA}, writeMessage: () => "m" }` }) })
    .replace("export const PF", "export const ZZ").replace(`failure: "Prediction Failure"`, `failure: "Loose Screw"`);
  const run = createTargetsRun({ abstractions: createClassRecords(1), scripts: { "ZZ.mjs": script, "Failures.mjs": `export const Failures = { ZZ: "Loose Screw" };` } });
  await planTheRun(run);

  // when
  await returnTheAnswers(run, readSentCalls(await approveTheRun(run)), () => ({ word: "w" }));
  await readResults(run);

  // then
  const { checksNotAsked } = readFindings(run);
  assert.equal(checksNotAsked.includes("Loose Screw"), false);
  assert.equal(checksNotAsked.includes("Prediction Failure"), true);
});

function createRunOfAJudge({ targets, decide, step = JUDGE }) {
  return createTargetsRun({
    abstractions: createClassRecords(2),
    scripts: {
      "PF.mjs": writeCheckScript({ checks: writeCheck("judge", { targets, steps: step, decide }) }),
      "Run.mjs": RUN_SCRIPT.replace("ENRICHMENTS_URL", DECLARATIONS_FILE),
    },
  });
}

test("should name the preparation when decide reads nothing that it owes", async () => {
  // given
  const run = createRunOfAJudge({ targets: `() => [{ ids: ["A1"] }]`, decide: `answers => answers.judge && { why: answers.judge.word, cites: {} }` });
  await planTheRun(run);
  const first = readSentCalls(await approveTheRun(run));

  // when
  await returnTheAnswers(run, readSentCalls(await returnTheAnswers(run, first, () => undefined)), () => undefined);
  const results = await readResults(run);

  // then
  assert.deepEqual(readOutcomes(results), [["A1", "an answer is missing", ["prepare"]]]);
});

test("should find the other side of a target of several ids beside a preparation", async () => {
  // given
  const step = `judge: { ask: "PF90-judge", agent: "${AGENT_OF_THE_PLUGIN}", answerSchema: ${WORD_SCHEMA}, writeMessage: (fields, answers, given) => given.target.ids.join(" ") }`;
  const decide = `(answers, fields, findTheOtherSide) => ({ why: findTheOtherSide('["A1","A2"]') === undefined ? "missing" : "found", citations: [], reportedAt: { recordId: "A1", shownName: "s", place: { source: "Shop.java", fromLine: 1 } } })`;
  const run = createRunOfAJudge({ targets: `() => [{ ids: ["A1", "A2"] }]`, decide, step });
  await planTheRun(run);
  const first = readSentCalls(await approveTheRun(run));
  const questions = readSentCalls(await returnTheAnswers(run, first, () => ({ ids: ["A1", "A2"] })));

  // when
  await returnTheAnswers(run, questions, () => ({ word: "w" }));
  const results = await readResults(run);

  // then
  assert.deepEqual(readOutcomes(results), [["A1", "found", undefined]]);
});

test("should stop --only and say why when the step reads the preparation", async () => {
  // given
  const step = `judge: { ask: "PF90-judge", agent: "${AGENT_OF_THE_PLUGIN}", answerSchema: ${WORD_SCHEMA},
    writeMessage: (fields, answers, given) => given.enrichments.findEnrichment(OUTSIDE_DECLARATION, given.target)?.name ?? "nothing was found" }`;
  const run = createRunOfAJudge({ targets: `() => [{ ids: ["A1"] }]`, decide: DECIDE, step });

  // when
  const planning = planTheRun(run, { only: { checkId: "PF/judge", stepName: "judge" } });

  // then
  await assert.rejects(planning, /the step PF\/judge\/judge reads what the preparation of the run makes, and --only runs no preparation/);
});

test("should ask the steps that go on without an optional enrichment when the preparation has no answer", async () => {
  // given
  const step = `judge: { ask: "PF90-judge", agent: "${AGENT_OF_THE_PLUGIN}", answerSchema: ${WORD_SCHEMA},
    writeMessage: (fields, answers, given) => given.enrichments.findEnrichment({ name: "piecesOfTheInternals" }, given.target)?.name ?? "judge it without pieces" }`;
  const run = createRunOfAJudge({ targets: `() => [{ ids: ["A1"] }]`, decide: `answers => ({ why: answers.judge.word, cites: {} })`, step });
  await planTheRun(run);
  const first = readSentCalls(await approveTheRun(run));

  // when
  const questions = readSentCalls(await returnTheAnswers(run, readSentCalls(await returnTheAnswers(run, first, () => undefined)), () => undefined));
  await returnTheAnswers(run, questions, () => ({ word: "judged" }));

  // then
  assert.deepEqual(readMessages(questions), ["judge it without pieces"]);
  assert.deepEqual(readOutcomes(await readResults(run)), [["A1", "judged", undefined]]);
});
