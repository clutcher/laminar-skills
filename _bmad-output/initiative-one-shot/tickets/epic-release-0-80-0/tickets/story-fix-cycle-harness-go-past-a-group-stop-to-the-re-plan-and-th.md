---
id: 28
type: story
title: "Fix-cycle harness: go past a group stop to the re-plan and the next review, on the 0.80.0 settings"
parent: epic-release-0-80-0
after: []
refined: false
hitl: false
risk: low
---

# Fix-cycle harness: go past a group stop to the re-plan and the next review, on the 0.80.0 settings

## Description

The operator brief of the fix cycle ends the run at the first writer-group stop and at any new plan question, so the re-plan, step 9 and the first review after round 1 never run, and the harness is still set for 0.79.0. Set the harness for 0.80.0 at $0, so that the $4 smoke run of story 2.22 starts on it.

## Requirements

Verify: Done when a dry run at $0 shows that the version checks of the harness name 0.80.0, that `prepare.sh` accepts the db-scheduler case with its compare-10 output present and its project release moved, that the brief goes on past a group stop and a new plan question to the re-plan, step 9 and the first review under a cost stop, that the author's storage-check answer stands in the brief of the run, and that `--add-dir` for a run folder outside the start folder stands in the skill run-eval.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-80-0/epic-release-0-80-0.md
- source — .workspace/reports/2026-12-12-audit-merged.md, item T1-2 and T1-3

## Notes

- 2026-12-12: filed from the audit of the sources of the one-shot work (report .workspace/reports/2026-12-12-audit-merged.md, item T1-2 and T1-3; its sources: rep A1, rep B1, rep P1, rep A24, rep A51; ruling of 2026-12-12 in .workspace/rulings-pending/2026-12-11-release-0-80-0.md, line 30; size M).
- Also in scope, from the same rows: the loop pin of the harness stays; the change that was made to `prepare-review.sh` outside the repository is brought back into the harness; the operator can read the persisted tool-result files.
- Story 2.18 (done) says 'no action, the run caught it' for items that only hold if the run reaches the re-plan and step 9; the run now reaches them, so those items are read again in the fix cycle of story 2.22 (audit correction C-3). The column-limit item of 2.18 went to story 2.15, which was set aside; it is held by backlog 131.
