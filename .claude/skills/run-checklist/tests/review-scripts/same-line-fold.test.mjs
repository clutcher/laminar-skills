import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { MergeStep } = await import(path.join(scripts, "review/merge/MergeStep.mjs"));
const { RenderStep } = await import(path.join(scripts, "review/render/RenderStep.mjs"));
const { SettledFindings } = await import(path.join(scripts, "review/render/verdicts/SettledFindings.mjs"));
const { formatCodeUnderReviewText } = await import(path.join(scripts, "review/prepare/formats/CodeUnderReviewText.mjs"));
const { readJudgeType } = await import(path.join(scripts, "checks/JudgeType.mjs"));

const LOAN_DESK_FILE = "library/src/main/java/com/example/library/loans/LoanDesk.java";

const LOAN_DESK_LINES = [
  "30: Loan createLoan(Member member, Book book) {",
  "31: auditLog.write(\"loan created for \" + member.id());",
  "32: return new Loan(member, book, clock.today());",
  "33: }",
];

const CREATE_LOAN = "LoanDesk#createLoan";
const RETURN_LOAN = "LoanDesk#returnLoan";

const THE_LOG_LINE = 31;
const THE_RETURN_LINE = 32;

const CREATE_LOAN_UNDER_REVIEW = {
  id: "U1",
  abstractionId: "A1",
  displayName: CREATE_LOAN,
  name: "createLoan",
  enclosing: "LoanDesk",
  path: LOAN_DESK_FILE,
  lines: null,
  scale: "METHOD",
  track: "SIMPLICITY",
  judgeType: readJudgeType({ track: "SIMPLICITY", scale: "METHOD" }),
  checks: ["S2", "S5", "S6"].map(check => ({ id: check, name: check, fields: [] })),
};

const LOG_WRITE_UNDER_THE_NAME = "createLoan also writes the audit log, which its name never predicts.";
const LOG_WRITE_AS_AN_UNNAMED_PART = "The audit log write is a detail of a logging part that createLoan never names.";

const simplicityFinding = (check, summary, confidence, fields) => ({
  codeUnderReviewId: "U1",
  check,
  abstraction: { scale: "METHOD", name: "createLoan", displayName: CREATE_LOAN, enclosing: "LoanDesk" },
  displayName: CREATE_LOAN,
  scale: "METHOD",
  file: LOAN_DESK_FILE,
  line: THE_LOG_LINE,
  summary,
  evidence: [{ file: LOAN_DESK_FILE, lines: [THE_LOG_LINE] }],
  confidence,
  whatWouldConfirm: confidence === "high" ? "" : "whether every caller expects the audit entry",
  ...fields,
});

const LOG_WRITE_S2 = simplicityFinding("S2", LOG_WRITE_UNDER_THE_NAME, "moderate");
const LOG_WRITE_S5 = simplicityFinding("S5", LOG_WRITE_AS_AN_UNNAMED_PART, "low");

const runFolderWith = findings => {
  const folder = createTemporaryFolder("laminar-same-line-fold-test-");
  fs.mkdirSync(path.join(folder, "returns"), { recursive: true });
  fs.mkdirSync(path.join(folder, "code-under-review"), { recursive: true });
  fs.writeFileSync(path.join(folder, "review-abstractions.json"), JSON.stringify({
    mode: "REPOSITORY",
    modeReason: "the tree holds every path of the change",
    counts: { files: 1, abstractions: 1 },
    excluded: [],
    abstractions: [{ id: "A1", path: LOAN_DESK_FILE, children: [], slice: { need: "OWN", sections: [{ section: "ownLines", lines: LOAN_DESK_LINES }] } }],
    abstractionsOfTheChange: [],
  }));
  fs.writeFileSync(path.join(folder, "prepare.json"), JSON.stringify({ mode: "REPOSITORY", target: "/tmp/laminar-review/target", notAnswered: [], counts: { codeUnderReview: 1 }, codeUnderReview: [CREATE_LOAN_UNDER_REVIEW] }));
  fs.writeFileSync(path.join(folder, `code-under-review/U1-${CREATE_LOAN_UNDER_REVIEW.judgeType}.md`), formatCodeUnderReviewText({ ...CREATE_LOAN_UNDER_REVIEW, slice: { sections: [{ section: "ownLines", lines: LOAN_DESK_LINES }] } }));
  fs.writeFileSync(path.join(folder, "returns", "possible-findings.json"), JSON.stringify({ findings, notRun: [] }));
  fs.writeFileSync(path.join(folder, "returns", "verdicts.json"), JSON.stringify({ verifierVerdict: "The change adds a loan desk. It creates loans.", verdicts: [] }));
  return folder;
};

