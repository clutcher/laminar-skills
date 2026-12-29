# Control lines that reach no report

Contents: 1. Why a control line gets a mark · 2. The marks · 3. How to trace 1 line · 4. How a mark reads in the record

## 1. Why a control line gets a mark

A control line guards a finding only where the claim of the tested judge type reaches the report. Where the claim never reaches the report, because another judge reports the same element and check, or because the checking stage stops it in every run, a drop on that line in the A/B changes no report. So the record of a wording test names such lines, and a drop on such a line is reported and is no stop by itself, by `SKILL.md`, section 4.

The trace reads only stored suites, so it costs $0 and starts no agent.

## 2. The marks

Give each control line 1 mark over all stored suites that hold its case:

- `R`: the claim of the tested judge type reaches the findings in at least 1 run.
- `O`: the claim never reaches the findings, and another judge type reports the same element and check.
- `N`: nothing reaches the findings, or the judge raised the claim and the checking stage stopped it in every run.
- `N0`: a forbidden line that the judge never raised in any stored run, so the suites cannot show whether the checking stage would stop it.
- `?`: no stored suite holds the case, or the trace cannot decide.

A line with the mark `O`, `N` or `N0` is a line whose claim reaches no report in any stored suite. A drop on an `R` line stops the change. A target line stays a stop line whatever its mark.

## 3. How to trace 1 line

For each stored suite that holds the case of the line:

1. Read the kind of the line in `expected.md`: expected, forbidden, forbidden with a limit, such as at most n findings at a confidence, or forbidden by the closing `Any other finding` line.
2. Find the findings of the tested judge type on that element and check in the answers under `steps` of `results.json` of the run. A suite of an earlier version holds them in `returns/possible-findings.json`.
3. Follow each through the second look, whose calls stand under `slotCalls` of `results.json`, and through `review-evidence.md` to its outcome. A suite of an earlier version holds the steps between in `merge.json` and `returns/verdicts.json`. The outcome is 1 of these: kept, lowered, combined, rejected, under *To consider*, dropped, or not raised.
4. Note every other judge type whose possible finding on the same element and check is kept, lowered or combined, and check the result against `review.sarif` of the run.

A suite of 1 repetition gives 1 run per case, so read the mark over all stored suites, not over 1.

## 4. How a mark reads in the record

The record lists the control lines with the mark `O`, `N` or `N0`, with the stored suites the trace read. A drop on such a line is reported in the reading of the A/B, and it is no stop by itself. Where your clone holds no stored suite of the judge type, every control line has the mark `?`, and a drop on any control line stops the change.
