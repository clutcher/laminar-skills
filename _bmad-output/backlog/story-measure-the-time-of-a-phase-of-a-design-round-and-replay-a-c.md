---
id: 264
type: story
title: "Measure the time of a phase of a design round, and replay a carry commit"
parent: backlog
after: []
refined: false
hitl: false
---

# Measure the time of a phase of a design round, and replay a carry commit

## Description

On the reference case, measure how long 1 phase of a design round takes, and replay a commit that carries decisions from an earlier round, so the time and the carry of a round are known.

## Requirements

Verify: Done when the time measure and the result of the replay are stored in the project folder.

## References

- parent — _bmad-output/backlog/backlog.md

## Notes

- Triage hint (not a decision): none; the keep-or-drop pass of the Analyst held no ticket for this work, because it read the run data as local.
- 2026-12-12: audit correction C-2 (report .workspace/reports/2026-12-12-audit-merged.md): the goal of the one-shot work is the fix cycle, not 0 findings in 1 pass on the reference case (ruling of 2026-12-12, .workspace/rulings-pending/2026-12-11-release-0-80-0.md, line 25); read this ticket again against that goal before it is refined.
- 2026-12-30: left open. Missing: the time measure and the result of the replay in the project folder. No record of them was found.
- 2026-12-30 — moved from reference-case 1.8 by D526 (a), and its older waits are removed: no epic of D526 needs it.
