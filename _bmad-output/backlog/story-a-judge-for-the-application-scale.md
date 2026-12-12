---
id: 8
type: story
title: "A judge for the application scale"
after: []
refined: false
hitl: false
---

# A judge for the application scale

## Description

No judge is asked Prediction Failure or Unnamed Part Failure on an application, such as a new deployable that does not belong. Touches `checks/JudgeType.mjs` and a judge body.

## Requirements

Verify: Done when a design is ruled and the dropped lines of `new-package-that-does-not-belong` come back.

## Notes

- Triage hint (void: no ticket is dropped by a triage hint, ruling of the maintainer of 2026-12-07; the Analyst's proposal was priority low, drop, because a gap seen on the eval suite or in reading, not a finding kept after round 1 of a design)
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T3-26: a Missing Boundary loss on 1 eval case since 0.79.0 (named in the audit row T3-26) is not shown by story 2.8, which compares against the run r790b.
- 2026-12-12: audit of 2026-12-12 (report .workspace/reports/2026-12-12-audit-merged.md), item T3-40: the verifier's business-act entry was cited on 13 cases with no mail or log, and 1 line of an eval case (named in the audit row T3-40) falls since 0.79.0.
