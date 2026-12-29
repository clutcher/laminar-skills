import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";
import {
  CREATE_TEST_ORDER_ID,
  EVALS_FOLDER,
  GET_ORDER_STATUS_ID,
  LIST_ORDERS_ID,
  RESET_SANDBOX_ID,
  SANDBOX_ID,
  SANDBOX_LINE,
  createCaseLineText,
  createCite,
  createConsideration,
  createConsiderationResult,
  createExpectedText,
  createFinding,
  createResult,
  writeTheDocumentCase,
  writeTheRunFolder,
} from "./documentCaseFixture.mjs";

const {
  CasePart,
  DocumentGradeStop,
  LineVerdict,
  SHIPPED_CHECKS_FOLDER,
  compareTheStageCosts,
  formatTheCountOfLinesNotGraded,
  formatTheGradeLine,
  formatThePartLine,
  formatTheRunLines,
  gradeTheResults,
  listPrintedLinesNotGraded,
} = await import(path.join(EVALS_FOLDER, "grade-document.mjs"));
const { readStageCostsFromTheTranscripts } = await import(path.join(EVALS_FOLDER, "stage-costs-of-a-run.mjs"));
const { readChecksOfTheFolder } = await import(path.join(EVALS_FOLDER, "../skills/review/scripts/checks/CheckFolder.mjs"));
const { CheckState } = await import(path.join(EVALS_FOLDER, "../skills/review/scripts/checks/check-result/CheckState.mjs"));

const readGradeOfTheLine = (graded, label) => graded.grades.find(grade => grade.caseLine.label === label);

const readVerdictOfTheLine = (graded, label) => readGradeOfTheLine(graded, label).verdict;

const gradeTheCaseOnTheRun = (runOptions, caseOptions) => gradeTheResults(writeTheDocumentCase(caseOptions), writeTheRunFolder(runOptions));

const createFailedRun = abstractionId => ({ results: [createResult({ abstractionId })], findings: [createFinding({ abstractionId })] });

const createSandboxCaseOptions = overrides => ({
  expectedText: createExpectedText(createCaseLineText({
    label: "E1",
    abstractionId: SANDBOX_ID,
    check: "Unnamed Part Failure",
    name: "Sandbox",
    section: "Sandbox",
    lines: SANDBOX_LINE,
    details: [RESET_SANDBOX_ID],
    missingPart: "the reset",
    ...overrides,
  })),
});

const createSandboxRun = detailIds => {
  const cites = detailIds.map(detailId => createCite(detailId, "innerAbstractions"));
  return {
    results: [createResult({ abstractionId: SANDBOX_ID, checkId: "UP/detailsAmongParts", failure: "Unnamed Part Failure", cites })],
    findings: [createFinding({ abstractionId: SANDBOX_ID, checkId: "UP/detailsAmongParts", failure: "Unnamed Part Failure", cites })],
  };
};

const createTwoPlaceCaseOptions = () => ({
  expectedText: createExpectedText([
    `### E1. \`${GET_ORDER_STATUS_ID}\`, \`${LIST_ORDERS_ID}\``,
    "",
    "- Check: Incomplete Mental Model",
    "- Name: `Get order status`, `List orders`",
    "- Section: `Resources`, `Resources`",
    "- Lines: 5, 6",
    "",
  ].join("\n")),
});

test("shouldKeepTheExpectedLineWhenItsPairHasAFailResult", () => {
  const graded = gradeTheCaseOnTheRun(createFailedRun(GET_ORDER_STATUS_ID));

  assert.equal(readVerdictOfTheLine(graded, "E1"), LineVerdict.KEPT);
  assert.equal(readGradeOfTheLine(graded, "E1").pairs[0].state, CheckState.FAIL);
});

test("shouldKeepTheExpectedLineWhenItsFailResultJoinedTheFindingOfAnotherCheck", () => {
  const graded = gradeTheCaseOnTheRun({ results: [createResult({ abstractionId: GET_ORDER_STATUS_ID, joinedInto: "F99" })] });

  assert.equal(readVerdictOfTheLine(graded, "E1"), LineVerdict.KEPT);
});

test("shouldMissTheExpectedLineWhenItsPairHasAPassResult", () => {
  const graded = gradeTheCaseOnTheRun({ results: [createResult({ abstractionId: GET_ORDER_STATUS_ID, state: CheckState.PASS })] });

  assert.equal(readVerdictOfTheLine(graded, "E1"), LineVerdict.MISSED);
});

