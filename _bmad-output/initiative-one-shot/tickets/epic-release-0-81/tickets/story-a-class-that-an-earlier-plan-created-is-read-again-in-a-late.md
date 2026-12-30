---
id: 1
type: story
title: "A class that an earlier plan created is read again in a later plan"
parent: epic-release-0-81
after: [26]
refined: false
hitl: false
risk: low
---

# A class that an earlier plan created is read again in a later plan

## Description

A class that an earlier design plan created shows only as unchanged in a later plan, so it escapes the recheck of a branch with no test (O44). Make a later plan read it as changed by the earlier plan.

## Requirements

Verify: Done when a design-check fixture at $0 with a class created by plan 1 and read by plan 2 reaches the branch-untested recheck of plan 2, and the checklist is clean.

## References

- parent — _bmad-output/initiative-one-shot/tickets/epic-release-0-81/epic-release-0-81.md
- source — .workspace/reports/2026-12-12-audit-merged.md, item T2-2
- source — .workspace/rulings-pending/2026-12-11-release-0-80-0.md, line 27

## Notes

- 2026-12-12: filed from the audit of the sources of the one-shot work (report .workspace/reports/2026-12-12-audit-merged.md, item T2-2; its sources: rec 3771; size M).
- It moves into the fix cycle of 0.80.0 if a second design round enters that run; the bar of 2026-12-12 makes a second round part of the later stage.
- 2026-12-30: left open. Missing: a design-check fixture at $0 where plan 2 reads a class that plan 1 created. No such test was found.
- 2026-12-30 — Dropped: moved to epic-a-design-passes-in-1-round/story 9.6, by D526 (a).
