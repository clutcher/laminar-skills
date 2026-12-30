---
id: 8
type: story
title: "Run the design suite and the check-conventions suite whole once"
parent: epic-stable-eval-suite
after: []
refined: false
hitl: false
risk: medium
---

# Run the design suite and the check-conventions suite whole once

## Description

The design suite and the check-conventions suite never ran whole; story 2.8 covers only the review suite. Run both whole once for a baseline.

## Requirements

Verify: Done when the estimate was stated before the run, each suite ran whole, each failing line is attributed, and the baseline is stored beside the review suite baseline.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-stable-eval-suite/epic-stable-eval-suite.md
- source — .workspace/reports/2026-12-12-audit-merged.md, item T2-4

## Notes

- 2026-12-12: filed from the audit of the sources of the one-shot work (report .workspace/reports/2026-12-12-audit-merged.md, item T2-4; its sources: rec 3712, rep P21; size M).
- A full suite needs the go of the person who pays, by the spending rules of this repository.
- 2026-12-30: left open. Missing: a whole run of the design suite with each failing line attributed, and both baselines stored beside the review baseline. A check-conventions run of 2026-11-19 on 0.78.0 stands in a local report, not published.
