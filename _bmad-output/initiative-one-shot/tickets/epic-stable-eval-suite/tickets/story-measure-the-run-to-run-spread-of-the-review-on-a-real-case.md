---
id: 7
type: story
title: "Measure the run-to-run spread of the review on a real case"
parent: epic-stable-eval-suite
after: []
refined: false
hitl: false
risk: low
---

# Measure the run-to-run spread of the review on a real case

## Description

No ticket measures how much the review varies from run to run on a real case, so 1 next review that keeps 0 can be luck. Run the review on 1 input several times and write down the spread of its kept findings.

## Requirements

Verify: Done when the estimate was stated before the run, the review ran on the same input as many times as the staged bar needs (0 in 2 runs, or in 4 of 5), the spread of the kept findings per run is written down, and the measured cost is recorded.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-stable-eval-suite/epic-stable-eval-suite.md
- source — .workspace/reports/2026-12-12-audit-merged.md, item T2-1

## Notes

- 2026-12-12: filed from the audit of the sources of the one-shot work (report .workspace/reports/2026-12-12-audit-merged.md, item T2-1; its sources: mr A1, mw A8; size M).
- The repeat count follows the staged bar of 2026-11-18 as the ruling of 2026-12-12 keeps it (.workspace/rulings-pending/2026-12-11-release-0-80-0.md, line 27).
- 2026-12-30: left open. Missing: the repeated runs on 1 real input, the written spread and the measured cost.
- 2026-12-30 — Dropped: moved to epic-stable-eval-suite/story 3.21, by D526 (a).
