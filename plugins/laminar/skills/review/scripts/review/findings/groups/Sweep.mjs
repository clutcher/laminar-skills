import { JudgedCode } from "../JudgedCode.mjs";
import { readNameOfTheJudgeCall } from "../names/NameOfTheJudgeCall.mjs";

const createKey = (judgeCallId, checkId) => `${judgeCallId}|${checkId}`;

export const formatSweepWords = sweep =>
  `${sweep.selected} check(s), ${sweep.withAFinding} finished with a finding, ${sweep.noFindingByAJudge + sweep.noFindingByTheScreen} finished with no finding (${sweep.noFindingByAJudge} by a judge, ${sweep.noFindingByTheScreen} by the screen), ${sweep.failed} failed${sweep.notJudgedChecks.length > 0 ? `, ${sweep.notJudgedChecks.length} not judged` : ""}`;

const listChecksOfTheJudges = given => given.runFacts.judgeCalls.flatMap(judgeCall => {
  const shownName = readNameOfTheJudgeCall(new JudgedCode(judgeCall, given));
  return judgeCall.checkIds.map(checkId => ({ judgeCallId: judgeCall.id, checkId, shownName }));
});

const createCheckWithItsReason = ({ closed, isFound, ...check }) => ({ ...check, reason: closed.reason || "not stated" });

// Counts what became of each check that the review asked: a finding, no finding by a judge or by the screen, no answer, or not judged. closedChecks holds { judgeCallId, checkId, field?, isUnknown?, reason? } of each check that no judge answered, with a field where the screen closed it, and isUnknown where no I/O rule says whether a judge must read it.
export function createSweep(given, foundByTheScript, closedChecks, findings) {
  const foundKeys = new Set(findings.map(({ judgeCallId, checkId, scriptCheck, id }) => createKey(scriptCheck === undefined ? judgeCallId : id, checkId)));
  const closedByKeyMap = new Map(closedChecks.map(closed => [createKey(closed.judgeCallId, closed.checkId), closed]));
  const asked = [...listChecksOfTheJudges(given), ...foundByTheScript.map(({ id, checkId, shownName }) => ({ judgeCallId: id, checkId, shownName }))];
  const swept = asked.map(check => ({ ...check, closed: closedByKeyMap.get(createKey(check.judgeCallId, check.checkId)), isFound: foundKeys.has(createKey(check.judgeCallId, check.checkId)) }));
  const byTheScreen = swept.filter(({ closed }) => closed?.field !== undefined);
  const notJudged = swept.filter(({ closed }) => closed?.isUnknown === true);
  const failed = swept.filter(({ closed }) => closed !== undefined && closed.field === undefined && closed.isUnknown !== true);
  const answered = swept.filter(({ closed }) => closed === undefined);
  return {
    selected: swept.length,
    withAFinding: answered.filter(({ isFound }) => isFound).length,
    noFindingByAJudge: answered.filter(({ isFound }) => !isFound).length,
    noFindingByTheScreen: byTheScreen.length,
    failed: failed.length,
    noFindingByAJudgeChecks: answered.filter(({ isFound }) => !isFound).map(({ closed, isFound, ...check }) => check),
    noFindingByTheScreenChecks: byTheScreen.map(({ closed, isFound, ...check }) => ({ ...check, reason: closed.reason || `the screen answered ${closed.field} false` })),
    failedChecks: failed.map(createCheckWithItsReason),
    notJudgedChecks: notJudged.map(createCheckWithItsReason),
  };
}

// A covered path that the verifier rejects is a finding of its check, which the sweep counted as a check with no finding.
export function moveTheChecksWithAFinding(sweep, findings) {
  const foundKeys = new Set(findings.map(({ judgeCallId, checkId }) => createKey(judgeCallId, checkId)));
  const isFoundNow = ({ judgeCallId, checkId }) => foundKeys.has(createKey(judgeCallId, checkId));
  const foundNowCount = sweep.noFindingByAJudgeChecks.filter(isFoundNow).length;
  return {
    ...sweep,
    withAFinding: sweep.withAFinding + foundNowCount,
    noFindingByAJudge: sweep.noFindingByAJudge - foundNowCount,
    noFindingByAJudgeChecks: sweep.noFindingByAJudgeChecks.filter(check => !isFoundNow(check)),
  };
}
