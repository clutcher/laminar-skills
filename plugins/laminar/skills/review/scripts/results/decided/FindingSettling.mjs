export function settleByTheDecisions(findings, decidedFindings) {
  const decisionByResultIdMap = new Map(decidedFindings.map(({ resultId, decision }) => [resultId, decision]));
  const findingsWithTheirDecision = findings.map(finding => ({ finding, decision: decisionByResultIdMap.get(finding.id) }));
  return {
    open: findingsWithTheirDecision.filter(({ decision }) => decision === undefined).map(({ finding }) => finding),
    decided: findingsWithTheirDecision.filter(({ decision }) => decision !== undefined),
  };
}
