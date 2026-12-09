import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const SCRIPT = path.join(path.dirname(new URL(import.meta.url).pathname), "../scripts/suite-compare.mjs");
const REPOSITORY = spawnSync("git", ["rev-parse", "--show-toplevel"], { cwd: path.dirname(SCRIPT), encoding: "utf8" }).stdout.trim();

const LATE_FEE_EXPECTATION = `# late-fee-rule

1. Method \`calculateLateFee\` in \`LoanCharges\`
   - Prediction Failure

## Must not appear

Method \`LoanCharges#renewLoan\`, Prediction Failure
Method \`LoanCharges#closeAccount\`, Unnamed Part Failure
`;

const BOARDING_EXPECTATION = `# boarding-pass

## Must not appear

Method \`BoardingPassIssuer#issueBoardingPasses\`, Prediction Failure
`;

const LATE_FEE_FINDING = `1. Method \`calculateLateFee\` in \`LoanCharges\`
   - Prediction Failure: The name predicts a fee, but the method also sends a reminder.
   - Confidence: High.
`;

const RENEW_LOAN_FINDING = `2. Method \`renewLoan\` in \`LoanCharges\`
   - Prediction Failure: The name predicts a renewal, but the method also charges a fee.
   - Confidence: High.
`;

const BOARDING_FINDING = `1. Method \`issueBoardingPasses\` in \`BoardingPassIssuer\`
   - Prediction Failure: The name predicts passes, but the method also books seats.
   - Confidence: High.
`;

const reviewOf = findings => `# Review\n\n## Simplicity\n\n${findings.join("\n")}\n## Limits\n\nNone.\n`;

const LATE_FEE_PREPARED = {
  codeUnderReview: [{ id: "U1", judgeType: "judge-simplicity-method", displayName: "LoanCharges#renewLoan", abstractionId: "A3", checks: [{ id: "S2" }, { id: "S5" }] }],
  scriptFindings: [],
};

const LATE_FEE_ABSTRACTIONS = {
  abstractions: [{ id: "A1", scale: "CLASS", name: "LoanCharges", displayName: "LoanCharges", children: [
    { id: "A2", scale: "METHOD", name: "calculateLateFee", enclosingTypeName: "LoanCharges", displayName: "LoanCharges#calculateLateFee" },
    { id: "A3", scale: "METHOD", name: "renewLoan", enclosingTypeName: "LoanCharges", displayName: "LoanCharges#renewLoan" },
  ] }],
};

let workspace;

before(() => { workspace = fs.mkdtempSync(path.join(os.tmpdir(), "suite-compare-")); });

after(() => { fs.rmSync(workspace, { recursive: true, force: true }); });

