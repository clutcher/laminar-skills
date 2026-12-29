import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { matchesTheSchema } from "../../run-checklist/scripts/fake-run/workflow-runtime.mjs";
import { JUDGES } from "../../../../plugins/laminar/skills/review/scripts/review/judges/AgentsOfTheReview.mjs";
import { createTemporaryFolder } from "../../run-checklist/tests/review-scripts/temporary-folders.mjs";
import { createAnswerOfTheStoredReturn, createPlantedAnswer } from "../scripts/pass-sample/PlantedAnswers.mjs";
import { readCallsByCaseMap } from "../scripts/pass-sample/StoredCalls.mjs";

const createFolder = () => createTemporaryFolder("pass-sample-");

const createTranscriptText = (message, answer) => [
  { type: "user", message: { content: `The computed task text follows:\n${message.split("\n").map(line => `  ${line}`).join("\n")}` } },
  ...(answer ? [{ type: "assistant", message: { content: [{ type: "tool_use", name: "StructuredOutput", input: answer }] } }] : []),
].map(entry => JSON.stringify(entry)).join("\n");

test("should give each call 1 time with the answer of its last attempt when a call was asked again", () => {
  // given
  const folder = createFolder();
  const message = "/evals/suite/runs/case-1/code-under-review/U1-judge-simplicity-class.md\nRead the file.";
  fs.writeFileSync(path.join(folder, "agent-1.jsonl"), createTranscriptText(message));
  fs.writeFileSync(path.join(folder, "agent-2.jsonl"), createTranscriptText(message, { findings: [] }));

  // when
  const calls = readCallsByCaseMap(folder, "suite/runs").get("case-1");

  // then
  assert.deepEqual(calls, [{ file: "code-under-review/U1-judge-simplicity-class.md", message: "<run>/code-under-review/U1-judge-simplicity-class.md\nRead the file.", answer: { findings: [] } }]);
});

test("should plant an answer that the schema of each judge takes", () => {
  for (const { agent, answerSchema } of JUDGES) {
    // when
    const answer = createPlantedAnswer("<run>/code-under-review/U1.md", `laminar:${agent}`, "");

    // then
    assert.ok(matchesTheSchema(answer, answerSchema), agent);
  }
});

test("should give the stored findings to the call of the same judge and abstraction when the numbers of the calls differ", () => {
  // given
  const [storedFolder, runFolder] = [createFolder(), createFolder()];
  const ofTheCart = { judgeType: "judge-simplicity-class", displayName: "Cart" };
  fs.writeFileSync(path.join(storedFolder, "prepare.json"), JSON.stringify({ codeUnderReview: [{ id: "U1", ...ofTheCart }] }));
  fs.mkdirSync(path.join(storedFolder, "returns"));
  fs.writeFileSync(path.join(storedFolder, "returns", "possible-findings.json"), JSON.stringify({ findings: [{ check: "S5", summary: "The cart ships.", codeUnderReviewId: "U1" }] }));
  fs.writeFileSync(path.join(runFolder, "prepare.json"), JSON.stringify({ codeUnderReview: [{ id: "U2", ...ofTheCart }] }));

  // when
  const answer = createAnswerOfTheStoredReturn(storedFolder, [])("<run>/code-under-review/U2-judge-simplicity-class.md", "laminar:review-judge-simplicity-class", runFolder);

  // then
  assert.deepEqual(answer.findings, [{ check: "S5", summary: "The cart ships." }]);
});
