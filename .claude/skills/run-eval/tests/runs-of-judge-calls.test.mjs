import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { approveTheRun, AGENT_OF_THE_PLUGIN, createClassRecords, createTargetsRun, planTheRun, readSentCalls, returnTheAnswers, WORD_SCHEMA, writeCheck, writeCheckScript } from "../../run-checklist/tests/abstraction-review/targetsRunFixture.mjs";
import { listClosedValuesByFieldNameMap } from "../scripts/abstraction-eval/ClosedFields.mjs";
import { gradeTheStep, readAnswerFilesOfTheRun, readAnswersOfThePairsOfTheRun, StepGradeStop } from "../scripts/abstraction-eval/StepGrade.mjs";
import { readStoredEngineTexts } from "../scripts/stored-runs/EngineReplay.mjs";

const DECLARATIONS_URL = pathToFileURL(path.resolve(import.meta.dirname, "../../../../plugins/laminar/skills/review/scripts/enrichments/declarations/OutsideDeclaration.mjs")).href;

const RUN_SCRIPT = `
import { OUTSIDE_DECLARATION } from "${DECLARATIONS_URL}";
export const Run = {
  refute: null,
  verify: null,
  answerQuestions: null,
  ownSection: null,
  prepare: {
    steps: { first: { ask: "PF91-first", agent: "${AGENT_OF_THE_PLUGIN}", answerSchema: ${WORD_SCHEMA}, writeMessage: () => "prepare" } },
    enrichmentNames: [OUTSIDE_DECLARATION.name],
    createEnrichments: () => [OUTSIDE_DECLARATION.createEnrichment([{ role: "line", place: { source: "Shop.java", fromLine: 1 }, text: "marked" }], { ids: ["A1"], createKey: () => JSON.stringify(["A1"]) })],
  },
};
`;

const JUDGE = `judge: { ask: "PF90-judge", agent: "${AGENT_OF_THE_PLUGIN}", answerSchema: ${WORD_SCHEMA},
  when: (answers, fields, findTheOtherSide, given) => given.enrichments.findEnrichment(OUTSIDE_DECLARATION, given.target) !== undefined,
  writeMessage: (fields, answers, given) => given.enrichments.findEnrichment(OUTSIDE_DECLARATION, given.target).items.listByRole("line")[0].text }`;

async function createAnsweredRun() {
  const run = createTargetsRun({
    abstractions: createClassRecords(1),
    scripts: { "PF.mjs": writeCheckScript({ checks: writeCheck("judge", { targets: `() => [{ ids: ["A1"] }]`, steps: JUDGE }) }), "Run.mjs": RUN_SCRIPT },
  });
  await planTheRun(run);
  const questions = readSentCalls(await returnTheAnswers(run, readSentCalls(await approveTheRun(run)), () => ({ word: "prepared" })));
  await returnTheAnswers(run, questions, () => ({ word: "judged" }));
  return run;
}

test("should read the answers of a step that reads the preparation when a step grade reads a run", async () => {
  // given
  const run = await createAnsweredRun();

  // when
  const answers = await readAnswersOfThePairsOfTheRun(run.runFolder);

  // then
  assert.deepEqual(answers.map(({ step, answer }) => [step, answer.word]), [["judge", "judged"]]);
});

test("should stop a step grade with a clear message on a call that answers in a JSON schema", async () => {
  // given
  const run = await createAnsweredRun();
  const expected = [{ check: "PF/judge", step: "judge", abstraction: "A1", answer: { word: "judged" } }];
  const answerFiles = readAnswerFilesOfTheRun(run.runFolder).map(file => ({ ...file, check: "PF/judge", step: "judge" }));

  // when
  const grading = () => gradeTheStep({ check: "PF/judge", step: "judge" }, expected, answerFiles);

  // then
  assert.throws(grading, error => error instanceof StepGradeStop && /answers in a JSON schema/.test(error.message));
});

test("should say why it reads no closed field of a call that answers in a JSON schema", () => {
  assert.throws(() => listClosedValuesByFieldNameMap(undefined, { word: "w" }), /answers in a JSON schema \(answerSchema\)/);
});

test("should write the schema of a stored call that answers in a JSON schema", async () => {
  // given
  const run = await createAnsweredRun();

  // when
  const texts = readStoredEngineTexts(run.runFolder);

  // then
  const calls = [...texts].filter(([file]) => file.startsWith("calls/")).map(([, text]) => text);
  assert.equal(calls.length, 2);
  assert.ok(calls.every(text => text.includes(`schema: {"type":"object"`)));
});
