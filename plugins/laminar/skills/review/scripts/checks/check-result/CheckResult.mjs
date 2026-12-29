import { CheckState } from "./CheckState.mjs";
import { NotCheckedCause, NotCheckedReason } from "./NotCheckedReason.mjs";

const isAFailure = finding => !finding.isAQuestion();

export class CheckResult {
  constructor({ target, checkId, failure, findings = [], coveredPaths = [], notCheckedReason, unansweredTargets, unusableBecause, steps = {} }) {
    if (notCheckedReason !== undefined && findings.length > 0) throw new Error(`the check ${checkId} holds a finding beside the reason "${notCheckedReason.cause}" why it was not checked`);
    this.target = target;
    this.checkId = checkId;
    this.failure = failure;
    this.findings = findings;
    this.coveredPaths = coveredPaths;
    this.notCheckedReason = notCheckedReason;
    this.unansweredTargets = unansweredTargets;
    this.unusableBecause = unusableBecause;
    this.steps = steps;
  }

  static createFromTheSteps({ target, checkId, failure, findings, coveredPaths, reasonOfAMissingAnswer, unansweredTargets, unusableBecause, isAnyStepAsked, steps }) {
    const head = { target, checkId, failure, coveredPaths, steps };
    if (findings.some(isAFailure)) return new CheckResult({ ...head, findings, unansweredTargets, unusableBecause });
    if (reasonOfAMissingAnswer !== undefined) return new CheckResult({ ...head, notCheckedReason: reasonOfAMissingAnswer });
    if (findings.length > 0 || isAnyStepAsked) return new CheckResult({ ...head, findings });
    return new CheckResult({ ...head, notCheckedReason: new NotCheckedReason({ cause: NotCheckedCause.LESS_THAN_THE_CHECK_NEEDS }) });
  }

  determineState() {
    if (this.findings.some(isAFailure)) return CheckState.FAIL;
    if (this.notCheckedReason !== undefined) return this.notCheckedReason.determineState();
    return this.findings.length > 0 ? CheckState.TO_CONSIDER : CheckState.PASS;
  }

  createResultWithTheFindings(findings) {
    return new CheckResult({ ...this, findings });
  }

  // A finding makes the check a failure, also where the check has no answer on another part of its target.
  createResultWithTheFailures(failures) {
    return new CheckResult({ ...this, findings: [...this.findings, ...failures], notCheckedReason: undefined });
  }

  createResultWithTheCoveredPaths(coveredPaths) {
    return new CheckResult({ ...this, coveredPaths });
  }

  convertToJson() {
    const { target, checkId, failure, findings, notCheckedReason, unansweredTargets, unusableBecause, steps } = this;
    const coveredPaths = this.coveredPaths.length === 0 ? undefined : this.coveredPaths;
    return { target, checkId, failure, findings, coveredPaths, notCheckedReason, unansweredTargets, unusableBecause, state: this.determineState(), steps };
  }
}
