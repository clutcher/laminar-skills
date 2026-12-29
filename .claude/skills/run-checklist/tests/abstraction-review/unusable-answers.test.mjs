import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { listCheckResultsAsRuled } from "../../../../../plugins/laminar/skills/review/scripts/results/StandingFindings.mjs";
import { AGENT_OF_THE_PLUGIN, approveTheRun, createClassRecords, createTargetsRun, planTheRun, readResults, readSentCalls, returnTheAnswers, WORD_SCHEMA, writeCheck, writeCheckScript } from "./targetsRunFixture.mjs";

const JUDGE = `judge: { ask: "PF90-judge", agent: "${AGENT_OF_THE_PLUGIN}", answerSchema: ${WORD_SCHEMA}, writeMessage: (fields, answers, given) => given.target.ids.join(" ") }`;

const DROP = `{ cause: "the answer could not be used", unusableBecause: "no line it names is in the code" }`;

const FINDING = `{ why: "w", citations: [], reportedAt: { recordId: "A1", place: { source: "Shop.java", fromLine: 1 } } }`;

async function createJudgedRun(decide) {
  const checks = writeCheck("judge", { targets: `() => [{ ids: ["A1", "A2"] }]`, steps: JUDGE, decide });
  const run = createTargetsRun({ abstractions: createClassRecords(2), scripts: { "PF.mjs": writeCheckScript({ checks }) } });
  await planTheRun(run);
  await returnTheAnswers(run, readSentCalls(await approveTheRun(run)), () => ({ word: "w" }));
  return run;
}

const readReport = ({ runFolder }) => fs.readFileSync(path.join(runFolder, "report.md"), "utf8");

const readCheckResult = ({ runFolder }) => JSON.parse(fs.readFileSync(path.join(runFolder, "results.json"), "utf8")).checkResults[0];

test("should leave a check not judged and say why when its answer could not be used", async () => {
  // given
  const run = await createJudgedRun(`() => (${DROP})`);

  // when
  await readResults(run);

  // then
  assert.equal(readCheckResult(run).state, "not judged");
  assert.match(readReport(run), /PF\/judge: the answer could not be used, because no line it names is in the code\./);
});

test("should fail a check and name the unused answer beside it when a finding of the check stands", async () => {
  // given
  const run = await createJudgedRun(`() => [${FINDING}, ${DROP}]`);

  // when
  await readResults(run);

  // then
  assert.equal(readCheckResult(run).state, "fail");
  assert.match(readReport(run), /## Dropped\n\n- .*PF\/judge: beside its findings, the answer could not be used, because no line it names is in the code\./);
});

test("should stop the results when decide gives the cause of an unusable answer with no reason", async () => {
  // given
  const run = await createJudgedRun(`() => ({ cause: "the answer could not be used" })`);

  // when
  const reading = readResults(run);

  // then
  await assert.rejects(reading, error => error.message.includes("PF/judge") && error.message.includes(`"unusableBecause"`));
});

const REJECTED_FINDING = Object.freeze({ id: "F1", checkId: "PF/judge", target: { ids: ["A1"] }, reportedAt: { recordId: "A1" }, state: "fail", claim: "w", citations: [] });

const readAsRuled = missingBesideTheFinding => {
  const checkResult = { checkId: "PF/judge", findings: [REJECTED_FINDING], state: "fail", ...missingBesideTheFinding };
  return listCheckResultsAsRuled({ checkResults: [checkResult], verdicts: [{ resultId: "F1", ruling: "reject", fact: "Shop.java:1 · w" }] })[0];
};

for (const [missing, missingBesideTheFinding, cause] of [
  ["it also had an unusable answer", { unusableBecause: ["no line it names is in the code"] }, "the answer could not be used"],
  ["an answer on another target is missing", { unansweredTargets: [{ ids: ["A2"] }] }, "an answer on another target is missing"],
  ["a step of it has no answer", { steps: { judge: { state: "answered", calls: [] }, second: { state: "unanswered", calls: [] } } }, "an answer is missing"],
]) {
  test(`should read a check as not judged when its findings are rejected and ${missing}`, () => {
    // when
    const asRuled = readAsRuled(missingBesideTheFinding);

    // then
    assert.deepEqual([asRuled.state, asRuled.notCheckedReason.cause], ["not judged", cause]);
  });
}

test("should read a check as a pass when its only finding is rejected and no answer is missing", () => {
  // when
  const asRuled = readAsRuled({ steps: { judge: { state: "answered", calls: [] } } });

  // then
  assert.equal(asRuled.state, "pass");
});