const renderTheRun = findings => {
  const folder = runFolderWith(findings);
  new MergeStep(folder, path.join(folder, "returns", "possible-findings.json")).run().writeTo();
  const written = new RenderStep(folder, path.join(folder, "returns", "verdicts.json")).run().writeTo();
  return {
    written,
    evidence: fs.readFileSync(path.join(folder, "review-evidence.md"), "utf8"),
    sarif: JSON.parse(fs.readFileSync(path.join(folder, "review.sarif"), "utf8")),
  };
};

const settleTheItems = groups => new SettledFindings(groups.map((possibleFindings, order) => ({ id: `G${order + 1}`, possibleFindings })), new Map());

const listKeptChecks = settled => settled.kept.map(finding => (finding.combined ? finding.combined.checks.join("+") : finding.check));

test("should write 1 SARIF result with both rule ids and the lower confidence when S2 and S5 name the same line of 1 abstraction", () => {
  // given
  const findings = [LOG_WRITE_S2, LOG_WRITE_S5];

  // when
  const out = renderTheRun(findings);

  // then
  const results = out.sarif.runs[0].results;
  assert.equal(results.length, 1);
  assert.equal(results[0].ruleId, "S2");
  assert.deepEqual(results[0].properties.rule_ids, ["S2", "S5"]);
  assert.equal(results[0].properties.confidence, "low");
  assert.equal(results[0].properties.what_would_confirm, "whether every caller expects the audit entry");
  assert.equal(results[0].locations[0].physicalLocation.region.startLine, THE_LOG_LINE);
  assert.equal(out.written.counts.kept, 1);
});

test("should keep the evidence of S2 and S5 under 1 entry that says they were combined at the same line", () => {
  // given
  const findings = [LOG_WRITE_S2, LOG_WRITE_S5];

  // when
  const out = renderTheRun(findings);

  // then
  assert.ok(out.evidence.includes("Combined at the same line: S2 Prediction Failure / S5 Unnamed Part Failure"));
  assert.ok(out.evidence.includes(LOG_WRITE_UNDER_THE_NAME));
  assert.ok(out.evidence.includes(LOG_WRITE_AS_AN_UNNAMED_PART));
  assert.doesNotMatch(out.evidence, /Combined by the verifier/);
});

test("should keep S2 and S5 apart when they name different lines of 1 abstraction", () => {
  // given
  const s5OnTheReturnLine = { ...LOG_WRITE_S5, line: THE_RETURN_LINE };

  // when
  const settled = settleTheItems([[LOG_WRITE_S2, s5OnTheReturnLine]]);

  // then
  assert.deepEqual(listKeptChecks(settled), ["S2", "S5"]);
});

test("should keep S2 and S1 apart when they name the same line of 1 abstraction", () => {
  // given
  const s1OnTheLogLine = { ...LOG_WRITE_S5, check: "S1" };

  // when
  const settled = settleTheItems([[LOG_WRITE_S2, s1OnTheLogLine]]);

  // then
  assert.deepEqual(listKeptChecks(settled).sort(), ["S1", "S2"]);
});

test("should keep S2 and S5 apart when they name the same line of 2 abstractions", () => {
  // given
  const s5OnReturnLoan = { ...LOG_WRITE_S5, codeUnderReviewId: "U2", displayName: RETURN_LOAN };

  // when
  const settled = settleTheItems([[LOG_WRITE_S2, s5OnReturnLoan]]);

  // then
  assert.deepEqual(listKeptChecks(settled), ["S2", "S5"]);
});

test("should keep S2 and S5 apart when only 1 of them is an item to consider", () => {
  // given
  const s5ToConsider = { ...LOG_WRITE_S5, consider: "Should the audit log write move to a caller?" };

  // when
  const settled = settleTheItems([[LOG_WRITE_S2, s5ToConsider]]);

  // then
  assert.deepEqual(listKeptChecks(settled), ["S2"]);
  assert.deepEqual(settled.considered.map(finding => finding.check), ["S5"]);
});
