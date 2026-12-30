---
id: 20
type: story
title: "The fixes are folded into their commits and the user reviews the change"
parent: epic-code-review-moves
covers: []
invariants: [INV-2, INV-3]
context: [_bmad-output/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md]
after: [9]
refined: false
hitl: true
risk: high
---

# The fixes are folded into their commits and the user reviews the change

## Description

The fixes of the pass are folded into the commits that they repair, and a guide of 1 page leads the user through the change.

## Requirements

- **REQ-01 — Fold:** WHEN the fixes of the review are done, each fix shall be folded into its commit, only for commits of the branch that are not pushed, and after the yes of the person who runs the session where a commit is split or rewritten.
- **REQ-02 — Guide:** A guide of 1 page shall say what each commit changes and where to look.
- **REQ-03 — Review:** The smoke run shall not start before the user has read the change.

Verify: Done when each fix stands in its commit, the guide exists and the user said that the change is read.

## References

- parent — _bmad-output/initiative-code-review-on-the-new-engine/tickets/epic-code-review-moves/epic-code-review-moves.md
- architecture — _bmad-output/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md, section 9
- source — docs/records/decisions.md, D524 (zz)

## Notes

- Decision: 2026-12-28 — a draft, not refined (D524 (zz)).
- 2026-12-30: left open. Missing: the word of the user that the change is read. The fixes are folded and the guide of 1 page was given on 2026-12-29; the user answered on parts of the change and did not say that it is read.
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: the word of the user that the whole change is read.
