import test from "node:test";
import assert from "node:assert/strict";
import { answerTheReview } from "./answered-review-fixture.mjs";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";
import { removeScratchRepositories } from "./scratch-change.mjs";
import { createGroupOfAll, settleTheFindings } from "./settled-findings-fixture.mjs";

test.after(removeScratchRepositories);

const LOAN_DESK_FILE = "library/src/main/java/com/example/library/loans/LoanDesk.java";

const LINES_BEFORE_THE_METHOD = [
  "package com.example.library.loans;", "", "public class LoanDesk {", "    private final AuditLog auditLog;", "    private final Clock clock;", "",
  "    public LoanDesk(AuditLog auditLog, Clock clock) {", "        this.auditLog = auditLog;", "        this.clock = clock;", "    }",
];

const LINE_OF_THE_METHOD = 30;

const LOAN_DESK = [
  ...LINES_BEFORE_THE_METHOD,
  ...Array(LINE_OF_THE_METHOD - 1 - LINES_BEFORE_THE_METHOD.length).fill(""),
  "    Loan createLoan(Member member, Book book) {",
  "        auditLog.write(\"loan created for \" + member.id());",
  "        return new Loan(member, book, clock.today());",
  "    }",
  "}",
];

const CREATE_LOAN = "LoanDesk#createLoan";
const RETURN_LOAN = "LoanDesk#returnLoan";

const THE_LOG_LINE = 31;
const THE_RETURN_LINE = 32;

const METHOD_JUDGE = "judge-simplicity-method";

const LOG_WRITE_UNDER_THE_NAME = "createLoan also writes the audit log, which its name never predicts.";
const LOG_WRITE_AS_AN_UNNAMED_PART = "The audit log write is a detail of a logging part that createLoan never names.";

const simplicityFinding = (check, summary, confidence) => ({
  check,
  summary,
  evidence: [{ file: LOAN_DESK_FILE, lines: [THE_LOG_LINE] }],
  confidence,
  whatWouldConfirm: confidence === "high" ? "" : "whether every caller expects the audit entry",
});

const LOG_WRITE_S2 = simplicityFinding("S2", LOG_WRITE_UNDER_THE_NAME, "moderate");
const LOG_WRITE_S5 = simplicityFinding("S5", LOG_WRITE_AS_AN_UNNAMED_PART, "low");

const renderTheRun = findings => {
  const planned = planTheReviewOfAChange({ "README.md": ["library"] }, { [LOAN_DESK_FILE]: LOAN_DESK }, { judges: [METHOD_JUDGE] });
  const { id: judgeCallId } = planned.findJudgeCall(METHOD_JUDGE, CREATE_LOAN);
  return answerTheReview(planned, { findings: findings.map(finding => ({ ...finding, judgeCallId })) });
};

// A finding as it stands after the judges, on 1 line of 1 abstraction.
const settledFindingOf = ({ check, summary, confidence, whatWouldConfirm }, { line = THE_LOG_LINE, shownName = CREATE_LOAN, ...fields } = {}) => ({
  checkId: check, summary, confidence, whatWouldConfirm, scale: "method", file: LOAN_DESK_FILE, line, shownName, judgeCallId: `the call of ${shownName}`, ...fields,
});

const settleTheItems = findings => settleTheFindings(createGroupOfAll(findings));

const listKeptChecks = settled => settled.kept.map(finding => (finding.combined ? finding.combined.checkIds.join("+") : finding.checkId));

test("should write 1 SARIF result with both rule ids and the lower confidence when S2 and S5 name the same line of 1 abstraction", async () => {
  // given
  const findings = [LOG_WRITE_S2, LOG_WRITE_S5];

  // when
  const out = await renderTheRun(findings);

  // then
  const results = out.sarif.runs[0].results;
  assert.equal(results.length, 1);
  assert.equal(results[0].ruleId, "S2");
  assert.deepEqual(results[0].properties.rule_ids, ["S2", "S5"]);
  assert.equal(results[0].properties.confidence, "low");
  assert.equal(results[0].properties.what_would_confirm, "whether every caller expects the audit entry");
  assert.equal(results[0].locations[0].physicalLocation.region.startLine, THE_LOG_LINE);
  assert.equal(out.counts.kept, 1);
});

test("should keep the evidence of S2 and S5 under 1 entry that says they were combined at the same line", async () => {
  // given
  const findings = [LOG_WRITE_S2, LOG_WRITE_S5];

  // when
  const out = await renderTheRun(findings);

  // then
  assert.ok(out.evidence.includes("Combined at the same line: S2 Prediction Failure / S5 Unnamed Part Failure"));
  assert.ok(out.evidence.includes(LOG_WRITE_UNDER_THE_NAME));
  assert.ok(out.evidence.includes(LOG_WRITE_AS_AN_UNNAMED_PART));
  assert.doesNotMatch(out.evidence, /Combined by the verifier/);
});

test("should keep S2 and S5 apart when they name different lines of 1 abstraction", () => {
  // given
  const s5OnTheReturnLine = settledFindingOf(LOG_WRITE_S5, { line: THE_RETURN_LINE });

  // when
  const settled = settleTheItems([settledFindingOf(LOG_WRITE_S2), s5OnTheReturnLine]);

  // then
  assert.deepEqual(listKeptChecks(settled), ["S2", "S5"]);
});

test("should keep S2 and S1 apart when they name the same line of 1 abstraction", () => {
  // given
  const s1OnTheLogLine = settledFindingOf({ ...LOG_WRITE_S5, check: "S1" });

  // when
  const settled = settleTheItems([settledFindingOf(LOG_WRITE_S2), s1OnTheLogLine]);

  // then
  assert.deepEqual(listKeptChecks(settled).sort(), ["S1", "S2"]);
});

test("should keep S2 and S5 apart when they name the same line of 2 abstractions", () => {
  // given
  const s5OnReturnLoan = settledFindingOf(LOG_WRITE_S5, { shownName: RETURN_LOAN });

  // when
  const settled = settleTheItems([settledFindingOf(LOG_WRITE_S2), s5OnReturnLoan]);

  // then
  assert.deepEqual(listKeptChecks(settled), ["S2", "S5"]);
});

test("should keep S2 and S5 apart when only 1 of them is an item to consider", () => {
  // given
  const s5ToConsider = settledFindingOf(LOG_WRITE_S5, { consider: "Should the audit log write move to a caller?" });

  // when
  const settled = settleTheItems([settledFindingOf(LOG_WRITE_S2), s5ToConsider]);

  // then
  assert.deepEqual(listKeptChecks(settled), ["S2"]);
  assert.deepEqual(settled.considered.map(finding => finding.checkId), ["S5"]);
});