test("shouldMissTheExpectedLineWhenTheRunHoldsNoRowOfItsPair", () => {
  const graded = gradeTheCaseOnTheRun({});

  assert.equal(readGradeOfTheLine(graded, "E1").pairs[0].state, "absent");
});

test("shouldMissTheExpectedLineAndNameTheStepWhenItsPairIsNotJudged", () => {
  const graded = gradeTheCaseOnTheRun({ results: [createResult({ abstractionId: GET_ORDER_STATUS_ID, state: CheckState.NOT_JUDGED, notCheckedReason: { cause: "an answer is missing", unansweredStepNames: ["whatEachStatementDoes"] } })] });

  assert.equal(readVerdictOfTheLine(graded, "E1"), LineVerdict.MISSED);
  assert.match(formatTheGradeLine(readGradeOfTheLine(graded, "E1")), /the pair is not judged: no answer of whatEachStatementDoes/);
});

test("shouldKeepTheLineOfAPartWhenTheFindingCitesExactlyItsDetails", () => {
  const graded = gradeTheCaseOnTheRun(createSandboxRun([RESET_SANDBOX_ID]), createSandboxCaseOptions());

  assert.equal(readVerdictOfTheLine(graded, "E1"), LineVerdict.KEPT);
});

test("shouldReportWrongDetailsWhenTheFindingCitesOneDetailMore", () => {
  const graded = gradeTheCaseOnTheRun(createSandboxRun([RESET_SANDBOX_ID, CREATE_TEST_ORDER_ID]), createSandboxCaseOptions());

  assert.equal(readVerdictOfTheLine(graded, "E1"), LineVerdict.WRONG_DETAILS);
  assert.match(formatTheGradeLine(readGradeOfTheLine(graded, "E1")), /expected part "the reset", the finding says/);
});

test("shouldKeepTheLineOfAPartWhenTheFindingCitesExactlyOneOfItsAcceptedDetailSets", () => {
  const caseOptions = createSandboxCaseOptions({ otherDetails: [RESET_SANDBOX_ID, CREATE_TEST_ORDER_ID] });

  const verdicts = [[RESET_SANDBOX_ID], [RESET_SANDBOX_ID, CREATE_TEST_ORDER_ID], [CREATE_TEST_ORDER_ID]].map(detailIds => readVerdictOfTheLine(gradeTheCaseOnTheRun(createSandboxRun(detailIds), caseOptions), "E1"));

  assert.deepEqual(verdicts, [LineVerdict.KEPT, LineVerdict.KEPT, LineVerdict.WRONG_DETAILS]);
});

test("shouldKeepTheLineWithTwoPlacesWhenOneFindingHoldsBoth", () => {
  const findings = [createFinding({ abstractionId: GET_ORDER_STATUS_ID, checkId: "IM/decisionInSeveralPlaces", failure: "Incomplete Mental Model", joinedAbstractionIds: [LIST_ORDERS_ID] })];

  const graded = gradeTheCaseOnTheRun({ findings }, createTwoPlaceCaseOptions());

  assert.equal(readVerdictOfTheLine(graded, "E1"), LineVerdict.KEPT);
});

test("shouldMissTheLineWithTwoPlacesWhenEachPlaceStandsInItsOwnFinding", () => {
  const abstractionIds = [GET_ORDER_STATUS_ID, LIST_ORDERS_ID];

  const graded = gradeTheCaseOnTheRun({
    results: abstractionIds.map(abstractionId => createResult({ abstractionId, checkId: "IM/decisionInSeveralPlaces", failure: "Incomplete Mental Model" })),
    findings: abstractionIds.map(abstractionId => createFinding({ abstractionId, checkId: "IM/decisionInSeveralPlaces", failure: "Incomplete Mental Model" })),
  }, createTwoPlaceCaseOptions());

  assert.equal(readVerdictOfTheLine(graded, "E1"), LineVerdict.MISSED);
});

test("shouldReportTheForbiddenLineHitWhenItsPairHasAFailResult", () => {
  const graded = gradeTheCaseOnTheRun(createFailedRun(LIST_ORDERS_ID));

  assert.equal(readVerdictOfTheLine(graded, "F1"), LineVerdict.HIT);
});

test("shouldReportTheForbiddenLineClearWhenItsPairHasAPassResult", () => {
  const graded = gradeTheCaseOnTheRun({ results: [createResult({ abstractionId: LIST_ORDERS_ID, state: CheckState.PASS })] });

  assert.equal(readVerdictOfTheLine(graded, "F1"), LineVerdict.CLEAR);
});

