const holdsNoText = value => value === undefined || value.trim() === "";

export class RefutationAttempt {
  constructor({ resultId, isRefuted, line, rule, reason }) {
    this.resultId = resultId;
    this.isRefuted = isRefuted;
    this.line = line;
    this.rule = holdsNoText(rule) ? undefined : rule;
    this.reason = reason;
  }
}
