const createDroppedFinding = ({ finding, lines }) => ({ file: finding.reported.file, line: finding.reported.line, checkId: finding.check, citedLines: lines });

const createKey = (judgeCallId, position) => `${judgeCallId}|${position}`;

// What the line check dropped and repaired in the answers of the judges, and how many findings name a check that their call did not ask. A finding that another one took in, such as the one of a script on the same name, is shown nowhere, so its repaired lines do not count.
export function countTheLineCheck(checkedAnswers, foldedFindings) {
  const foldedKeys = new Set(foldedFindings.map(({ judgeCallId, position }) => createKey(judgeCallId, position)));
  const isShown = ({ judgeCallId }) => ({ finding: { position } }) => !foldedKeys.has(createKey(judgeCallId, position));
  const checked = [...checkedAnswers.flatMap(checkedAnswer => checkedAnswer.findings.filter(isShown(checkedAnswer))), ...checkedAnswers.flatMap(({ coveredPaths }) => coveredPaths)];
  return {
    dropped: checked.filter(({ isDropped }) => isDropped).map(createDroppedFinding),
    filedUnderAnotherCheckCount: checked.filter(({ isOfAnotherCheck }) => isOfAnotherCheck).length,
    repairedCount: checked.reduce((total, { repairedLines = [] }) => total + repairedLines.length, 0),
  };
}