for (const [condition, results] of [
  ["IsAbsent", [createResult({ abstractionId: GET_ORDER_STATUS_ID, state: CheckState.PASS })]],
  ["IsNotJudged", [createResult({ abstractionId: LIST_ORDERS_ID, state: CheckState.NOT_JUDGED })]],
  ["IsNotAsked", [createResult({ abstractionId: LIST_ORDERS_ID, state: CheckState.NOT_ASKED })]],
]) {
  test(`shouldNotGradeTheForbiddenLineWhenItsPair${condition}`, () => {
    const graded = gradeTheCaseOnTheRun({ results });

    assert.equal(readGradeOfTheLine(graded, "F1"), undefined);
    assert.ok(graded.linesNotGraded.some(({ caseLine }) => caseLine.label === "F1"));
    assert.ok(listPrintedLinesNotGraded(graded.linesNotGraded, false).some(line => line.startsWith("NOT GRADED  F1 ")));
  });
}

test("shouldNotGradeTheAnyAbstractionLineWhenTheRunHoldsNoAnswer", () => {
  const graded = gradeTheCaseOnTheRun({ results: [createResult({ abstractionId: LIST_ORDERS_ID, state: CheckState.NOT_JUDGED })] });

  assert.equal(readGradeOfTheLine(graded, "F2"), undefined);
});

test("shouldOnlyCountAHeldOutLineWhenItIsNotGraded", () => {
  const graded = gradeTheCaseOnTheRun(createFailedRun(RESET_SANDBOX_ID));

  assert.equal(formatTheCountOfLinesNotGraded(graded.linesNotGraded, CasePart.HELD_OUT, graded.caseName), "1 line(s) not graded in the held-out part of bookshop-partner-api");
  assert.ok(!listPrintedLinesNotGraded(graded.linesNotGraded, false).some(line => line.includes("H-F1")));
});

test("shouldReportTheAnyAbstractionLineHitWhenAFailNamesAnAbstractionTheDocumentDoesNotState", () => {
  const graded = gradeTheCaseOnTheRun(createFailedRun("design:/cancel-every-order"));

  assert.equal(readVerdictOfTheLine(graded, "F2"), LineVerdict.HIT);
  assert.ok(formatTheRunLines(graded).includes("INVENTED  1 of 1 fail(s) name an abstraction that the document does not state"));
});

test("shouldPrintAFindingOnAPairWithNoLineAsUnlisted", () => {
  const graded = gradeTheCaseOnTheRun(createFailedRun(SANDBOX_ID));

  assert.ok(formatTheRunLines(graded).some(line => line.startsWith(`UNLISTED  PF/misleadingName ${SANDBOX_ID}: `)));
});

test("shouldReportTheHeldOutLinesApartFromTheRestWhenTheRunKeepsOnlyTheHeldOutFailure", () => {
  const graded = gradeTheCaseOnTheRun(createFailedRun(RESET_SANDBOX_ID));

  assert.equal(readGradeOfTheLine(graded, "H-E1").caseLine.part, CasePart.HELD_OUT);
  assert.equal(formatThePartLine(graded.grades, CasePart.HELD_OUT, graded.caseName), "1/1 lines passed in the held-out part of bookshop-partner-api, 1/1 planted failure(s) kept, 0 with wrong details");
  assert.equal(formatThePartLine(graded.grades, CasePart.REST, graded.caseName), "1/2 lines passed outside the held-out part of bookshop-partner-api, 0/1 planted failure(s) kept, 0 with wrong details");
});

test("shouldCountThePairsOfEachCheckByTheirState", () => {
  const results = [createResult({ abstractionId: GET_ORDER_STATUS_ID }), createResult({ abstractionId: LIST_ORDERS_ID, state: CheckState.NOT_ASKED })];

  const graded = gradeTheCaseOnTheRun({ results });

  assert.ok(formatTheRunLines(graded).includes("PAIRS  PF/misleadingName: 2 pair(s), 1 fail, 0 to consider, 0 pass, 0 not judged, 1 not asked, 50% not asked"));
});

test("shouldStopWhenTheResultsFileHoldsAnotherVersion", () => {
  assert.throws(() => gradeTheCaseOnTheRun({ version: 2 }), DocumentGradeStop);
});

test("shouldStopWhenTheRunFolderHoldsNoResultsFile", () => {
  assert.throws(() => gradeTheResults(writeTheDocumentCase(), createTemporaryFolder("laminar-document-empty-run-")), DocumentGradeStop);
});

