import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { listResultsOfTheState } from "../../../../../plugins/laminar/evals/grade-document.mjs";
import { CHECKOUT_FOLDER_ID, CHECKS_OF_THE_COGNITIVE_FAILURES, RESULTS_FOLDER, answerTheStages, createAnswerOfTheCheckout, createCheckoutFolder, createChecksWithTheDecision, createRunFolder, findResult, readFindingsFile, readReport, writeResults } from "./resultsFixture.mjs";

const { ResultsStop } = await import(path.join(RESULTS_FOLDER, "ResultsStop.mjs"));
const { settleByTheDecisions } = await import(path.join(RESULTS_FOLDER, "decided/FindingSettling.mjs"));

const CHECK_ID = "UP/detailsAmongParts";

const FIRST_FINDING = Object.freeze({ why: "The controller is lost.", cites: { innerAbstractions: [1] } });

const SECOND_FINDING = Object.freeze({ why: "The service is lost.", cites: { innerAbstractions: [2] } });

const QUESTION = Object.freeze({ consider: "Where does the cart stand?", cites: { innerAbstractions: [3] } });

function writeResultsOfTheDecision(decision) {
  const run = createRunFolder(createCheckoutFolder(), createChecksWithTheDecision(CHECKS_OF_THE_COGNITIVE_FAILURES, CHECK_ID, () => decision));
  answerTheStages(run, createAnswerOfTheCheckout);
  return { runFolder: run.runFolder, content: writeResults(run) };
}

const listTexts = entries => entries.filter(({ checkId }) => checkId === CHECK_ID).map(({ why, consider }) => why ?? consider);

test("should report each finding and the question when decide gives a list", () => {
  // when
  const { runFolder } = writeResultsOfTheDecision([QUESTION, FIRST_FINDING, SECOND_FINDING]);

  // then
  const { findings, considerations } = readFindingsFile(runFolder);
  assert.deepEqual(listTexts(findings), [FIRST_FINDING.why, SECOND_FINDING.why]);
  assert.deepEqual(listTexts(considerations), [QUESTION.consider]);
  const report = readReport(runFolder);
  assert.ok([FIRST_FINDING.why, SECOND_FINDING.why, QUESTION.consider].every(text => report.includes(text)), report);
});

test("should hold 1 check result of the pair with the finding first when decide gives a question and a finding", () => {
  // when
  const { content } = writeResultsOfTheDecision([QUESTION, FIRST_FINDING]);

  // then
  const results = content.checkResults.filter(({ checkId, target }) => checkId === CHECK_ID && target.ids.includes(CHECKOUT_FOLDER_ID));
  assert.deepEqual(results.map(({ state, findings }) => [state, findings.map(finding => [finding.state, finding.claim])]), [["fail", [["fail", FIRST_FINDING.why], ["to consider", QUESTION.consider]]]]);
});

test("should give the grader the question beside the finding when a pair holds both", () => {
  // given
  const { content } = writeResultsOfTheDecision([FIRST_FINDING, QUESTION]);

  // when
  const questions = listResultsOfTheState(content, "to consider");

  // then
  assert.deepEqual(questions.map(({ target, checkId, claim }) => [target.ids, checkId, claim]), [[[CHECKOUT_FOLDER_ID], CHECK_ID, QUESTION.consider]]);
});

test("should hold 1 finding in the check result when decide gives 1 finding", () => {
  // when
  const { content } = writeResultsOfTheDecision(FIRST_FINDING);

  // then
  assert.equal(findResult(content, CHECK_ID, CHECKOUT_FOLDER_ID).findings.length, 1);
});

test("should stop when 1 object of the list holds a finding and a question", () => {
  // when
  const writeTheResults = () => writeResultsOfTheDecision([FIRST_FINDING, { ...SECOND_FINDING, ...QUESTION }]);

  // then
  assert.throws(writeTheResults, ResultsStop);
});

test("should keep a finding open when the decision answers another finding of the same check on the same abstraction", () => {
  // when
  const settled = settleByTheDecisions([{ id: "F1" }, { id: "F2" }], [{ resultId: "F1", decision: { reason: "known" } }]);

  // then
  assert.deepEqual(settled.open.map(({ id }) => id), ["F2"]);
});
