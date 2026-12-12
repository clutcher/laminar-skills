---
id: 171
type: story
title: "Rewrite the Java eval cases to the conventions of the reference project (track C)"
parent: backlog
after: []
refined: false
hitl: false
risk: medium
---

# Rewrite the Java eval cases to the conventions of the reference project (track C)

## Description

The Java eval cases are not rewritten to the conventions of the reference project (track C, about $209): 49 of 58 cases were reshaped and never landed, and their worktrees are gone. First look for the reshaped work among the stored patches, then redo what is missing.

## Requirements

Verify: Done when the estimate was stated first, the stored patches were searched, each Java eval case holds the conventions of the reference project or has a ruling why not, and the measured cost is recorded.

## References

- parent — _bmad-output/backlog/backlog.md
- source — .workspace/reports/2026-12-12-audit-merged.md, item T2-35

## Notes

- 2026-12-12: filed from the audit of the sources of the one-shot work (report .workspace/reports/2026-12-12-audit-merged.md, item T2-35; its sources: mr A2, rec 3446, rep P31, rep A50; size L).
- Look first in `.workspace/patches/` and in the saved patches folder. Stays in the backlog until the one-shot bar holds, by the ruling of 2026-12-12 (.workspace/rulings-pending/2026-12-11-release-0-80-0.md, line 30); it then moves into epic-stable-eval-suite. Paid work: needs the go of the person who pays.