const createQuestionCaseOptions = () => ({
  expectedText: createExpectedText(createCaseLineText({ label: "E1", abstractionId: GET_ORDER_STATUS_ID, name: "Get order status", section: "Resources", lines: 5, result: "to consider" })),
});

const createForbiddenQuestionCaseOptions = () => ({
  expectedText: createExpectedText().replace(`- Name: \`List orders\``, `- Result: to consider\n- Name: \`List orders\``),
});

const createRunWithAQuestion = abstractionId => ({ results: [createConsiderationResult({ abstractionId })], considerations: [createConsideration({ abstractionId })] });

test("shouldKeepTheExpectedQuestionWhenItsPairIsToConsider", () => {
  const graded = gradeTheCaseOnTheRun(createRunWithAQuestion(GET_ORDER_STATUS_ID), createQuestionCaseOptions());

  assert.equal(readVerdictOfTheLine(graded, "E1"), LineVerdict.KEPT);
});

test("shouldMissTheExpectedQuestionWhenItsPairHasAFailResult", () => {
  const graded = gradeTheCaseOnTheRun(createFailedRun(GET_ORDER_STATUS_ID), createQuestionCaseOptions());

  assert.equal(readVerdictOfTheLine(graded, "E1"), LineVerdict.MISSED);
});

test("shouldMissTheExpectedQuestionWhenItWasLeftToAFinding", () => {
  // the standing finding of the run is numbered after the 2 findings of the check results
  const joinedInto = "F3";
  const results = [createConsiderationResult({ abstractionId: GET_ORDER_STATUS_ID, joinedInto }), createResult({ abstractionId: LIST_ORDERS_ID })];

  const graded = gradeTheCaseOnTheRun({ results, findings: [createFinding({ abstractionId: LIST_ORDERS_ID })] }, createQuestionCaseOptions());

  assert.equal(readVerdictOfTheLine(graded, "E1"), LineVerdict.MISSED);
});

test("shouldKeepTheExpectedQuestionWhenItWasJoinedIntoAnotherQuestion", () => {
  const joinedInto = "F99";

  const graded = gradeTheCaseOnTheRun({ results: [createConsiderationResult({ abstractionId: GET_ORDER_STATUS_ID, joinedInto })] }, createQuestionCaseOptions());

  assert.equal(readVerdictOfTheLine(graded, "E1"), LineVerdict.KEPT);
});

test("shouldMissTheExpectedFindingWhenItsPairIsOnlyToConsider", () => {
  const graded = gradeTheCaseOnTheRun(createRunWithAQuestion(GET_ORDER_STATUS_ID));

  assert.equal(readVerdictOfTheLine(graded, "E1"), LineVerdict.MISSED);
});

test("shouldLeaveTheForbiddenLineClearWhenItsPairIsToConsider", () => {
  const graded = gradeTheCaseOnTheRun(createRunWithAQuestion(LIST_ORDERS_ID));

  assert.equal(readVerdictOfTheLine(graded, "F1"), LineVerdict.CLEAR);
});

test("shouldReportTheForbiddenLineHitWhenItForbidsTheQuestionAndItsPairIsToConsider", () => {
  const graded = gradeTheCaseOnTheRun(createRunWithAQuestion(LIST_ORDERS_ID), createForbiddenQuestionCaseOptions());

  assert.equal(readVerdictOfTheLine(graded, "F1"), LineVerdict.HIT);
});

test("shouldCountTheExpectedQuestionApartFromThePlantedFailures", () => {
  const graded = gradeTheCaseOnTheRun(createRunWithAQuestion(GET_ORDER_STATUS_ID), createQuestionCaseOptions());

  assert.ok(formatThePartLine(graded.grades, CasePart.REST, graded.caseName).endsWith("0/0 planted failure(s) kept, 0 with wrong details, 1/1 expected question(s) kept"));
});

test("shouldPrintAQuestionOnAPairWithNoLineAsUnlisted", () => {
  const graded = gradeTheCaseOnTheRun(createRunWithAQuestion(SANDBOX_ID));

  assert.ok(formatTheRunLines(graded).some(line => line.startsWith(`UNLISTED  PF/misleadingName ${SANDBOX_ID}, to consider: `)));
});

test("shouldStopWhenALineNamesAResultOutsideTheForm", () => {
  const expectedText = createExpectedText(createCaseLineText({ label: "E1", abstractionId: GET_ORDER_STATUS_ID, name: "Get order status", section: "Resources", lines: 5, result: "pass" }));

  assert.throws(() => gradeTheCaseOnTheRun({}, { expectedText }), DocumentGradeStop);
});

