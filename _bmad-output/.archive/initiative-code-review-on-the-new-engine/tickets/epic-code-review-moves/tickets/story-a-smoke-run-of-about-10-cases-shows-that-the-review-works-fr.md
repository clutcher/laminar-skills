---
id: 21
type: story
title: "A smoke run of about 10 cases shows that the review works from start to end"
parent: epic-code-review-moves
covers: [E02-REQ-05]
invariants: [INV-2, INV-3]
context: [_bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md]
after: [20]
refined: false
hitl: true
risk: high
---

# A smoke run of about 10 cases shows that the review works from start to end

## Description

About 10 cases run on the branch before the full suite.

## Requirements

- **E02-REQ-05 — Code cases before the suite:** WHEN the pass is proved, about 10 cases of the other 17 judges shall start and end on the new engine before the full suite runs.
- **REQ-01 — Cost:** The session shall state the estimate, about $1.15, get the go of the person who runs the session and record the measured cost.

Verify: Done when about 10 cases started and ended, with estimate, go and measured cost, and their results are read.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-code-review-moves/epic-code-review-moves.md
- architecture — _bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md, section 9
- source — docs/records/decisions.md, D524 (zz)

## Notes

- Decision: 2026-12-28 — a draft, not refined (D524 (zz)).
- From story 2.3.
- 2026-12-30: done. About 10 cases started and ended on the new engine: 10 of 10 ran from start to report (report of the smoke run of 2026-12-29, local, not published).
- 2026-12-30: done. Estimate and go: about $2.43 with a cap of $3, stated before the first paid call; the go of the person who runs the session was given in the session of 2026-12-29 before the run.
- 2026-12-30: done. Measured cost: $2.22.
- 2026-12-30: done. Results read: 15 of 15 case lines pass, 5 of 5 for the document, and 1 trigger request did not start the skill.
