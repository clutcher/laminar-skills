import fs from "node:fs";
import path from "node:path";
import { writeFilesOfTheRun } from "./decided-run-fixture.mjs";
import { scripts } from "./judged-code-fixture.mjs";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const { writeReportOfTheReview } = await import(path.join(scripts, "review/render/ReportOfTheReview.mjs"));

const DECISION_JUDGE = "judge-simplicity-decision";

const PREVENTION_JUDGE = "judge-correctness-prevention";

const readJudgeType = (checkId, { scale }) => {
  if (checkId === "S1") return DECISION_JUDGE;
  return checkId.startsWith("CP") ? PREVENTION_JUDGE : `judge-simplicity-${scale === "system" ? "module" : scale}`;
};

const RESULT_ROLE_BY_JUDGE_MAP = { [DECISION_JUDGE]: "simplicityDecision", [PREVENTION_JUDGE]: "correctnessPrevention", "judge-simplicity-method": "simplicityMethod", "judge-simplicity-class": "simplicityClass", "judge-simplicity-module": "simplicityModule", "judge-simplicity-variable": "simplicityVariable" };

const createJudgeCall = ({ checkId, code }, order) => ({ id: `U${order + 1}`, judgeType: readJudgeType(checkId, code), checkIds: [checkId], target: { ids: [code.id] } });

const createCheckResult = ({ checkId, code, shownName, line, text, summary }, judgeCall, order) => {
  const place = { source: code.file, ...(line === undefined ? {} : { fromLine: line, toLine: line }) };
  const target = { ids: [code.id] };
  return {
    checkId: `${checkId}/${RESULT_ROLE_BY_JUDGE_MAP[judgeCall.judgeType]}`, target,
    findings: [{
      id: `F${order + 1}`, checkId: `${checkId}/${judgeCall.judgeType}`, failure: checkId, target, state: "fail", claim: summary, confidence: "high", inChange: true,
      reportedAt: { place, shownName, recordId: code.id }, citations: [{ field: "evidence", place, text }], joinedRecordIds: [], judgeAnswer: { judgeCallId: judgeCall.id, checkId },
    }],
    steps: { judge: { state: "answered", calls: [{ answer: { findings: [{ check: checkId, confidence: "high", summary, evidence: [{ file: code.file, lines: [line ?? 0] }] }] } }] } },
  };
};

/**
 * Writes the report of a run on the codes, whose judges gave 1 finding each.
 * @param findings { checkId, code, shownName, line?, text, summary }
 * @param decided the decisions of the decided review file, or undefined where no such file is given
 */
export function writeReportWithDecisions({ codes, findings, decided, fileFields = {}, reviewedRevisions, mode, writeBesideTheFile = () => {} }) {
  const folder = createTemporaryFolder("decided-report-");
  const runFolder = path.join(folder, "run");
  fs.mkdirSync(runFolder);
  const judgeCalls = findings.map(createJudgeCall);
  writeFilesOfTheRun(runFolder, codes, { judgeCalls, mode });
  const decidedReviewFile = path.join(folder, "decided-review.json");
  if (decided !== undefined) fs.writeFileSync(decidedReviewFile, JSON.stringify({ plan: 2, baseCommit: "a1", planCommit: "b2", decided, overrides: [], ...fileFields }));
  writeBesideTheFile(folder);
  const results = { checkResults: findings.map((finding, order) => createCheckResult(finding, judgeCalls[order], order)), joinedFindings: [], refutationAttempts: findings.map((_, order) => ({ resultId: `F${order + 1}`, isRefuted: false, line: "1", reason: "The code holds it." })) };
  const written = writeReportOfTheReview(runFolder, { results, decidedReviewFile: decided === undefined ? undefined : decidedReviewFile, reviewedRevisions });
  const readReport = name => fs.readFileSync(path.join(runFolder, name), "utf8");
  return { runFolder, written, review: readReport("review.md"), evidence: readReport("review-evidence.md"), sarif: JSON.parse(readReport("review.sarif")) };
}