const createMeasuredStageCost = (stage, dollars) => ({ stage, agents: 1, dollars, newTokens: 0, outputTokens: 0, cacheReadTokens: 0, unmeasuredTurns: 0 });

const createPlannedStageCost = (stage, dollars) => ({ stage, calls: 1, dollars, model: "haiku" });

test("shouldShowTheCostPerPlantedFailureKeptWhenTheRunStaysInsideThePlan", () => {
  const planned = [createPlannedStageCost(1, 0.5), createPlannedStageCost(2, 0.5)];
  const measured = [createMeasuredStageCost(1, 0.25), createMeasuredStageCost(2, 0.75)];

  const compared = compareTheStageCosts(planned, measured, 2);

  assert.ok(compared.lines.includes("COST  total: planned $1.00, measured $1.00"));
  assert.ok(compared.lines.includes("COST  per planted failure kept: $0.50"));
  assert.equal(compared.overrunsThePlan, false);
});

test("shouldStopTheRunsWhenTheMeasuredCostPassesTwiceThePlan", () => {
  const compared = compareTheStageCosts([createPlannedStageCost(1, 1)], [createMeasuredStageCost(1, 2.5)], 1);

  assert.equal(compared.overrunsThePlan, true);
  assert.ok(compared.lines.some(line => line.startsWith("STOP  ")));
});

test("shouldReadThePlannedStageCostsFromTheFindingsFileOfTheRun", () => {
  const stageCosts = [createPlannedStageCost(1, 0.1)];

  const graded = gradeTheCaseOnTheRun({ stageCosts });

  assert.deepEqual(graded.plannedStageCosts, stageCosts);
});

const writeTheTranscript = (transcriptFolder, agentId, meta, entries) => {
  fs.writeFileSync(path.join(transcriptFolder, `agent-${agentId}.meta.json`), JSON.stringify(meta));
  fs.writeFileSync(path.join(transcriptFolder, `agent-${agentId}.jsonl`), entries.map(entry => JSON.stringify(entry)).join("\n"));
};

const createAssistantEntry = (requestId, usage) => ({ type: "assistant", requestId, message: { model: "claude-haiku-5-5", usage, content: [] } });

test("shouldReadTheStageOfEachQuestionCallFromItsLabelWhenEachRequestIsLoggedTwice", async () => {
  const transcriptFolder = createTemporaryFolder("laminar-document-transcripts-");
  const usage = { input_tokens: 0, cache_creation_input_tokens: 1_000, cache_read_input_tokens: 10_000, output_tokens: 100, output_tokens_details: {} };
  writeTheTranscript(transcriptFolder, "up1-which-are-together-1", { agentType: "laminar:abstraction-review-up1-which-are-together", description: `UP1 ${SANDBOX_ID}` }, [createAssistantEntry("request-1", usage), createAssistantEntry("request-1", usage)]);
  writeTheTranscript(transcriptFolder, "up2-whether-each-is-a-direct-part-1", { agentType: "laminar:abstraction-review-up2-whether-each-is-a-direct-part", description: `UP2 ${SANDBOX_ID}` }, [createAssistantEntry("request-2", usage)]);
  writeTheTranscript(transcriptFolder, "extract-1", { agentType: "laminar:abstraction-review-ea3-which-things-are-named", description: "EA3 1" }, [createAssistantEntry("request-3", usage)]);
  writeTheTranscript(transcriptFolder, "other-1", { agentType: "laminar:review-judge-simplicity-method", description: "judge" }, [createAssistantEntry("request-4", usage)]);

  const measured = readStageCostsFromTheTranscripts([transcriptFolder], await readChecksOfTheFolder(SHIPPED_CHECKS_FOLDER));

  assert.deepEqual(measured.stageCosts.map(stageCost => [stageCost.stage, stageCost.agents, stageCost.newTokens]), [["text-1", 1, 1_100], [1, 2, 2_200]]);
  assert.deepEqual(measured.agentsOfNoStage, ["agent-other-1.meta.json"]);
});

test("should not count a finding that a verdict rejects", () => {
  // given
  const verdicts = [{ resultId: "F2", ruling: "reject", fact: "line 3 names it" }];
  const runFolder = writeTheRunFolder({ ...createFailedRun(GET_ORDER_STATUS_ID), verdicts });

  // when
  const { failCount, unlistedFindings, grades } = gradeTheResults(writeTheDocumentCase(), runFolder);

  // then
  assert.deepEqual([failCount, unlistedFindings.length, grades.filter(({ verdict }) => verdict === LineVerdict.BROKEN).length], [0, 0, 0]);
});
