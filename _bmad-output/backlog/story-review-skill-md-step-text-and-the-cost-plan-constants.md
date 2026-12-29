---
id: 163
type: story
title: "Review SKILL.md step text and the cost-plan constants"
parent: backlog
after: []
refined: false
hitl: false
risk: low
---

# Review SKILL.md step text and the cost-plan constants

## Description

The whole-files paragraph and the decided-review paragraph of the review SKILL.md, and the constants of the cost plan, need a read against the code.

## Requirements

Verify: Done when each paragraph and constant matches the script that it describes, with the proof written into the ticket notes.

## References

- parent — _bmad-output/backlog/backlog.md
- source — .workspace/reports/2026-12-12-audit-merged.md, item T3-32

## Notes

- 2026-12-12: filed from the audit of the sources of the one-shot work (report .workspace/reports/2026-12-12-audit-merged.md, item T3-32; its sources: rep A43; size S).
- 2026-12-29: from the points found while the code review moved onto the new engine (point 21): the cost plan of the review and of a shape run is too low, for the class judge, the refuters and the answer finder of a review, and with 106 refuters against up to 45 planned in a shape run. The places are lines 24 to 45, 55 to 57, 69 to 88, 257, 270 and 383 of `CostPlan.mjs`. Story 26 prices the verify workflow and is read together with this.