function writeFile(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

function writeCase(casesFolder, caseName, expectation) {
  writeFile(path.join(casesFolder, caseName, "expected.md"), expectation);
}

function writeRun(suiteFolder, caseName, { findings, codeUnderReview, prepared, abstractions }, caseFolder = caseName) {
  const runFolder = path.join(suiteFolder, "runs/rep-1", caseFolder);
  writeFile(path.join(runFolder, "review.md"), reviewOf(findings));
  writeFile(path.join(runFolder, "code-under-review/U1-judge-simplicity-method.md"), `### U1 LoanCharges#renewLoan\nRepository root: ${suiteFolder}/fixtures/${caseFolder}\n${codeUnderReview}\n`);
  if (prepared) writeFile(path.join(runFolder, "prepare.json"), JSON.stringify(prepared));
  if (abstractions) writeFile(path.join(runFolder, "review-abstractions.json"), JSON.stringify(abstractions));
}

function buildSuites(name, oldRuns, newRuns) {
  const root = path.join(workspace, name);
  const casesFolder = path.join(root, "cases");
  writeCase(casesFolder, "late-fee-rule", LATE_FEE_EXPECTATION);
  writeCase(casesFolder, "boarding-pass", BOARDING_EXPECTATION);
  for (const [suiteName, runs] of [["eval-old", oldRuns], ["eval-new", newRuns]]) {
    for (const [caseName, run] of Object.entries(runs)) writeRun(path.join(root, suiteName), caseName, run);
  }
  return { casesFolder, oldSuite: path.join(root, "eval-old"), newSuite: path.join(root, "eval-new") };
}

// The new suite names its run folders case-NN in the sorted order of its cases, and case-map.json joins each to its case.
function buildSuitesWithACaseMapInTheNewSuite(name, oldRuns, newRuns) {
  const suites = buildSuites(name, oldRuns, {});
  const caseNamesByFolderMap = {};
  Object.keys(newRuns).sort().forEach((caseName, index) => { caseNamesByFolderMap[`case-0${index + 1}`] = caseName; });
  for (const [caseFolder, caseName] of Object.entries(caseNamesByFolderMap)) writeRun(suites.newSuite, caseName, newRuns[caseName], caseFolder);
  writeFile(path.join(suites.newSuite, "case-map.json"), JSON.stringify(caseNamesByFolderMap));
  return suites;
}

function compare(suites, ...extraArguments) {
  const finished = spawnSync("node", [SCRIPT, "--old", suites.oldSuite, "--new", suites.newSuite, "--repository", REPOSITORY, "--cases", suites.casesFolder, ...extraArguments], { encoding: "utf8" });
  return { status: finished.status, output: finished.stdout, rowOf: caseName => finished.stdout.split("\n").find(line => line.startsWith(`${caseName} `)) || "" };
}

const lateFeeRun = (findings, codeUnderReview = "LoanCharges#renewLoan: 12 lines") => ({ findings, codeUnderReview, prepared: LATE_FEE_PREPARED, abstractions: LATE_FEE_ABSTRACTIONS });
const cleanBoardingRun = { findings: [], codeUnderReview: "BoardingPassIssuer#issueBoardingPasses: 8 lines" };

test("shouldReportTheExpectedItemThatNewlyFailsWhenTheNewSuiteMissesTheLateFee", () => {
  // given
  const suites = buildSuites("newly-failing", { "late-fee-rule": lateFeeRun([LATE_FEE_FINDING]), "boarding-pass": cleanBoardingRun }, { "late-fee-rule": lateFeeRun([]), "boarding-pass": cleanBoardingRun });

  // when
  const compared = compare(suites);

  // then
  assert.match(compared.rowOf("late-fee-rule"), /pass\s+fail\s+same/);
  assert.match(compared.output, /newly failing expected: Method calculateLateFee in LoanCharges, Prediction Failure/);
  assert.equal(compared.status, 0);
});

test("shouldReportTheForbiddenItemThatNewlyAppearsWhenTheNewSuiteRaisesItOnTheBoardingPass", () => {
  // given
  const suites = buildSuites("new-forbidden", { "late-fee-rule": lateFeeRun([LATE_FEE_FINDING]), "boarding-pass": cleanBoardingRun }, { "late-fee-rule": lateFeeRun([LATE_FEE_FINDING]), "boarding-pass": { ...cleanBoardingRun, findings: [BOARDING_FINDING] } });

  // when
  const compared = compare(suites);

  // then
  assert.match(compared.rowOf("boarding-pass"), /pass\s+fail/);
  assert.match(compared.output, /new forbidden: Method BoardingPassIssuer#issueBoardingPasses, Prediction Failure/);
});

test("shouldReportTheForbiddenItemThatStoppedWhenTheOldSuiteRaisedTheRenewalAndTheNewDoesNot", () => {
  // given
  const suites = buildSuites("stopped", { "late-fee-rule": lateFeeRun([LATE_FEE_FINDING, RENEW_LOAN_FINDING]), "boarding-pass": cleanBoardingRun }, { "late-fee-rule": lateFeeRun([LATE_FEE_FINDING]), "boarding-pass": cleanBoardingRun });

  // when
  const compared = compare(suites);

  // then
  assert.match(compared.rowOf("late-fee-rule"), /fail\s+pass/);
  assert.match(compared.output, /stopped, forbidden raised before: Method LoanCharges#renewLoan, Prediction Failure/);
});

test("shouldReportTheExpectedItemThatStoppedWhenTheNewSuiteNoLongerFindsTheLateFee", () => {
  // given
  const suites = buildSuites("stopped-expected", { "late-fee-rule": lateFeeRun([LATE_FEE_FINDING]), "boarding-pass": cleanBoardingRun }, { "late-fee-rule": lateFeeRun([]), "boarding-pass": cleanBoardingRun });

  // when
  const compared = compare(suites);

  // then
  assert.match(compared.output, /stopped, expected found before: Method calculateLateFee in LoanCharges, Prediction Failure/);
});

test("shouldMarkTheCodeUnderReviewChangedWhenTheNewSuiteWroteOtherLinesForTheLateFeeCase", () => {
  // given
  const suites = buildSuites("changed-code", { "late-fee-rule": lateFeeRun([LATE_FEE_FINDING]), "boarding-pass": cleanBoardingRun }, { "late-fee-rule": lateFeeRun([LATE_FEE_FINDING], "LoanCharges#renewLoan: 14 lines"), "boarding-pass": cleanBoardingRun });

  // when
  const compared = compare(suites);

  // then
  assert.match(compared.rowOf("late-fee-rule"), /changed \(1 file\(s\)\)/);
  assert.match(compared.rowOf("boarding-pass"), /same$/);
});

test("shouldListTheClosedAccountLineAsDeadWhenNoRunRaisedItAndNoJudgeIsAskedAboutIt", () => {
  // given
  const suites = buildSuites("dead-line", { "late-fee-rule": lateFeeRun([LATE_FEE_FINDING]), "boarding-pass": cleanBoardingRun }, { "late-fee-rule": lateFeeRun([LATE_FEE_FINDING]), "boarding-pass": cleanBoardingRun });

  // when
  const compared = compare(suites);

  // then
  assert.match(compared.output, /late-fee-rule: Method LoanCharges#closeAccount, Unnamed Part Failure: never raised, and no code under review asks S5 about it/);
  assert.doesNotMatch(compared.output, /late-fee-rule: Method LoanCharges#renewLoan, Prediction Failure: never raised/);
});

test("shouldPrintTheSummaryAfterTheCaseTableWhenBothSuitesAreGraded", () => {
  // given
  const suites = buildSuites("summary", { "late-fee-rule": lateFeeRun([LATE_FEE_FINDING]), "boarding-pass": cleanBoardingRun }, { "late-fee-rule": lateFeeRun([]), "boarding-pass": cleanBoardingRun });

  // when
  const compared = compare(suites);

  // then
  const lines = compared.output.trim().split("\n");
  assert.equal(lines.at(-1), "Summary: eval-old 2/2 pass, eval-new 1/2 pass, difference -1, within 3 of the old; 1 case(s) newly fail");
  assert.ok(lines.findIndex(line => line.startsWith("late-fee-rule ")) < lines.length - 1);
});

test("shouldExitWithOneWhenACaseNewlyFailsAndTheFailFlagIsGiven", () => {
  // given
  const suites = buildSuites("fail-flag", { "late-fee-rule": lateFeeRun([LATE_FEE_FINDING]), "boarding-pass": cleanBoardingRun }, { "late-fee-rule": lateFeeRun([]), "boarding-pass": cleanBoardingRun });

  // when
  const compared = compare(suites, "--fail-on-new-failure");

  // then
  assert.equal(compared.status, 1);
});

test("shouldFindTheRunOfEachCaseThroughTheCaseMapWhenTheNewSuiteNamesItsRunFoldersCaseNN", () => {
  // given
  const suites = buildSuitesWithACaseMapInTheNewSuite("case-map", { "late-fee-rule": lateFeeRun([LATE_FEE_FINDING]), "boarding-pass": cleanBoardingRun }, { "late-fee-rule": lateFeeRun([]), "boarding-pass": cleanBoardingRun });

  // when
  const compared = compare(suites);

  // then
  assert.match(compared.rowOf("late-fee-rule"), /pass\s+fail\s+same/);
  assert.match(compared.rowOf("boarding-pass"), /pass\s+pass\s+same/);
  assert.equal(compared.output.trim().split("\n").at(-1), "Summary: eval-old 2/2 pass, eval-new 1/2 pass, difference -1, within 3 of the old; 1 case(s) newly fail");
});
